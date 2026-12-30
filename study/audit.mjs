// Build the review overlay from the exact native activities. Never serialize an answer or a distractor.
import {readFileSync,writeFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {Chinese} from '../chinese/curriculum/load.mjs'
import {lessons as physics} from '../physics/course.js'
import {parseCourse} from '../mathematics/course.mjs'
import {signature,validate} from './contract.mjs'
const path=x=>new URL('../'+x,import.meta.url)
const read=x=>readFileSync(path(x),'utf8')
const json=x=>JSON.parse(read(x))
const load=(dir,names,expr)=>runInNewContext(names.split(' ').map(x=>read(dir+'/'+x+'.js')).join('\n')+'\n;'+expr,{window:{}},{timeout:3000})
const {Course,activities}=load('history','course g7 g8 g9 inquiries exercises ../study/history-layer','({Course,activities})')
const english=load('english','course','window.ENGLISH')
const {lessons,chapters}=load('civics','interactive/course','window.CIVICS')
const app=read('civics/interactive/app.js')
const qfn=app.slice(app.indexOf('function question(x)'),app.indexOf('function questionHTML(x)'))
const diagnostic=runInNewContext('const lesson=n=>lessons[n-1],step=0;'+qfn+';question',{lessons,chapters})
assert(read('history/README.md').includes('前置诊断按概念关联'))
assert(read('civics/README.md').includes('诊断从先修案例抽取一题'))
assert(read('english/oral.js').includes('options = [q.fill, q.error]'))
function native(id,t){
  if(id==='history'){
    const l=Course.get(t.owner)
    const q=activities(l,Course,0,t.track==='B'?1:0)[t.level]
    const alternate=activities(l,Course,5,t.track==='B'?1:0)[t.level]
    assert.deepEqual([...q.options].sort(),[...alternate.options].sort())
    assert.equal(q.prompt,t.prompt)
    assert.equal(q.material,t.context||'')
    return {...q,pre:t.level?'':l.pre}
  }
  if(id==='civics'){
    assert.equal(t.kind,'diagnostic')
    const l=lessons.find(l=>l.id===t.owner),q=diagnostic(l)
    assert.equal(q.title,t.prompt)
    return {...q,answers:[q.options[0]],pre:lessons[l.pre-1].id}
  }
  assert.equal(id,'english')
  if(t.owner.startsWith('@')){
    const q=english.find(u=>u.id===t.owner.slice(1)).levels.find(x=>x.id===t.key)
    assert.equal(q.prompt,t.prompt)
    return {...q,answers:[q.options[q.answer]]}
  }
  const r=english.flatMap(u=>u.lessons).find(x=>x.id===t.owner).rehearsal
  assert(t.track==='oral'&&t.level===3&&t.prompt===r.blank)
  return {options:[r.error,r.fill],answers:[r.fill],why:r.why}
}
const same=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort())
function compare(s,left,right){
  const a=native(s.id,left),b=native(s.id,right)
  for(const q of [a,b])assert(q.why&&q.answers.length&&q.answers.every(x=>x&&q.options.includes(x)))
  const options=same(a.options,b.options),answer=same(a.answers,b.answers),feedback=a.why===b.why
  const pre=a.pre||''
  let category
  if(left.kind==='diagnostic'){
    assert(pre&&pre===b.pre&&options&&answer&&feedback)
    for(const q of [left,right])assert.deepEqual(s.lessons.find(x=>x.id===q.owner).requires,[pre])
    category='prior'
  }else if(s.id==='english'){
    assert(!feedback&&options===answer)
    category=options?'repeat':'grammar'
  }else{
    assert(!options&&!feedback&&left.level===right.level&&left.track===right.track)
    const pair=left.owner+'/'+right.owner
    if(answer){
      assert(pair==='8B08/9B18'&&left.level===1)
      category='sameFact'
    }else if(pair==='8B04/9B19'){
      assert(left.track==='B')
      category=left.level===1?'synonym':'angle'
    }else{
      assert(left.track==='B'&&left.level===2)
      category='place'
    }
  }
  return {subject:s.id,left:left.key,right:right.key,category,options,answer,feedback,pre}
}
const index=json('study/data/index.json')
// Changing even one subject invalidates manual decisions, links and risk references.
const pins='9ba7af48b979b3ebc4aed75a0fefdda2eb711bf3 4d4a424611445d0e8fbfca869f34711fe7eb56ff bcade58081dc2076a9cd07fd27d9955424281df5 7fd3154730d3ce3c443149808bfb298122fc8a95 1e4d79da319c1131f15276a76c99ae85b1828d57 ad1ebe23c300ea823107494e282d5ac142d6fb80 a332aede3faeb641bc8eeb7856c87bfd9d73b45f 7fd74db22a37e9dc246cd0ef81a7061983d83233 cb64b75d49efdb553ea86c23324a8529c5e0eb3a'.split(' ')
assert.deepEqual(index.map(s=>s.sha),pins,'需重核版本、抽查证据与人工分类')
const audit={v:1,pins:{},pairs:[],sets:[],gaps:[],sections:{}}
const dups=json('study/data/duplicates.json')
const sources=[]
for(const row of index){
  const s=json('study/data/'+row.id+'.json')
  validate(s)
  sources.push(s)
  audit.pins[s.id]=s.sha
  const pool=new Map(),tracks=new Map(),owners=new Map(),whole=new Set()
  for(const t of s.tasks){
    const sig=signature(t)
    if(!pool.has(sig))pool.set(sig,[])
    pool.get(sig).push(t)
    if(!t.level)continue
    const key=t.owner+'/'+(t.track||'base')
    if(!tracks.has(key))tracks.set(key,[])
    tracks.get(key).push(t)
  }
  const groups=[...pool.values()].filter(a=>a.length>1)
  assert.deepEqual(groups.map(g=>g.map(t=>t.key)),dups.find(x=>x.id===s.id).repeated)
  for(const [left,...rest] of groups)for(const right of rest)audit.pairs.push(compare(s,left,right))
  for(const [key,ts] of tracks){
    const fingerprint=JSON.stringify(ts.map(signature).sort())
    assert(!whole.has(fingerprint),s.id+' 整套五题重复 '+key)
    whole.add(fingerprint)
    const hits=ts.filter(t=>pool.get(signature(t)).length>1).map(t=>t.key)
    if(hits.length)audit.sets.push({subject:s.id,key,hits})
    const id=ts[0].owner
    if(!owners.has(id))owners.set(id,[])
    owners.get(id).push(hits.length)
  }
  for(const l of s.lessons)if(owners.get(l.id).every(n=>n>0))audit.gaps.push(s.id+'/'+l.id)
}
const refs=json('biology/textbook.json')
const points=json('biology/lessons.json').flatMap(l=>l.points)
assert.equal(refs.length,64)
assert.equal(new Set(points.map(p=>p.id)).size,257)
assert.deepEqual(new Set(points.flatMap(p=>p.ref.split(' '))),new Set(refs.map(r=>r.id)))
for(const r of refs)audit.sections[r.id]=r.chapter+' · '+r.name
// Subject-native focus and boundary notes. Labels are not a common curriculum standard.
const math=parseCourse(read('mathematics/lessons.txt'),read('mathematics/practice.txt'))
const geo=load('geography','catalog','course')
const chemistry=load('chemistry','curriculum/lessons','chemRows')
const cn=Chinese.units.flatMap(u=>u.tasks)
const en=english.flatMap(u=>u.lessons)
const bio=json('biology/lessons.json')
audit.focus={}
function focus(id,l,i){
  switch(id){
    case 'chinese':return [cn[i].code,'能力 '+cn[i].skill+' · '+cn[i].anchor]
    case 'mathematics':return [math.lessons[i].id,math.lessons[i].trap]
    case 'english':return [en[i].id,en[i].point]
    case 'physics':return [physics[i].code,'课标 '+physics[i].standard+' · '+physics[i].boundary]
    case 'chemistry':return ['CH'+chemistry[i][0],'主题 '+chemistry[i][2]+' · '+chemistry[i][7]]
    case 'biology':{
      const rs=[...new Set(bio[i].points.flatMap(p=>p.ref.split(' ')))]
      return [bio[i].id,rs.map(r=>r+' '+audit.sections[r]).join(' / ')]
    }
    case 'geography':return [geo[i].id,geo[i].facts.join(' · ')+'。'+geo[i].trap]
    case 'history':{
      const x=Course.get(l.id)
      return l.kind==='project'?[l.id,'跨册研习 · '+l.context]:[x.id,x.standard.label+' · '+x.source]
    }
    case 'civics':return [lessons[i].id,lessons[i].theme+' · '+lessons[i].rule]
  }
}
for(const s of sources)for(const [i,l] of s.lessons.entries()){
  const [id,note]=focus(s.id,l,i)
  assert.equal(id,l.id)
  assert(note&&!/undefined/.test(note),s.id+'/'+id)
  audit.focus[s.id+'/'+id]=note
}
// Track the r5 adjudication cohort even after a corrected pair drops out of the current overlap index.
const old=json('study/data/r5-cases.json')
const item=(s,k)=>sources.find(x=>x.id===s).tasks.find(t=>t.key===k)
const changed=new Set()
audit.follow=old.pairs.map(({subject,left,right,category})=>{
  const a=item(subject,left),b=item(subject,right)
  assert(signature(old.targets[left])===signature(old.targets[right]))
  const edits=[a,b].filter(t=>signature(t)!==signature(old.targets[t.key])).map(t=>t.key)
  for(const k of edits)changed.add(k)
  const separated=signature(a)!==signature(b)
  const active=audit.pairs.some(t=>t.subject===subject&&t.left===left&&t.right===right)
  assert.equal(separated,!active)
  assert.equal(separated,edits.length>0)
  for(const t of [a,b]){
    const q=native(subject,t)
    assert.equal(q.answers.length,1)
    assert(q.options.includes(q.answers[0])&&q.why)
    if(subject==='english')assert.equal(q.answers[0],({'EN036-R3':'us','EN187-R3':'whether','B08-L1':'join','B38-L2':'the box is'})[t.key])
  }
  return {subject,left,right,category,separated,edits}
})
assert.deepEqual([...changed].sort(),['8B03-2-B','8B05-2-B','8B08-2-B','9B18-1','9B18-1-B','9B19-1-B','EN036-R3','EN187-R3'])
audit.priorSets=old.sets.map(x=>({...x,current:audit.sets.find(y=>y.subject===x.subject&&y.key===x.key)?.hits||[]}))
assert.equal(audit.priorSets.length,22)
assert.equal(audit.follow.length,14)
assert.equal(audit.follow.filter(p=>p.separated).length,7)
assert.equal(audit.gaps.length,0)
console.log('R5 跟踪 14 对，其中 8 题改动，7 对分离，7 对仍重合；原 22 套中仍有重合',audit.sets.length)
// Reproduce both earlier collisions from their actual subject source, then check
// each integrated replacement and the 12 B forms that retain a shared place cue.
const original=load('history','course g7 g8 g9 inquiries exercises','({Course,activities})')
function originalTask(id,v){return original.activities(original.Course.get(id),original.Course,0,v)[1]}
const [a1,b1]=[0,1].map(v=>[originalTask('8B04',v),originalTask('9B19',v)])
assert.equal(a1[0].prompt.replace('召开','举行'),a1[1].prompt)
assert.equal(a1[0].answers[0],a1[1].answers[0])
assert.equal(b1[0].prompt,b1[1].prompt)
assert.equal(b1[0].answers[0].replace('召开','举行'),b1[1].answers[0])
for(const v of [0,1]){
  const target=item('history','9B19-1'+(v?'-B':''))
  const q=native('history',target)
  assert.equal(q.answers[0],v?'乙 → 甲 → 丙':'1990年')
  assert.equal(new Set(q.options).size,4)
  assert(!q.options.includes(a1[0].answers[0]))
}
const leaves=new Set()
for(const p of audit.follow.filter(t=>!t.separated)){
  const [a,b]=[p.left,p.right].map(k=>item('history',k))
  const [u,v]=[a,b].map(t=>native('history',t))
  assert.equal(u.prompt,v.prompt)
  assert(!v.options.includes(u.answers[0])&&!u.options.includes(v.answers[0]))
  for(const t of [a,b])leaves.add(t.owner+'/B')
}
assert.deepEqual(leaves,new Set(audit.sets.map(x=>x.key)))
assert.equal(leaves.size,12)
console.log('万隆原科 A1 同义、B1 同月倒查，集成版两题已改。另 7 对同图签的答案互不在对方选项内，覆盖 12 套 B 组。')
const file='study/data/review.json'
const content=JSON.stringify(audit)+'\n'
assert(Buffer.byteLength(content)<524288)
if(process.argv.includes('--write'))writeFileSync(path(file),content)
else assert.equal(read(file)===content,true,file+' 与原题不一致')
const counts={}
for(const x of audit.pairs)counts[x.category]=(counts[x.category]||0)+1
console.log('逐组核验',counts,'含相撞题位套数',audit.sets.length,'每套均有相撞',audit.gaps.join(' '),'整套复刻 0')
export {audit,sources}
