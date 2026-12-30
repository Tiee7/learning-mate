const {bundle}=require('@remotion/bundler')
const {getCompositions,renderStill}=require('@remotion/renderer')
const {mkdirSync,existsSync}=require('node:fs')
const {resolve}=require('node:path')
const out=resolve(process.argv[2]||'out')
const {cases}=require('./model.cjs')
async function run(){
 mkdirSync(out,{recursive:true})
 const serveUrl=await bundle({entryPoint:resolve(__dirname,'film.jsx'),publicDir:null})
 const options={serveUrl,browserExecutable:process.env.CHROMIUM||'/usr/bin/chromium',logLevel:'error'}
 const all=await getCompositions(options)
 if(all.length!==cases.length)throw Error('unexpected composition count')
 for(const c of cases){
  const composition=all.find(s=>s.id==='Lab-'+c.id)
  if(composition?.durationInFrames!==192)throw Error('unexpected timeline')
  for(const frame of [0,72,156]){
   const output=resolve(out,c.id+'-'+frame+'.png')
   if(existsSync(output))throw Error('refusing to overwrite '+output)
   await renderStill({...options,composition,frame,output,overwrite:false,imageFormat:'png'})
   console.log(output)
  }
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
