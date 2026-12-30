import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {getCompositions,openBrowser,renderStill} from '@remotion/renderer';
import {lessons,formats,fps,hold} from './models.mjs';
const out=path.resolve('output/r02');
await mkdir(out+'/stills',{recursive:true});
const serveUrl=await bundle({entryPoint:path.resolve('r02/index.jsx'),publicDir:path.resolve('r02/assets'),outDir:out+'/bundle'});
const browserExecutable=process.env.CHROMIUM_PATH||'/usr/bin/chromium';
const puppeteerInstance=await openBrowser('chrome',{browserExecutable});
try{
  const opts={browserExecutable,puppeteerInstance};
  const comps=await getCompositions(serveUrl,opts);
  assert.equal(comps.length,10);
  let count=0;
  for(const l of lessons)for(const [format,size] of Object.entries(formats)){
    const composition=comps.find(c=>c.id==='R02-'+l.code+'-'+format);
    assert.deepEqual([composition.width,composition.height,composition.fps,composition.durationInFrames],
      [size.width,size.height,fps,l.duration]);
    for(let i=0;i<=l.steps.length;i++){
      const frame=i*hold+fps*3;
      const output=out+'/stills/'+composition.id+'-'+i+'.png';
      await renderStill({...opts,serveUrl,composition,frame,output,imageFormat:'png',scale:.5,overwrite:true});
      const data=await readFile(output);
      assert.equal(data.readUInt32BE(16),size.width/2);
      assert.equal(data.readUInt32BE(20),size.height/2);
      count++;
    }
    console.log(composition.id,l.steps.length+1);
  }
  console.log(count,'stills');
}finally{await puppeteerInstance.close({silent:true})}
