'use strict'
// Assemble an isolated Remotion workspace only after validating all five revision records.
// Never bundle the handoff folder itself, transcripts, source paths or private review metadata.
const {inspect}=require('./check.cjs')
const {readFileSync,writeFileSync,mkdirSync,realpathSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {join,dirname,extname,resolve,relative,isAbsolute}=require('node:path')
function prepare(file,output){
  const batch=inspect(file)
  const source=dirname(realpathSync(file))
  const root=join(realpathSync(dirname(resolve(output))),require('node:path').basename(output))
  const inside=(dir,base)=>{const delta=relative(base,dir);return delta!=='..'&&!delta.startsWith('../')&&!isAbsolute(delta)}
  if(inside(root,resolve(__dirname,'../..'))||inside(root,source))
    throw new Error('Choose a new private workspace outside the repository and source directory')
  mkdirSync(root,{mode:0o700})
  const assets=join(root,'public')
  mkdirSync(assets,{mode:0o700})
  const put=(path,bytes)=>writeFileSync(path,bytes,{flag:'wx',mode:0o600})
  const names=new Map()
  function copy(asset){
    const bytes=readFileSync(join(source,asset.file))
    if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256)throw new Error('Asset changed')
    if(!names.has(asset.sha256)){
      const name='asset-'+names.size+extname(asset.file).toLowerCase()
      put(join(assets,name),bytes)
      names.set(asset.sha256,name)
    }
    return names.get(asset.sha256)
  }
  const entries=batch.lessons.map((t,index)=>{
    const {title,question,next,ms}=t
    const {prompt,choices,correct,start,pauseAt,answerAt,end}=t.quiz
    return {id:batch.batch+'-Lesson-'+(index+1),title,question,next,ms,voice:copy(t.voice),
      quiz:{prompt,choices,correct,start,pauseAt,answerAt,end},
      cues:t.cues.map(({start,end,text})=>({start,end,text})),
      scenes:t.scenes.map(s=>{
        const {start,end,heading,note,credit,kind}=s
        return {start,end,heading,note,credit,kind,...(kind==='quantitative'?
          {unit:s.unit,series:s.series.map(({label,value})=>({label,value}))}:{src:copy(s.asset)})}
      })}
  })
  for(const name of ['timing.cjs','index.jsx','package.json'])put(join(root,name),readFileSync(join(__dirname,name)))
  put(join(root,'approved.json'),JSON.stringify(entries))
  console.log('Prepared five compositions. No video rendered.')
}
module.exports={prepare}
if(require.main===module)prepare(...process.argv.slice(2))
