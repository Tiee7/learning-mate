// Only load reviewed local subject code at build time. The UI gets text and IDs, never an answer key.
import './history-reader.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import reuse from '../geography/reuse.cjs'
import {media} from './media.mjs'
import {makeSubject} from '../biology/adapter.mjs'
import {Chinese,Study,passages,decisions,writingGuides} from '../chinese/curriculum/load.mjs'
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
    const guide=writingGuides[u.index]
    task(unit,u.batch+':write','practice',u.write,guide.example,guide.goals.join(' '),0,'','writing')
    const passage=passages[u.batch]
    passage.prompts.forEach(([prompt,line,why],i)=>{
      task(unit,u.batch+':read'+(i+1),'practice',prompt,passage.text[line-1],why,0,passage.title,'reading')
    })
    for(const x of u.tasks){
      lesson(x.code,x.name,b,unit,x.question,x.anchor,x.prereq.map(n=>'EPC'+pad(n)),u.book==='9b'?'目录待核，暂停新版录制':'',note,u.batch)
      if(u.batch==='B01')decisions[x.id-1].cases.forEach((q,i)=>{
        task(x.code,x.code+'-S'+(i+1),'practice',q.question,q.options[q.key],q.reason,0,q.before+q.evidence+q.after,'decision')
      })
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
      const r=x.rehearsal
      assert(r.sounds.length===2&&r.chunks.length>1&&r.ipa.length===2&&r.order.length===r.chunks.length)
      const oral=(n,p,a,f,ctx='')=>task(x.id,x.id+'-R'+n,'level',p,a,f,n,ctx,'oral')
      oral(1,'先读整句。'+r.word+' 在这里怎么读？',r.ipa[0],r.sounds.join(' / '),r.text+' · '+r.other)
      oral(2,'如果想'+r.prompt+'，试着点出最想突出的词，再读整句。',r.focus,r.prompt,r.text)
      oral(3,r.blank,r.fill,r.why)
      oral(4,'按原句大小写和标点排好词块，连成一句读出来。',r.chunks.join(' '),r.chunks[r.order.findIndex((v,i)=>i!==v)],[...r.chunks].sort().join(' / '))
      oral(5,r.cue,r.aim,r.tip,r.frame)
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
// The previous 50 drafts stay in the archive. The split into 53 lessons changes numbering.
out.biology=makeSubject(lock.biology.sha)
for(const l of out.biology.lessons)l.hold='生物纸书节序暂配，待核印本'
{
  const {group,lesson,task}=subject('geography','learning-mate.geography.xj.v1','EVIDENCE.md')
  assert.equal(reuse.takes.length,42)
  assert.deepEqual(reuse.takes.filter(t=>t.batch==='R01').map(t=>[t.slot,...t.ids]),[
    ['七下01','G15'],['七下02','G08','G10','G12','G15'],['七下03','G25'],['七下04','G19'],['七下05','G20']])
  out.geography.legacyAudio=reuse.takes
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
  const {group,lesson,task}=subject('history','learning-mate.history.review.v7','INDEX.md')
  const {Course,activities,workshops,Chronology,WorkshopTasks,Connections}=load('history','course g7 g8 g9 inquiries exercises workshops chronology workshop-tasks connections ../study/history-layer','({Course,activities,workshops,Chronology,WorkshopTasks,Connections})')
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
    lesson(w.id,w.title,'跨册','',w.question,w.pair.join(' '),w.pair,'','跨册研习',w.id,'project')
    task(w.id,w.id+'-0','diagnostic',w.task,w.choices[w.answer],w.why)
    for(const variant of [0,1])for(let level=1;level<=5;level++){
      const q=WorkshopTasks.get(w.id,level,variant)
      assert(q.answers.every(a=>q.options.includes(a)))
      task(w.id,q.id,'level',q.prompt,q.answers.join(' '),q.why,level,'',variant?'B':'')
    }
  }
  for(const t of Connections.topics){
    const ref=Course.get(t.target)
    assert(t.items.every(id=>Course.get(id)))
    const owner=group(t.id,t.title,'跨册','topic',t.id)
    // The location and the judgement are the two sequential parts of one task.
    task(owner,t.id,'practice',t.prompt,t.answer,t.why,0,ref.material,'map')
    if(t.items.some(id=>id.startsWith('9B')))out.history.groups.at(-1).hold='涉及九下修订目录暂编'
  }
}
{
  const {group,lesson,task}=subject('civics','learning-mate.civics.v2','SOURCES.md')
  const {lessons,chapters,task:choice,writing}=load('civics','interactive/course interactive/exercises','({...window.CIVICS,...window.civicsPractice})')
  const seminars=JSON.parse(read('civics/seminar/cases.json'))
  const app=read('civics/interactive/app.js')
  const qfn=app.slice(app.indexOf('function question(x)'),app.indexOf('function questionHTML(x)'))
  const diagnostic=runInNewContext('const lesson=n=>lessons[n-1],step=0;'+qfn+';question',{lessons,chapters})
  for(const [j,c] of chapters.entries()){
    const x=lessons[c.start-1],project=x.n>=148,b=project?'跨册':x.book
    const unit=group(j,c.name,b,project?'project':'unit',x.id)
    task(unit,'exam-'+j,'exam',c.prompt,c.ok,c.because)
    for(const l of lessons.slice(c.start-1,c.start-1+c.count)){
      lesson(l.id,l.title,b,unit,l.hook,short([l.focus,l.map]),l.pre?[lessons[l.pre-1].id]:[],!project&&b==='九下'?'旧版过渡，暂停新版录制':'','',l.id,project?'project':'lesson')
      const study=seminars.find(row=>row.n===l.n)
      if(study){
        const add=(n,p,a,f)=>task(l.id,l.id+'-C'+n,'level',p,a,f,n,study.title+' · '+study.ask,'seminar')
        add(1,study.claims.map(c=>c[0]).join(' / '),study.claims.map(c=>c[1]).join(' '),study.claims.map(c=>c[2]).join(' '))
        add(2,...study.proof)
        add(3,'哪种做法站得住？',study.routes.filter(r=>r[1]==='可').map(r=>r[0]).join(' / '),study.routes.map(r=>r[2]).join(' '))
        add(4,study.mission,study.edges.join(' '),study.orderNote)
        add(5,study.change,study.models.join(' '),study.limit)
      }
      for(let i=-1;i<5;i++){
        const q=i<0?diagnostic(l):i<3?choice(l,i):writing(l,i)
        task(l.id,l.id+'-'+(i<0?'pre':i),i<0?'diagnostic':'level',q.title,q.options?.[0]||q.model,q.why||q.model,i+1,i>=0&&i<2?l.scene:i===4?q.support:'')
      }
    }
  }
}
for(const [id,s] of Object.entries(out)){
  const [reviewedSha,path,status]=media[id]
  assert(s.sha===reviewedSha&&read(id+'/'+path).length>20,id+' media review needs refreshing')
  s.media={path,status}
  const packet=inventory.packets[id]
  if(packet){
    assert.equal(packet.sha,s.sha)
    const items=[packet,...packet.later,...(packet.tail?[packet.tail]:[])].flatMap(b=>b.items)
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
  const mediaHold=l=>{
    const existing=reserved.get(l.id)
    if(s.id==='biology')return '沿用既有资产，须核验稿音与图片版本，禁止重复配音'
    if(existing)return existing
    if(s.id==='geography'&&l.id.startsWith('EPG'))return '先核旧片与复用许可'
    if((s.id==='physics'&&Number(l.id.slice(3))<=28)||(s.id==='mathematics'&&Number(l.id.slice(3))<=15)||(s.id==='civics'&&Number(l.id.slice(3))<=10))return s.media.status
    if(s.id==='chemistry')return s.media.status+' 旧稿须逐课核对，禁止整包送制'
    if(s.id==='english'&&!first?.items.some(i=>i.id===l.id))return '已有 24 份旧稿，核对对应关系与前批回执'

    if(first?.items.some(i=>i.id===l.id))return s.media.status+' 待独立教师验收'
    return '待补前批验收及本批查重证据'
  }
  policy[s.id]={sha:s.sha,items:Object.fromEntries(s.lessons.map(l=>[l.id,[
    l.hold,mediaHold(l),
    levels.has(l.id),exams.has(l.unit)
  ]]))}
}
const code='// Generated by study/build.mjs. Each tuple is [edition restriction, media restriction, local levels, exam].\nexport const snapshot='+JSON.stringify(policy)+'\n'
if(process.argv.includes('--write'))writeFileSync(path('platform/snapshot.mjs'),code)
else assert.equal(read('platform/snapshot.mjs')===code,true,'stale platform gate')
