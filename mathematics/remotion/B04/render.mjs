import {bundle} from '@remotion/bundler'
import {renderFrames,selectComposition} from '@remotion/renderer'
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {size,frames,id} from './time.mjs'
import {fps,scenes} from './plan.mjs'
const out=process.env.OUT
const check=process.argv.includes('--check')
const ids=process.argv.slice(2).map(Number).filter(Boolean)
const serveUrl=await bundle({entryPoint:new URL('main.jsx',import.meta.url).pathname,enableCaching:false,webpackOverride:cfg=>({...cfg,resolve:{...cfg.resolve,alias:{...cfg.resolve.alias,react:new URL('node_modules/react',import.meta.url).pathname}}})})
for(const n of ids.length?ids:[16,17,18,19,20]){
  const dir=out+'/'+id(n)
  const data=JSON.parse(readFileSync(dir+'/timing.json','utf8'))
  const cfg={serveUrl,inputProps:data,browserExecutable:process.env.CHROME||'/usr/bin/chromium',chromeMode:'chrome-for-testing'}
  const dest=dir+(check?'/check':'/frames')
  mkdirSync(dest,{recursive:true})
  const composition=await selectComposition({...cfg,id:'B04'})
  const all=frames(data)
  const sample=scenes[n].flatMap(([s,,,,d=0])=>[.5,1].map(p=>Math.ceil((s+p*d+.04)*fps)))
  const selected=check?[...new Set([...sample,Math.round((data.hold+2)*fps)])].sort((a,b)=>a-b):all
  console.log(new Date().toISOString(),n,selected.length,'of',size(data))
  await renderFrames({...cfg,composition,outputDir:null,muted:true,imageFormat:'jpeg',jpegQuality:97,concurrency:2,frames:selected,
    onStart:()=>{},onFrameUpdate:r=>{if(r%250===0)console.log(n,r)},
    onFrameBuffer:(buf,i)=>writeFileSync(dest+'/'+i+'.jpg',buf)})
  const list=['ffconcat version 1.0']
  for(const [i,f] of selected.entries()){
    if(!existsSync(dest+'/'+f+'.jpg'))throw Error('Missing frame '+f)
    list.push('file '+f+'.jpg','duration '+(((selected[i+1]??size(data))-f)/fps).toFixed(2))
  }
  list.push('file '+selected.at(-1)+'.jpg')
  writeFileSync(dest+'/hold.txt',list.join('\n')+'\n')
  if(!check){
    const job=spawnSync('node',['encode.mjs',String(n)],{stdio:'inherit'})
    if(job.status!==0)throw Error('Failed to encode '+n)
  }
}
