// Only load reviewed local subject code at build time. The UI gets text and IDs, never an answer key.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {Chinese,Study,passages} from '../chinese/curriculum/load.mjs'
import {readDrills} from '../mathematics/progression.mjs'
import {parseCourse,books as mathBooks} from '../mathematics/course.mjs'
import {lessons as phys,chapters as physCh,books as physBooks} from '../physics/course.js'
import {expected,chapterProblems} from '../physics/applied.js'
import {scenarios} from '../physics/transfer.js'
import {drills,exams} from '../physics/training.js'
import {exercises} from '../physics/assessments.js'
import {validate,inspect,signature} from './contract.mjs'

const path=x=>new URL('../'+x,import.meta.url)
const read=x=>readFileSync(path(x),'utf8')
const load=(dir,names,expr)=>runInNewContext(names.split(' ').map(x=>read(dir+'/'+x+'.js')).join('\n')+'\n;'+expr,{window:{}},{timeout:3000})
const lock=JSON.parse(read('study/lock.json'))
const inventory=JSON.parse(read('platform/inventory.json'))
const out={}
const pad=n=>String(n).padStart(3,'0')
const term=t=>t.replace('年级','').replace('册','')
const short=(xs)=>xs.filter(Boolean).join(' · ')
const emit=(name,data)=>{
  const src=JSON.stringify(data)+'\n'
  assert(Buffer.byteLength(src)<524288,name+' exceeds 512 KiB')
  if(process.argv.includes('--write')) writeFileSync(path('study/data/'+name+'.json'),src)
  else assert.equal(read('study/data/'+name+'.json')===src,true,name+' needs a rebuild')
}
function subject(id,storage,source) {
  const s=out[id]={v:1,id,name:inventory.subjects[id],sha:lock[id]?.sha||inventory.archive,storage,source,lessons:[],groups:[],tasks:[]}
  function group(key,title,book,kind='unit',route='') {
    const uid='@'+key
    if(!s.groups.some(g=>g.id===uid))s.groups.push({id:uid,title,book,kind,route})
    return uid
  }
  function lesson(code,title,book,unit,hook,context,requires=[],hold='',note='',route=code,kind='lesson') {
    s.lessons.push({id:code,title,book,unit,hook,context,requires,hold,note,route,kind})
    return code
  }
  function task(owner,key,kind,prompt,answer,why,level=0,context='',track='') {
    assert([prompt,answer,why].every(x=>typeof x==='string'&&x.trim()),[id,owner,key,'empty question or feedback'].join(' '))
    s.tasks.push({owner,key,kind,prompt,level,...(context?{context}:{}),...(track?{track}:{})})
  }
  return {s,group,lesson,task}
}
{
  const {group,lesson,task}=subject('chinese','learning-mate.chinese.v1.','curriculum/SOURCES.md')
  for(const u of Chinese.units){
    const [edition,,note]=Chinese.books[u.book],b=term(edition)
    const unit=group(u.batch,u.title,b,'unit',u.batch)
    const item=(owner,key,kind,q,level)=>task(owner,u.batch+':'+key,kind,q.question,q.answer,q.why,level)
    item(unit,'diagnostic','diagnostic',u.diagnostic)
    item(unit,'exit','exam',u.exit)
    const passage=passages[u.batch]
    passage.prompts.forEach(([prompt,line,why],i)=>{
      task(unit,u.batch+':read'+(i+1),'practice',prompt,passage.text[line-1],why,0,passage.title,'reading')
    })
    for(const x of u.tasks){
      lesson(x.code,x.name,b,unit,x.question,x.anchor,x.prereq.map(n=>'EPC'+pad(n)),u.book==='9b'?'目录待核，暂停新版录制':'',note,u.batch)
      const qs=Study.activities(u).filter(q=>q.task===x)
      for(const q of qs)item(x.code,q.key,qs.length>1?'level':'practice',q,qs.length>1?q.level:0)
    }
  }
}
{
  const {group,lesson,task}=subject('mathematics','learning-mate.math.v1','SOURCES.md')
  const {chapters,lessons}=parseCourse(read('mathematics/lessons.txt'),read('mathematics/practice.txt'))
  readDrills(read('mathematics/drills.txt'),lessons)
  const exits=read('mathematics/exit.txt').trim().split(/\r?\n/)
  assert.equal(exits.length,chapters.length)
  for(const c of chapters){
    const b=term(mathBooks[c.book]),unit=group(c.id,c.name,b,'unit',c.items[0].id)
    const [question,answer,why]=exits[c.id-1].split('|')
    task(unit,'X'+c.id,'exam',question,answer,why)
    c.levels.forEach((q,i)=>task(unit,'L'+c.id+'-'+i,'level',q.question,q.answer,q.explain,i+1))
    for(const x of c.items){
      const prior=x.prior.match(/EPM\d{3}/g)||[]
      lesson(x.id,x.title,b,unit,x.question,short([x.section,x.prior]),prior,b==='九下'?'修订目录待核':'')
      task(x.id,x.id,'diagnostic',x.question,x.answer,x.explain)
      x.drills.forEach((q,i)=>task(x.id,q.id,'level',q.question,q.answer,q.explain,i+1))
    }
  }
}
{
  const {group,lesson,task}=subject('english','learning-mate.english.v1','curriculum/EVIDENCE.md')
  const english=load('english','course','window.ENGLISH')
  for(const u of english){
    const unit=group(u.id,u.unit+' · '+u.title,u.book,'unit',u.id)
    const item=(kind,q,i)=>task(unit,q.id,kind,q.prompt,q.options[q.answer],q.why,i)
    item('diagnostic',u.diagnosis)
    u.levels.forEach((q,i)=>item('level',q,i+1))
    u.exam.forEach(q=>item('exam',q))
    const scene=u.scene
    ;[scene.fact,scene.gap,scene.pair,...scene.turns].forEach((q,i)=>{
      const answer=q.refs?q.refs.map(k=>scene.lines[k]).join(' '):q.word||q.example
      task(unit,u.id+'-W'+(i+1),'level',q.prompt||q.ask||q.hint,answer,q.why||q.hint,i+1,scene.title,'workshop')
    })
    u.lessons.forEach((x,i)=>{
      lesson(x.id,x.title,u.book,unit,x.ask,x.focus,x.requires||[],u.pending?'候选单元，禁止配音':'')
      const q=u.drill[i]
      task(unit,q.id,'level',q.prompt,q.accept[0],q.why,i+1,'','typed')
    })
  }
}
{
  const {group,lesson,task}=subject('physics','learning-mate.physics.20261231.v1','EVIDENCE.md')
  const b=i=>physBooks[i].replace('跨册实践','跨册')
  const item=(owner,kind,q)=>task(owner,q.key,kind,q.question,q.right,q.reason,kind==='level'?q.level:0)
  for(const [i,c] of physCh.entries()){
    const unit=group(c.number,c.title,b(c.book),c.book===3?'project':'unit',c.lessons[0].code)
    for(const q of exercises[i])item(unit,q.level?'level':'diagnostic',q)
    for(const q of exams[i])item(unit,'exam',q)
    const extended=chapterProblems[i]
    task(unit,extended.key,'exam',extended.question,String(expected(extended)),extended.proof,0,'','applied')
    for(const x of c.lessons){
      const note=['','印次待核','全年一册，印次待核','自编跨册实践'][x.book]
      lesson(x.code,x.title,b(x.book),unit,x.question,x.locator,x.prereqs.map(n=>phys[n-1].code),'',note,x.code,x.book===3?'project':'lesson')
      for(const q of drills[x.id-1])item(x.code,'level',q)
    }
  }
  for(const sc of scenarios){
    const owner=group(sc.key,sc.name,'跨册','topic',phys[sc.source-1].code+'/'+sc.key)
    for(const q of sc.tasks){
      const answer=q.type==='quantity'?String(expected(q)):q.type==='choice'?q.options[0][0]:q.proof
      task(owner,q.key,'level',q.question,answer,q.proof,q.level,sc.name,'scenario')
    }
  }
}
{
  const {group,lesson,task}=subject('chemistry','learning-mate.chemistry.pep24.v1','curriculum/sources.md')
  const {chemRows,chemPractice,chemReview}=load('chemistry','curriculum/lessons practice/variants practice/review','({chemRows,chemPractice,chemReview})')
  const units=runInNewContext(read('chemistry/interactive/book.js').match(/const units = (\[.*\])/)[1])
  for(const [i,[n,section,,prev,title,hook,,,,q,a,d,f]] of chemRows.entries()){
    const j=Number(section.split('.')[0]),b=j<=7?'九上':'九下',id='CH'+n,unit=group(j,units[j],b,'unit',id)
    lesson(id,title,b,unit,hook,section,prev==='-'?[]:prev.split(',').map(k=>'CH'+k))
    assert.equal(chemPractice[i].id,n)
    ;[[q,a,d,f],...chemPractice[i].items].forEach(([p,v,,why],i)=>task(id,n+'-'+i,i?'level':'diagnostic',p,v,why,i))
  }
  for(const q of chemReview){
    const unit=q.group<=11?'@'+q.group:group(q.group,'跨单元迁移 '+(q.group===12?'A':'B'),'跨册','topic','CH'+q.links[0])
    task(unit,q.id,q.group<=11?'exam':'practice',q.question,q.answer,q.why)
  }
}
{
  const {lesson}=subject('biology','','biology/curriculum/COURSE-INDEX.md')
  for(const x of inventory.legacy.filter(x=>x.subject==='biology')){
    lesson(x.id,x.title,x.term,'','',x.chapter,x.requires,'旧审稿，教材待核，未接入数字课','',x.path,'draft')
  }
}
{
  const {group,lesson,task}=subject('geography','learning-mate.geography.xj.v1','EVIDENCE.md')
  const {course,labs,bank}=load('geography','catalog labs assessment/7a assessment/7b assessment/8a assessment/8b assessment/core',
    '({course,labs,bank:createAssessment(course,[bank7a,bank7b,bank8a,bank8b])})')
  for(const x of course){
    const pack=bank.packs.get(x.id),chapter=pack.chapter
    const b=term(x.book),unit=group(chapter.id,chapter.title,b,'unit','exam/'+chapter.id)
    lesson(x.id,x.title,b,unit,x.question,x.section,x.pre,'',b==='七上'?'旧片与重制需求须先查重':'已有旧稿音，禁止重配','lesson/'+x.id)
    const add=(owner,key,kind,i=0)=>{
      const q=bank.items.get(key)
      task(owner,key,kind,q.prompt,q.correct,q.why,i)
    }
    add(x.id,x.id,'diagnostic')
    pack.variants.forEach((k,i)=>add(x.id,k,'level',i+1))
    pack.tests.forEach(k=>add(unit,k,'exam'))
  }
  for(const lab of labs){
    const unit=group(lab.key,lab.title,term(course.find(x=>x.id===lab.link).book),'topic','lab/'+lab.key)
    lab.items.forEach((q,i)=>task(unit,lab.key+i,i?'level':'diagnostic',q.prompt,q.correct,q.why,i))
  }
}
{
  const {group,lesson,task}=subject('history','mrcloud.history.study.v1','INDEX.md')
  const {Course,activities,workshops,Chronology}=load('history','course g7 g8 g9 inquiries exercises workshops chronology','({Course,activities,workshops,Chronology})')
  for(const x of Course.lessons){
    const unit=group(x.book.code+'-'+x.u,x.unitTitle,x.name,'unit',x.id)
    lesson(x.id,x.title,x.name,unit,x.question,short([x.event,x.place,x.date]),x.pre?[x.pre]:[],x.book.code==='9B'?'九下修订目录暂编':'')
    if(x===Course.unit(x)[0]){
      const {cards,why}=Chronology.get(x)
      const events=cards.map(c=>c.event)
      assert(events.every(Boolean))
      task(unit,x.id+'-7','exam','按时间先后排一排',events.join(' '),why,0,[...events].sort().join(' / '),'order')
    }
    activities(x,Course,0,1).slice(1,6).forEach((q,i)=>{
      assert(q.answers.every(a=>q.options.includes(a)))
      task(x.id,x.id+'-'+(i+1)+'-B','level',q.prompt,q.answers.join(' '),q.why,i+1,q.material,'B')
    })
    activities(x,Course).forEach((q,i)=>{
      assert(q.answers.every(a=>q.options.includes(a)))
      task(i===6?unit:x.id,x.id+'-'+i,i===0?'diagnostic':i===6?'exam':'level',q.prompt,q.answers.join(' '),q.why,i>0&&i<6?i:0,q.material)
    })
  }
  for(const w of workshops){
    lesson(w.id,w.title,'跨册','',w.question,w.pair.join(' '),w.pair,'','跨册研习',w.pair[0],'project')
    task(w.id,w.id,'practice',w.task,w.choices[w.answer],w.why)
  }
}
{
  const {group,lesson,task}=subject('civics','learning-mate.civics.v2','SOURCES.md')
  const {lessons,chapters,task:choice,writing}=load('civics','interactive/course interactive/exercises','({...window.CIVICS,...window.civicsPractice})')
  const app=read('civics/interactive/app.js')
  const qfn=app.slice(app.indexOf('function question(x)'),app.indexOf('function questionHTML(x)'))
  const diagnostic=runInNewContext('const lesson=n=>lessons[n-1],step=0;'+qfn+';question',{lessons,chapters})
  for(const [j,c] of chapters.entries()){
    const x=lessons[c.start-1],project=x.n>=148,b=project?'跨册':x.book
    const unit=group(j,c.name,b,project?'project':'unit',x.id)
    task(unit,'exam-'+j,'exam',c.prompt,c.ok,c.because)
    for(const l of lessons.slice(c.start-1,c.start-1+c.count)){
      lesson(l.id,l.title,b,unit,l.hook,short([l.focus,l.map]),l.pre?[lessons[l.pre-1].id]:[],!project&&b==='九下'?'旧版过渡，暂停新版录制':'','',l.id,project?'project':'lesson')
      for(let i=-1;i<5;i++){
        const q=i<0?diagnostic(l):i<3?choice(l,i):writing(l,i)
        task(l.id,l.id+'-'+(i<0?'pre':i),i<0?'diagnostic':'level',q.title,q.options?.[0]||q.model,q.why||q.model,i+1,i>=0&&i<2?l.scene:i===4?q.support:'')
      }
    }
  }
}
for(const [id,s] of Object.entries(out)){
  const packet=inventory.packets[id]
  if(packet){
    assert.equal(packet.sha,s.sha)
    const items=[packet,...packet.later].flatMap(b=>b.items)
    assert.equal(new Set(items.map(x=>x.id)).size,items.length)
    for(const x of items)assert(s.lessons.some(l=>l.id===x.id),id+' unlinked brief '+x.id)
  }
  validate(s)
  emit(id,s)
  console.log(id,JSON.stringify(inspect(s)))
}
const duplicates=Object.values(out).map(s=>({
  id:s.id,sha:s.sha,
  repeated:[...Map.groupBy(s.tasks,signature).values()].filter(g=>g.length>1).map(g=>g.map(q=>q.key))
}))
emit('duplicates',duplicates)
emit('index',Object.values(out).map(s=>({id:s.id,sha:s.sha,...inspect(s)})))

// Independent policy table for the common browser / CLI gate. Never export course text or keys here.
const policy={}
for(const s of Object.values(out)){
  const levels=new Set(s.tasks.filter(q=>q.kind==='level').map(q=>q.owner))
  const exams=new Set(s.tasks.filter(q=>q.kind==='exam').map(q=>q.owner))
  const first=inventory.packets[s.id], plan=first?[first,...first.later]:[]
  const reserved=new Map()
  for(const pack of plan){
    const reasons=pack.flags.filter(f=>f.includes('禁')||f.includes('待核'))
    if(reasons.length)for(const l of pack.items)reserved.set(l.id,reasons.join('、'))
  }
  policy[s.id]={sha:s.sha,items:Object.fromEntries(s.lessons.map(l=>[l.id,[
    l.hold,reserved.get(l.id)||(s.id==='geography'&&l.id.startsWith('EPG')?'先核旧片与复用许可':''),
    levels.has(l.id),exams.has(l.unit)
  ]]))}
}
const code='// Generated by study/build.mjs. Each tuple is [edition restriction, media restriction, local levels, exam].\nexport const snapshot='+JSON.stringify(policy)+'\n'
if(process.argv.includes('--write'))writeFileSync(path('platform/snapshot.mjs'),code)
else assert.equal(read('platform/snapshot.mjs')===code,true,'stale platform gate')
