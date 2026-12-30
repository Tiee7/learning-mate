import path from 'node:path';
import {readFile,mkdir,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {openBrowser,getCompositions,renderStill,renderMedia} from '@remotion/renderer';
import {programmes,rate} from './program.mjs';
const accepted={
  '02':'6a761fb64c5ed0f51f41fd132d8575f50f6396fe3cc23495c8d9f28a8b39988c',
  '03':'6e12c16fe5a579dea11e6b46a108753da7d38b02c6ca3481f9dacbf251f64c44',
};
const base=path.resolve('output/r01');
await mkdir(base,{recursive:true});
const data=JSON.parse(await readFile(path.join(base,'timeline.json'),'utf8'));
const mode=process.argv[2];
if(!['proof','film'].includes(mode))throw Error('Choose proof or film');
const audio=process.env.CHEM_AUDIO;
const selected=process.argv.slice(3);
if(!selected.length||selected.some(id=>!Object.hasOwn(accepted,id)))throw Error('Use approved ids only');
for(const id of selected){
  const file=path.join(audio,'A'+id+'.mp3');
  const sha=createHash('sha256').update(await readFile(file)).digest('hex');
  if(sha!==accepted[id])throw Error('Unverified recording');
  const c=data[id];
  if(!c||c.id!==id||c.caps[0][0]!==0||c.caps.some(([t,s],i)=>s.length>23||i&&t<=c.caps[i-1][0]))throw Error('Invalid captions');
}
const browserExecutable=process.env.CHROMIUM_PATH||'/usr/bin/chromium';
const serveUrl=await bundle({entryPoint:path.resolve('r01/index.jsx'),publicDir:path.resolve('public'),
  outDir:path.join(base,'bundle-'+mode)});
const puppeteerInstance=await openBrowser('chrome',{browserExecutable});
try{
  const opts={browserExecutable,puppeteerInstance};
  const comps=await getCompositions(serveUrl,opts);
  for(const id of selected){
    const composition=comps.find(c=>c.id==='ChemA'+id);
    const config={...opts,serveUrl,composition};
    console.log('A'+id,composition.durationInFrames);
    if(mode==='proof'){
      const points=id==='02'?[.55,24.25,47.4,71,112.5,115.7]:[21.5,47.6,69,81,129.83,144.7,149.5];
      for(const t of points){
        await renderStill({...config,frame:Math.round(t*rate),output:path.join(base,id+'-'+t+'.png'),
          imageFormat:'png',overwrite:true});
      }
      continue;
    }
    const tmp=path.join(base,'A'+id+'-picture.mp4');
    const final=path.join(base,'A'+id+'_v2.mp4');
    if(await access(final).then(()=>true,()=>false))throw Error('Preserve existing film '+final);
    let tick=-1;
    await renderMedia({...config,outputLocation:tmp,codec:'h264',crf:17,x264Preset:'veryfast',jpegQuality:95,
      concurrency:2,muted:true,onProgress:({progress})=>{
        const p=Math.floor(progress*20);
        if(p!==tick)console.log(new Date().toISOString(),id,(tick=p)*5+'%');
      }});
    execFileSync('ffmpeg',['-v','error','-n','-i',tmp,'-i',path.join(audio,'A'+id+'.mp3'),
       '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','112k','-ar','24000','-ac','1',
       '-movflags','+faststart',final]);
    console.log(final);
  }
}finally{await puppeteerInstance.close({silent:true})}
