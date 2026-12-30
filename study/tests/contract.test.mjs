import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validate,inspect,entries,find,release} from '../contract.mjs'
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
    assert.equal(select({subject:id,kind:'task'}).length,s.tasks.length)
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
    chinese:[180,44,0,36,36,428],mathematics:[200,200,34,34,34,1404],
    english:[245,0,49,49,147,686],physics:[95,95,23,23,95,708],
    chemistry:[45,45,0,11,45,327],biology:[0,0,0,0,0,0],
    geography:[85,0,9,0,0,139],history:[136,133,0,34,133,934],civics:[150,150,0,68,68,968]
  }
  for(const [id,s] of courses){
    const a=inspect(s)
    assert.deepEqual([a.lessons,a.local,a.shared,a.exams,a.examItems,a.items],expected[id],id)
    assert.equal(s.tasks.filter(q=>q.kind==='level').length,5*(a.local+a.shared))
  }
  assert.equal(select({kind:'course',state:'hold'}).length,126+50)
  assert.equal(select({kind:'task'}).length,5594)
  assert.equal(select({kind:'course'}).length,1136+50)
})
test('bad references, repeated levels, empty feedback index and duplicate IDs fail closed',()=>{
  for(const mutate of [
    s=>s.lessons.push(s.lessons[0]),s=>s.lessons[0].requires=['EPP095'],
    s=>s.tasks.push(s.tasks[0]),s=>s.tasks[0].owner='missing',s=>s.tasks[0].prompt='',
    s=>s.tasks.find(q=>q.level===3).level=4,s=>s.tasks.pop(),
    s=>s.tasks.find(q=>q.level===2).prompt=s.tasks.find(q=>q.level===1).prompt,
    s=>s.tasks.find(q=>q.kind==='exam').owner='EPP001'
  ]){
    const s=structuredClone(courses.get('physics'))
    mutate(s)
    assert.throws(()=>validate(s))
  }
})
test('a shared chapter exercise or single exit does not imply an individual five-level set',()=>{
  const m=courses.get('english'),g=courses.get('geography')
  assert(release(m).some(s=>s.includes('245 课')))
  assert(release(g).some(s=>s.includes('章测')))
  assert(release(courses.get('biology')).some(s=>s.includes('旧审稿')))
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
    history:['',{wrong:{'7A01-1':{id:'7A01'}}}],civics:['',{miss:{'EPC001-pre':'错因'}}]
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
  assert(geo.digital.some(s=>s.includes('章测')))
  assert(!geo.digital.some(s=>s.includes('禁止重配')))
  assert(auditOne('english','EN001').digital.some(s=>s.includes('逐课五级')))
  assert(!auditOne('physics','EPP001').digital.some(s=>s.includes('逐课五级')))
  assert(auditOne('english','EN245').brief.some(s=>s.includes('禁止配音')))
  assert(auditOne('physics','EPP001',locks.chinese.sha).digital.some(s=>s.includes('集成提交')))
  assert(auditOne('chinese','EPC999',locks.chinese.sha).brief.some(s=>s.includes('集成提交')))
  assert(!auditOne('chinese','EPC138').brief.some(s=>s.includes('旧版过渡')))
  assert(auditOne('civics','EPC138').brief.some(s=>s.includes('旧版过渡')))
})
