'use strict'
const {readFileSync,realpathSync,statSync}=require('node:fs')
const {join,dirname,basename}=require('node:path')
const {createHash}=require('node:crypto')
const {execFileSync}=require('node:child_process')
const {takes}=require('../reuse.cjs')
const {frames}=require('./timing.cjs')

const digest=buffer=>createHash('sha256').update(buffer).digest('hex')
const valid=(test,reason)=>{if(!test)throw new Error(reason)}
function slots(group){
  const list=takes.filter(t=>t.batch===group).map(t=>t.slot)
  valid(list.length,'Unknown batch')
  return list
}
function blank(group){
  return {batch:group,previousReceipt:'',releaseReceipt:'',lessons:slots(group).map(slot=>({
    slot,revision:'',title:'',question:'',next:'',voice:{file:'',sha256:''},script:{file:'',sha256:''},
    review:{record:'',reviewer:'',producer:'',voiceHash:'',scriptHash:'',approved:false},
    ms:0,scenes:[],cues:[],quiz:{prompt:'',choices:[],correct:'',start:0,pauseAt:0,answerAt:0,end:0},
  }))}
}
function words(value,n,label){
  valid(typeof value==='string' && value.trim().length>0 && !/[\r\n]/.test(value)
    && Array.from(value).length<=n,label)
}
const positive=v=>Number.isSafeInteger(v)&&v>0
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
function ordered(list,ms,full){
  valid(Array.isArray(list)&&list.length>0,'Missing timeline')
  let end=0
  for(const clip of list){
    valid(Number.isInteger(clip.start)&&positive(clip.end)&&clip.start>=end&&clip.end<=ms
      &&frames(clip.start)<frames(clip.end),'Empty, overlapping or out-of-range cue')
    valid(!full||end===clip.start,'Blank scene')
    end=clip.end
  }
  valid(!full||end===ms,'Missing final scene')
}
function validateLesson(t){
  words(t.revision,64,'Revision required')
  words(t.title,24,'Title length')
  words(t.question,38,'Opening question length')
  valid(/[?？]$/.test(t.question),'Missing opening question')
  words(t.next,38,'Closing text length')
  valid(positive(t.ms),'Missing decoded duration')
  const r=t.review
  valid(r?.approved===true,'Independent full review has not passed')
  for(const m of [r.producer,r.reviewer,r.record])words(m,160,'Independent review record required')
  valid(r.reviewer.trim()!==r.producer.trim(),'Self review')
  valid(sha(t.voice?.sha256)&&r.voiceHash===t.voice.sha256,'Unreviewed audio revision')
  valid(sha(t.script?.sha256)&&r.scriptHash===t.script.sha256,'Unreviewed script revision')
  ordered(t.cues,t.ms,false)
  ordered(t.scenes,t.ms,true)
  for(const c of t.cues)words(c.text,54,'Caption exceeds safe region')
  const q=t.quiz
  words(q.prompt,41,'Quiz prompt')
  valid(Array.isArray(q.choices)&&q.choices.length===4&&typeof q.correct==='string'&&/^[A-D]$/.test(q.correct),'Four choices and an answer required')
  q.choices.forEach(s=>words(s,28,'Choice exceeds safe region'))
  valid(new Set(q.choices.map(x=>x.trim())).size===4,'Duplicate choice')
  const points=[q.start,q.pauseAt,q.answerAt,q.end]
  valid(points.every(positive)&&points.every((v,i)=>!i||frames(v)>frames(points[i-1]))&&frames(q.end)<frames(t.ms),'Quiz order')
  valid(q.answerAt-q.pauseAt>=3000,'Missing thinking time')
  valid(t.scenes[0].end<=q.start&&t.scenes.at(-1).start===q.end,'Missing opening or closing transition')
  valid(t.cues.some(c=>c.end<=q.start)&&t.cues.some(c=>c.start>=q.end),'Missing opening or closing caption')
  valid(t.cues.every(c=>c.end<=q.pauseAt||c.start>=q.answerAt),'Caption inside thinking pause')
  valid(t.cues.some(c=>c.start>=q.answerAt&&c.start<q.end),'Missing answer caption')
  for(const s of t.scenes){
    words(s.heading,22,'Scene title length')
    words(s.note,68,'Scene note length')
    words(s.credit,32,'Source label required')
    valid(['generated','map','quantitative'].includes(s.kind),'Unknown source type')
    if(s.kind==='quantitative'){
      words(s.unit,6,'Chart unit')
      valid(Array.isArray(s.series)&&s.series.length>=2&&s.series.length<=5,'Chart row count')
      for(const row of s.series){
        words(row.label,8,'Row label')
        valid(Number.isFinite(row.value)&&row.value>=0&&String(row.value).length<=8,'Bar value')
      }
      valid(s.series.some(r=>r.value>0),'No numeric contrast')
    }else{
      valid(sha(s.asset?.sha256),'Missing visual checksum')
      words(s.provenance,240,'Visual provenance')
      valid(s.checked===true,'Visual needs review')
      if(s.kind==='map')valid(s.boundariesChecked===true,'Map boundary review required')
    }
  }
}
function validate(batch) {
  const expected=slots(batch.batch)
  valid(expected.length===5,'Two-lesson tail needs separate scheduling')
  valid(Array.isArray(batch.lessons)&&batch.lessons.length===5,'Five lessons required')
  if(batch.batch!=='R01')words(batch.previousReceipt,160,'Previous batch receipt required')
  words(batch.releaseReceipt,160,'Dispatch release required')
  for(const [i,t] of batch.lessons.entries()){
    valid(t.slot===expected[i],'Unexpected lesson order')
    validateLesson(t)
  }
  valid(new Set(batch.lessons.map(t=>t.voice.sha256)).size===5,'Repeated voice file')
  valid(new Set(batch.lessons.map(t=>t.script.sha256)).size===5,'Repeated script file')
}
function verifiedFile(root,asset,pattern){
  const name=asset.file
  valid(typeof name==='string'&&basename(name)===name&&!/[\\?#%]/.test(name)&&pattern.test(name),'Use a local filename')
  const file=realpathSync(join(root,name))
  valid(file===join(root,name)&&statSync(file).isFile(),'Source must be a regular file in the handoff folder')
  const bytes=readFileSync(file)
  valid(bytes.length>0&&digest(bytes)===asset.sha256,'Source file changed or empty')
  return file
}
function inspectVoice(file){
  const pcm=execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',file,'-map','0:a:0','-ac','1','-ar','16000','-f','s16le','-'],{maxBuffer:128*1024*1024})
  return {ms:Math.round(pcm.length/32),pcm}
}
function inspect(path){
  const file=realpathSync(path)
  const batch=JSON.parse(readFileSync(file,'utf8'))
  validate(batch)
  const root=dirname(file)
  for(const t of batch.lessons){
    const voice=verifiedFile(root,t.voice,/\.mp3$/i)
    verifiedFile(root,t.script,/\.(md|txt)$/i)
    for(const s of t.scenes)if(s.kind!=='quantitative')
      verifiedFile(root,s.asset,/\.(png|webp|jpe?g)$/i)
    const {ms,pcm}=inspectVoice(voice)
    valid(ms===t.ms,'Decoded voice length changed')
    const q=t.quiz
    // Ignore 100 ms at each edge. Detect speech in an incorrectly marked pause.
    for(let i=q.pauseAt+100;i+10<=q.answerAt-100;i+=10){
      let energy=0
      for(let j=0;j<160;j++)energy+=(pcm.readInt16LE(i*32+j*2)/32768)**2
      valid(Math.sqrt(energy/160)<.003,'Check voice during expected pause')
    }
  }
  return batch
}
module.exports={blank,validate,inspect,inspectVoice,verifiedFile}
if(require.main===module){
  const [command,value]=process.argv.slice(2)
  if(command==='blank')console.log(JSON.stringify(blank(value),null,2))
  else if(command==='inspect'){
    const batch=inspect(value)
    console.log(batch.batch,'five reviewed revisions match the supplied local files. No render or upload performed.')
  }else throw new Error('Use blank R01 or inspect /private/path/manifest.json')
}
