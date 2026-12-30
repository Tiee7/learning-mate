import path from 'node:path';
import {mkdir, readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {bundle} from '@remotion/bundler';
import {openBrowser,getCompositions,renderStill} from '@remotion/renderer';
import {scenes,formats,fps} from '../src/cues.mjs';

await mkdir('output',{recursive:true});
const serveUrl=await bundle({
  entryPoint:path.resolve('src/index.jsx'),
  publicDir:path.resolve('public'),
  outDir:path.resolve('output/bundle'),
});
const browserExecutable=process.env.CHROMIUM_PATH||'/usr/bin/chromium';
const puppeteerInstance=await openBrowser('chrome',{browserExecutable});
try {
  const options={puppeteerInstance,browserExecutable};
  const comps=await getCompositions(serveUrl,options);
  assert.equal(comps.length,scenes.length*Object.keys(formats).length);
  const generated=[];
  for(const scene of scenes)for(const [name,size] of Object.entries(formats)){
    const composition=comps.find(c=>c.id==='Ch'+scene.id+'-'+name);
    assert.deepEqual([composition.width,composition.height,composition.fps,composition.durationInFrames],
      [size.width,size.height,fps,scene.duration]);
    const output=path.resolve('output',composition.id+'.png');
    await renderStill({...options,serveUrl,composition,frame:composition.durationInFrames-1,
      output,imageFormat:'png',scale:0.5,overwrite:true});
    const buffer=await readFile(output);
    assert.equal(buffer.readUInt32BE(16),size.width/2);
    assert.equal(buffer.readUInt32BE(20),size.height/2);
    generated.push(composition.id);
  }
  console.log(generated.length+' still frames · '+generated.join(' '));
}finally{
  await puppeteerInstance.close({silent:true});
}
