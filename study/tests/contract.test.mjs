import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validate,inspect,entries,find,release,signature} from '../contract.mjs'
import {storage,status,remember} from '../state.mjs'
import {subjects} from '../../platform/gate.mjs'
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const courses=new Map(subjects.map(id=>[id,read('../data/'+id+'.json')]))
const rows=[...courses.values()].flatMap(entries)
const locks=read('../lock.json'),inventory=read('../../platform/inventory.json')
function local(){
  const saved=new Map()
  return storage(()=>({getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)}))
}
const store=local()
const progress=new Map([...courses].map(([id,s])=>[id,status(store,s)]))
const select=filters=>find(rows,filters,progress)
test('every pinned lesson and exercise belongs to a valid course and is indexed once',()=>{
  assert.deepEqual([...courses.keys()],subjects)
  const keys=new Set()
  for(const [id,s] of courses){
    assert(validate(s))
    assert.equal(s.sha,locks[id]?.sha||inventory.archive)
    assert.equal(select({subject:id,kind:'task'}).length,inspect(s).items)
    assert.equal(select({subject:id,kind:'course'}).length,s.lessons.length)
    for(const row of entries(s)){
      const key=id+'/'+(row.q?'q/'+row.q.key:'l/'+row.x.id)
      assert(!keys.has(key),key)
      keys.add(key)
      const query=row.q?.prompt||row.x.title
      assert(find([row],{query},progress).length,key)
    }
  }
})
test('scope-aware totals are pinned independently of the generated index',()=>{
  const expected={
    chinese:[180,180,0,36,36,1131],mathematics:[200,200,34,34,34,1404],
    english:[245,245,147,49,147,2154],physics:[95,95,26,23,118,746],
    chemistry:[45,45,0,11,45,327],biology:[53,53,0,10,60,378],
    geography:[85,85,9,18,98,662],history:[136,136,0,34,167,1644],civics:[150,150,0,68,68,989]
  }
  for(const [id,s] of courses){
    const a=inspect(s)
    assert.deepEqual([a.lessons,a.local,a.shared,a.exams,a.examItems,a.items],expected[id],id)
    assert.equal(s.tasks.filter(q=>q.kind==='level').length,5*(a.localSets+a.shared))
  }
  assert.equal(select({kind:'course',state:'hold'}).length,126+53)
  assert.equal(select({kind:'task'}).length,9435)
  assert.equal(select({kind:'course'}).length,1189)
})
test('bad references, repeated levels, empty feedback index and duplicate IDs fail closed',()=>{
  for(const mutate of [
    s=>s.lessons.push(s.lessons[0]),s=>s.lessons[0].requires=['EPP095'],
    s=>s.tasks.push(s.tasks[0]),s=>s.tasks[0].owner='missing',s=>s.tasks[0].prompt='',
    s=>s.tasks.find(q=>q.level===3).level=4,s=>s.tasks.splice(s.tasks.findIndex(q=>q.level===5),1),
    s=>s.tasks.find(q=>q.level===2).prompt=s.tasks.find(q=>q.level===1).prompt,
    s=>s.tasks.find(q=>q.kind==='exam').owner='EPP001',
    s=>s.tasks.find(q=>q.kind==='exam').owner='@heat',s=>s.lessons[1].unit='EPP001',
    s=>s.tasks.find(q=>q.level===3).level='3'
  ]){
    const s=structuredClone(courses.get('physics'))
    mutate(s)
    assert.throws(()=>validate(s))
  }
})
test('a shared chapter exercise or single exit does not imply an individual five-level set',()=>{
  const m=courses.get('english'),g=courses.get('geography')
  const shared=structuredClone(m)
  shared.tasks=shared.tasks.filter(q=>q.track!=='oral')
  assert(release(shared).some(s=>s.includes('245 课')))
  assert(!release(g).some(s=>s.includes('章测')))
  assert(release(courses.get('biology')).some(s=>s.includes('53 课有版本限制')))
  const p=structuredClone(courses.get('physics'))
  p.tasks=p.tasks.filter(q=>q.kind!=='exam')
  assert(release(p).some(x=>x.includes('章测')))
})
test('lesson codes may collide across subjects, but marks, visits and corrections cannot',()=>{
  const db=local(),a=courses.get('chinese'),b=courses.get('civics')
  remember(db,a,'EPC001','mark');remember(db,a,'EPC001','visit')
  remember(db,b,'EPC001','review')
  assert.equal(status(db,a).count,1)
  assert.equal(status(db,a).passed,0)
  assert.equal(status(db,a).last.id,'EPC001')
  assert.equal(status(db,b).count,0)
  assert(status(db,b).results.get('EPC001').review)
  assert.throws(()=>remember(db,b,'constructor','mark'))
  assert.deepEqual(select({kind:'course',query:'ＥＰＣ００１'}).filter(r=>r.x.id==='EPC001').map(r=>r.s.id),['chinese','civics'])
})
test('native corrections are scoped and cleared without overwriting any grade',()=>{
  const db=local()
  const records={
    chinese:['B01',{misses:{'EPC001-1':1}}],mathematics:['',{errors:{EPM001:{count:1}}}],
    english:['',{errors:{'B01-L1':{fixed:false}}}],physics:['',{answers:{EPP001L1:{correct:false}}}],
    chemistry:['',{'01':{pending:[true]}}],geography:['',{errors:{G01:1}}],
    biology:['',{answers:{'EPB001-L1':{correct:false}}}],history:['',{wrong:{'7A01-1':{id:'7A01'}}}],civics:['',{miss:{'EPC001-pre':'错因'}}]
  }
  for(const [id,[suffix,record]] of Object.entries(records)){
    const s=courses.get(id),key=s.storage+suffix
    db.set(key,record)
    assert.equal(status(db,s).pending.size,1,id)
    assert.deepEqual(db.get(key),record)
    db.set(key,{})
    assert.equal(status(db,s).pending.size,0,id)
  }
})
test('unit completion cannot be inferred from a course visit or chapter exit alone',()=>{
  const db=local(),s=courses.get('mathematics')
  db.set(s.storage,{ok:{X1:true}})
  assert.equal(status(db,s).passed,0)
  const ok={X1:true}
  for(let i=0;i<5;i++)ok['L1-'+i]=true
  db.set(s.storage,{ok})
  assert.equal(status(db,s).passed,1)
  db.set(s.storage,{ok:{...ok,'L1-4':false}})
  assert.equal(status(db,s).passed,0)
})
test('unusable storage and malformed JSON degrade to temporary progress',()=>{
  const warnings=[],s=courses.get('civics')
  for(const access of [()=>{throw Error('no access')},()=>({getItem:()=>'{',setItem:()=>{throw Error('full')}})]){
    const db=storage(access,m=>warnings.push(m))
    remember(db,s,'EPC001','mark')
    assert.equal(status(db,s).count,1)
  }
  assert(warnings.length>1)
})
test('conditional geography split is excluded and reserved tracks stay blocked',()=>{
  const g=inventory.packets.geography
  assert.equal(g.later.length,13)
  assert(g.later.slice(1).every(b=>b.flags.some(x=>x.includes('禁'))))
  assert.equal(g.later.flatMap(x=>x.items).at(-1).id,'G70')
})
import {audit} from '../../platform/gate.mjs'
function auditOne(subject,id,sha){
  const c=read('../../platform/examples/demo.json')
  c.mode='course';c.subject=subject;c.snapshotSha=sha;c.lessons[0].id=id
  return audit(c)[0].rows[0]
}
test('production and digital checks use independently verified, subject-scoped evidence',()=>{
  const geo=auditOne('geography','G15',locks.geography.sha)
  assert(geo.brief.some(s=>s.includes('禁')))
  assert(!geo.digital.some(s=>s.includes('该快照缺对应章测')))
  assert(!geo.digital.some(s=>s.includes('禁止重配')))
  assert(!auditOne('english','EN001').digital.some(s=>s.includes('逐课五级')))
  assert(!auditOne('physics','EPP001').digital.some(s=>s.includes('逐课五级')))
  assert(auditOne('english','EN245').brief.some(s=>s.includes('禁止配音')))
  assert(auditOne('physics','EPP001',locks.chinese.sha).digital.some(s=>s.includes('集成提交')))
  assert(auditOne('chinese','EPC999',locks.chinese.sha).brief.some(s=>s.includes('集成提交')))
  assert(!auditOne('chinese','EPC138').brief.some(s=>s.includes('旧版过渡')))
  assert(auditOne('civics','EPC138').brief.some(s=>s.includes('旧版过渡')))
})
test('each question is counted once per subject and supporting material survives normalization',()=>{
  const repeated=read('../data/duplicates.json')
  const total=k=>[...courses.values()].reduce((n,s)=>n+inspect(s)[k],0)
  assert.deepEqual(['lessons','raw','stems','items','local','exclusive','localSets','shared','sharedOwners','units','exams','examItems'].map(total),
                   [1189,9512,7964,9435,1189,1185,1335,216,118,283,283,773])
  for(const {id,sha,repeated:groups} of repeated){
    const s=courses.get(id)
    assert.equal(s.sha,sha)
    const tasks=new Map(s.tasks.map(q=>[q.key,q]))
    assert.equal(groups.reduce((n,g)=>n+g.length-1,0),({history:46,civics:29,english:2})[id]||0)
    for(const g of groups){
      assert.equal(new Set(g.map(k=>signature(tasks.get(k)))).size,1)
      for(const k of g)assert(select({subject:id,kind:'task',query:k}).some(r=>r.q.key===k),k)
    }
  }
  const a={prompt:' 哪句更合适？',context:'甲发言'}
  assert.equal(signature(a),signature({...a,prompt:'哪句更合适?',key:'another'}))
  assert.notEqual(signature(a),signature({...a,context:'乙发言'}))
  assert.notEqual(signature({prompt:'-2+5'}),signature({prompt:'2+5'}))
})
test('shared exercises, additional forms and chapter grades stay independent',()=>{
  const db=local()
  const geo=courses.get('geography'),h=courses.get('history'),zh=courses.get('chinese'),eng=courses.get('english')
  db.set(geo.storage,{exams:{c01:{best:geo.tasks.filter(q=>q.kind==='exam'&&q.owner==='@c01').length}}})
  assert.equal(status(db,geo).passed,1)
  const total=h.tasks.filter(q=>q.owner==='@7A-1'&&q.kind==='exam').length
  db.set(h.storage,{pass:{'7A-1':true}})
  assert.equal(status(db,h).passed,0)
  db.set(h.storage,{revision:2,pass:{'7A-1':{first:1,total}},wrong:{'7A01-1-B':{id:'7A01'}}})
  assert.equal(status(db,h).passed,1)
  assert.equal(status(db,h).pending.size,1)
  db.set(zh.storage+'B01',{passed:{exit:true}})
  assert.equal(status(db,zh).passed,0)
  db.set(zh.storage+'B01',{passed:{exit:true},checkEdition:2})
  assert.equal(status(db,zh).passed,1)
  assert.equal(inspect(eng).sharedOwners,49)
  assert.equal(inspect(eng).local,245)
  const altered=structuredClone(eng)
  altered.tasks.find(q=>q.track==='typed'&&q.level===1).track='workshop'
  assert.throws(()=>validate(altered))
})
test('duplicate positions do not overstate per-lesson coverage or filtered totals',()=>{
  const h=courses.get('history')
  assert.equal(inspect(h).exclusive,134)
  assert(release(h).some(m=>m.includes('46 个重复题位')))
  assert(release(h).some(m=>m.includes('2 课的每套五级')))
  const held=select({state:'hold',kind:'task'})
  assert.equal(new Set(held.map(r=>r.s.id+'/'+signature(r.q))).size,held.length)
  assert(held.every(r=>r.x.hold))
})

test('nine subject revisions pin their actual new routes and teacher review limits',()=>{
  assert.equal(Object.keys(locks).length,9)
  const count=(id,track)=>courses.get(id).tasks.filter(t=>t.track===track).length
  assert.deepEqual([count('chinese','decision'),count('chinese','writing'),count('english','oral'),count('civics','seminar'),count('history','map')],[15,36,1225,50,27])
  assert.equal(courses.get('history').tasks.filter(q=>q.owner.startsWith('R')&&q.level).length,30)
  for(const [id,s] of courses){
    assert(s.media.path&&s.media.status)
    assert.equal(inspect(s).local,s.lessons.length,id)
    assert.equal(inspect(s).exams,inspect(s).units,id)
    for(const key of inventory.packets[id].items.map(x=>x.id))assert(auditOne(id,key,s.sha).brief.includes(id==='biology'?'沿用既有资产，须核验稿音与图片版本，禁止重复配音':['mathematics','physics'].includes(id)?s.media.status:s.media.status+' 整批未放行'),id+' '+key)
  }
})
test('biology tail stays separate, cross-book mapping and paper review holds cannot be dropped',()=>{
  const p=inventory.packets.biology,s=courses.get('biology')
  assert.equal(p.later.length,9)
  assert.deepEqual(p.tail.items.map(i=>i.id),['EPB051','EPB052','EPB053'])
  const briefs=[p,...p.later,p.tail].flatMap(b=>b.items)
  assert.deepEqual(briefs.map(i=>[i.id,i.term]),s.lessons.map(l=>[l.id,l.book]))
  assert.equal(s.tasks.length,378)
  assert.equal(s.lessons.filter(l=>l.hold).length,53)
  assert.equal(inventory.legacy.filter(x=>x.subject==='biology').length,50)
  assert(auditOne('biology','EPB053',s.sha).brief.some(v=>v.includes('禁止重复配音')))
  const db=local()
  db.set(s.storage,{exams:{ch2:true},answers:{'EPB001-L1':{correct:false}}})
  assert(status(db,s).results.get('@ch2').passed)
  assert.equal(status(db,s).passed,1)
  assert(status(db,s).pending.has('EPB001-L1'))
})
