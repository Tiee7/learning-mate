import path from 'node:path';
import {readFile,access,link,writeFile,mkdtemp} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {openBrowser,getCompositions,renderStill,renderFrames} from '@remotion/renderer';
import {programmes,rate} from './program.mjs';
import './prepare.mjs';
import {keyframes} from './clock.mjs';
const base=path.resolve('output/r02film');
const data=JSON.parse(await readFile(path.join(base,'timeline.json'),'utf8'));
const approved=JSON.parse(await readFile('r02film/approved.json','utf8'));
const [mode,...ids]=process.argv.slice(2),audio=process.env.CHEM_AUDIO;
if(!audio||!['film','proof'].includes(mode)||!ids.length)throw Error('Set CHEM_AUDIO. Use film/proof and explicit approved IDs.');
for(const id of ids){
  const c=data[id];
  if(!Object.hasOwn(approved,id)||c?.id!==id||c.caps[0][0]!==0||c.caps.some(([t,s],i)=>s.length>23||i&&t<=c.caps[i-1][0]))throw Error('Check captions');
  const sha=createHash('sha256').update(await readFile(path.join(audio,'A'+id+'.wav'))).digest('hex');
  if(sha!==approved[id][3])throw Error('Unverified source');
}
const browserExecutable=process.env.CHROMIUM_PATH||'/usr/bin/chromium';
const serveUrl=await bundle({entryPoint:path.resolve('r02film/index.jsx'),publicDir:path.resolve('r02/assets'),
  outDir:path.join(base,'bundle-'+mode)});
const puppeteerInstance=await openBrowser('chrome',{browserExecutable});
try{
  const compositions=await getCompositions(serveUrl,{browserExecutable,puppeteerInstance});
  for(const id of ids){
    const composition=compositions.find(c=>c.id==='ChemA'+id);
    const config={browserExecutable,puppeteerInstance,composition,serveUrl};
    const p=programmes[id],c=data[id];
    if(mode==='proof'){
      for(const t of p.proof)await renderStill({...config,frame:Math.round(t*rate),
        output:path.join(base,id+'-'+t+'.png'),imageFormat:'png',overwrite:true});
      continue;
    }
    const final=path.join(base,'A'+id+'_v2.mp4');
    if(await access(final).then(()=>true,()=>false))throw Error('Preserve existing film '+final);
    const dir=await mkdtemp(path.join(base,'frames'+id+'-'));
    const name=f=>path.join(dir,String(f).padStart(5,'0')+'.jpg');
    const frames=keyframes(p,c),seen=new Set();
    console.log('A'+id,frames.length,'Remotion frames',composition.durationInFrames,'total');
    await renderFrames({...config,frames,outputDir:null,imageFormat:'jpeg',jpegQuality:97,
      concurrency:2,muted:true,onFrameBuffer:async(buffer,f)=>{
        await writeFile(name(f),buffer);seen.add(f);
      }});
    if(seen.size!==frames.length||frames.some(f=>!seen.has(f)))throw Error('Missing frame');
    for(let f=0,last=0;f<composition.durationInFrames;f++){
      if(seen.has(f))last=f;
      else await link(name(last),name(f));
    }
    execFileSync('ffmpeg',['-v','error','-n','-framerate',String(rate),'-threads','1','-i',path.join(dir,'%05d.jpg'),
      '-i',path.join(audio,'A'+id+'.wav'),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-crf','17',
      '-pix_fmt','yuv420p','-preset','veryfast','-threads','2','-c:a','aac','-b:a','112k','-ar','24000','-ac','1',
      '-movflags','+faststart',final]);
    console.log(final);
  }
}finally{await puppeteerInstance.close({silent:true})}
