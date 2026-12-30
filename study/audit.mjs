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
const {Course,activities}=load('history','course g7 g8 g9 inquiries exercises','({Course,activities})')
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
const pins='9ba7af48b979b3ebc4aed75a0fefdda2eb711bf3 773b30022b993bb44cc8bba8843557ed25e814a8 ab254ebbe8d4008c9a0716c452af5f689364a1fc bb909515c40ad57b360d3130effd0872dba3366a 3f0367d024421dc0f71e41c4a1c726364f03a471 ad1ebe23c300ea823107494e282d5ac142d6fb80 dd05114557823b65dedbb3e06221a0537865b7f2 88c2a69ad016dc9061409d236c29a939704661a9 b8c8096d94cd735b6bbf2c5c4542252ff4d4b6cd'.split(' ')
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
const file='study/data/review.json'
const content=JSON.stringify(audit)+'\n'
assert(Buffer.byteLength(content)<524288)
if(process.argv.includes('--write'))writeFileSync(path(file),content)
else assert.equal(read(file)===content,true,file+' 与原题不一致')
const counts={}
for(const x of audit.pairs)counts[x.category]=(counts[x.category]||0)+1
console.log('逐组核验',counts,'含相撞题位套数',audit.sets.length,'每套均有相撞',audit.gaps.join(' '),'整套复刻 0')
export {audit,sources}
