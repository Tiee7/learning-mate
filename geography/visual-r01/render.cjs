const {bundle}=require('@remotion/bundler')
const {getCompositions,renderMedia,renderStill}=require('@remotion/renderer')
const {join,resolve}=require('node:path')
const {mkdirSync,existsSync}=require('node:fs')
const {fps,seconds}=require('./model.cjs')
const out=resolve(process.argv[2]||'out')
const mode=process.argv[3]||'stills'
async function run(){
 if(!['stills','video'].includes(mode))throw new Error('mode: stills or video')
 mkdirSync(out,{recursive:true})
 const serveUrl=await bundle({entryPoint:join(__dirname,'film.jsx'),publicDir:join(__dirname,'public')})
 const opts={serveUrl,browserExecutable:process.env.CHROMIUM||'/usr/bin/chromium',logLevel:'error'}
 const scenes=await getCompositions(opts)
 if(scenes.length!==5)throw Error('unexpected scene count')
 for(const composition of scenes){
   const base=join(out,composition.id)
   if(composition.durationInFrames!==fps*seconds)throw Error('unexpected duration')
   if(mode==='stills'){
     for(const at of [1,5,9,12,14,18,24]){
       const output=base+'-'+at+'.png'
       if(existsSync(output))throw Error('output already exists '+output)
       await renderStill({...opts,composition,output,frame:at*fps,overwrite:false,imageFormat:'png'})
     }
   }else{
     const outputLocation=base+'.mp4'
     if(existsSync(outputLocation))throw Error('output already exists '+outputLocation)
     await renderMedia({...opts,composition,outputLocation,muted:true,overwrite:false,codec:'h264',crf:17,
       imageFormat:'jpeg',jpegQuality:96,concurrency:2,x264Preset:'fast'})
   }
   console.log('Checked output',composition.id,mode)
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
