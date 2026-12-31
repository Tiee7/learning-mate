import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {storage,remember,status,trialSpace} from '../state.mjs'
import {day,board,dueAfterCorrection,markKey,planKey,point,resume,startOf,schedule} from '../learning.mjs'
import {snapshot,previewRestore,previewLegacy,commit,limit} from '../backup.mjs'
const read=f=>JSON.parse(readFileSync(new URL('../data/'+f+'.json',import.meta.url)))
const all=read('index').map(x=>read(x.id))
const get=id=>all.find(s=>s.id===id)
const memory=()=>{
  const raw=new Map()
  return {raw,getItem:k=>raw.get(k)??null,setItem:(k,v)=>raw.set(k,v),removeItem:k=>raw.delete(k)}
}
const bio=get('biology')
const date=new Date(2026,11,31,23,59)
function fill(db){
  const d=storage(()=>db)
  const entries={
    chinese:{passed:{'EPC001-1':true},misses:{'EPC001-2':1},draft:'private',checkEdition:2},
    mathematics:{ok:{'EPM001-1':true},errors:{'EPM001-2':{count:1}}},
    english:{records:[{solved:[true],spoken:true}],errors:{'B01-L2':{fixed:false,last:2}}},
    physics:{answers:{EPP001L1:{correct:true,errors:0},EPP001L2:{correct:false,errors:1}}},
    chemistry:{'01':{solved:[true,true],pending:[false,false,true]}},
    biology:{answers:{'EPB001-L1':{correct:true},'EPB001-L2':{correct:false}},draft:{private:'not transferred'}},
    geography:{passed:{'EPG001-v1':true},errors:{'EPG001-v2':2}},
    history:{revision:2,priorR5:{},pass:{},done:{'7A01-1':true},wrong:{'7A01-2':{id:'7A01',index:2,error:'private'}}},
    civics:{passed:{'EPC001-0':true,'EPC001-3':true},miss:{'EPC001-1':'private'}}
  }
  for(const s of all){
    d.set(s.storage+(s.id==='chinese'?'B01':''),entries[s.id])
    remember(d,s,s.lessons[0].id,'visit')
    remember(d,s,s.lessons[0].id,'mark')
    schedule(d,s,s.lessons[0].id,3,date)
    d.set('learning-mate.review.teacher.private',{private:'private'})
  }
  return d
}
test('all 1189 plan, diagnostic, prerequisite and transfer targets refer to the pinned curriculum',()=>{
  const d=storage(memory)
  for(const s of all){
    const model=board(d,s,status(d,s))
    for(const l of s.lessons){
      const x=model.stages.get(l.id)
      assert.equal(x.levels.size,5)
      assert(!x.finished&&!x.right&&!x.self)
      const other=model.transfer(l)
      assert(other&&other.l.unit!==l.unit)
      for(const p of [startOf(s,l),model.suggest(l).target,other.target]){
        assert([...s.lessons,...s.groups].some(x=>x.id===p.id))
        if(p.q)assert(s.tasks.some(q=>q.owner===p.id&&q.key===p.q))
      }
    }
  }
})
test('visit, manual marks, objective grades, oral practice and self checks stay distinct',()=>{
  const raw=memory(),d=fill(raw)
  for(const s of all){
    const model=board(d,s,status(d,s)),first=model.list[0]
    assert(first.marked&&!first.finished&&first.opened)
    assert.equal(first.right,s.id==='english'?0:1,s.id)
    assert.equal(first.self,s.id==='civics'?1:0)
    assert.equal(model.misses.length,1,s.id)
    assert.equal(first.due,'2027-01-03')
  }
  const b=board(d,bio,status(d,bio))
  assert.equal(b.suggest(b.list[1].l).target.q,'EPB001-L2')
  assert.equal(b.transfer(b.list[0].l).l.id,'EPB008')
})
test('precise task survives later same-lesson timestamp, chapter navigation and corrections',()=>{
  const d=fill(memory())
  point(d,bio,'EPB001','EPB001-L2')
  const before=status(d,bio)
  assert.equal(resume(d,bio,{...before,at:Date.now()+1}).q,'EPB001-L2')
  point(d,bio,'EPB002','EPB001-L2')
  assert.equal(d.get(planKey(bio)).point.id,'EPB001')
  point(d,bio,'@ch1','ch1-Q0')
  assert.equal(resume(d,bio,before).q,'ch1-Q0')
  d.set(bio.storage,{answers:{'EPB001-L2':{correct:true}}})
  dueAfterCorrection(d,bio,before,status(d,bio),date)
  assert.equal(d.get(planKey(bio)).calendar.EPB001,'2027-01-01')
  assert.equal(day(1,new Date(2028,1,28)),'2028-02-29')
  schedule(d,bio,'EPB001',null)
  assert.equal(board(d,bio,status(d,bio)).due.length,0)
})
test('all nine native projections round trip without draft, identity or teacher records',()=>{
  const db=memory();fill(db)
  const text=JSON.stringify(snapshot(db,all))
  assert(!/private|teacher|draft|not transferred/.test(text))
  const dest=memory(),t=storage(()=>dest)
  t.set('learning-mate.review.teacher.test',{secret:'preserved'})
  const undo=commit(dest,previewRestore(dest,all,text))
  assert.equal(JSON.stringify(snapshot(dest,all)),text)
  for(const s of all){
    assert.equal(status(t,s).pending.size,1)
    assert.equal(status(t,s).measured.size,1,s.id)
  }
  assert.equal(t.get('learning-mate.review.teacher.test').secret,'preserved')
  commit(dest,undo);assert.equal(dest.raw.size,1)
})
test('malformed, stale, invalid routes, prototype and cross-mode records rejected before writing',()=>{
  const db=memory();fill(db)
  const text=JSON.stringify(snapshot(db,all)),origin=[...db.raw]
  const mutate=op=>{const f=JSON.parse(text);op(f);return JSON.stringify(f)}
  for(const input of ['{}','not a file','x'.repeat(limit+1),text.slice(0,-1)+',"__proto__":{}}',
    mutate(f=>f.version=1),mutate(f=>f.subjects[0].sha='f'.repeat(40)),mutate(f=>f.subjects[0]=f.subjects[1]),
    mutate(f=>f.subjects[0].marks.teacher=true),mutate(f=>f.subjects[1].practice.ok.EN005=true),
    mutate(f=>f.subjects[1].plan.point={id:'../review.html'}),mutate(f=>f.subjects[1].plan.calendar.EPM001='2026-02-31'),
    mutate(f=>f.subjects[5].practice.answers['EPB001-L1'].correct='true')])
    assert.throws(()=>previewRestore(db,all,input))
  assert.deepEqual([...db.raw],origin)
})
test('concurrent changes and storage failure do not partially restore data',()=>{
  const source=memory();fill(source)
  const text=JSON.stringify(snapshot(source,all)),db=memory(),proposal=previewRestore(db,all,text)
  db.setItem(markKey(bio),'{}')
  assert.throws(()=>commit(db,proposal),/另一页面/)
  assert.equal(db.raw.size,1)
  db.raw.clear()
  const set=db.setItem
  let writes=0
  db.setItem=(k,v)=>{if(++writes===8)throw Error('quota');set(k,v)}
  assert.throws(()=>commit(db,proposal),/已回滚/)
  assert.equal(db.raw.size,0)
})
test('teacher trials and local legacy migration use separate stores and respect new positions',()=>{
  const db=memory(),d=storage(()=>db),teacher=storage(()=>trialSpace(db))
  d.set(markKey(bio),{last:'EPB001',at:1,EPB001:{review:true}})
  teacher.set(markKey(bio),{last:'EPB004',at:3})
  point(d,bio,'EPB002','EPB002-L1')
  const restore=commit(db,previewLegacy(db,all))
  assert.equal(d.get(planKey(bio)).point.id,'EPB002')
  assert.equal(d.get(planKey(bio)).calendar.EPB001,day())
  assert.equal(teacher.get(markKey(bio)).last,'EPB004')
  assert.throws(()=>previewLegacy(db,all))
  commit(db,restore)
  assert.equal(d.get(markKey(bio)).last,'EPB001')
})

test('legacy history migration drops replaced tasks without touching the original publication',()=>{
  const db=memory(),d=storage(()=>db),s=get('history')
  const old={done:{'9B19-1':true,'9B18-1':true,'9B19-2-B':true},wrong:{'9B19-1-B':{id:'9B19'}},pass:{}}
  d.set('mrcloud.history.study.v1',old)
  const buf=JSON.stringify(snapshot(db,all))
  const copy=memory()
  commit(copy,previewRestore(copy,all,buf))
  const next=status(storage(()=>copy),s)
  assert.deepEqual([...next.measured],['9B19-2-B'])
  assert.equal(next.pending.size,0)
  assert.deepEqual(d.get('mrcloud.history.study.v1'),old)
  assert.deepEqual(JSON.stringify(snapshot(copy,all)),buf)
})
test('dated reviews are visible in gallery and can be removed without clearing answers',()=>{
  const d=fill(memory())
  assert.equal(status(d,bio).results.get('EPB001').review,true)
  schedule(d,bio,'EPB001',null)
  const after=status(d,bio)
  assert.equal(after.results.get('EPB001').review,false)
  assert.equal(after.pending.size,1)
  assert.equal(after.measured.size,1)
})
test('old history gradebook isolates replaced misses and preserves archived credit through backup',()=>{
  const s=get('history'),db=memory(),store=storage(()=>db)
  const before={revision:2,pass:{},done:{'9B18-1':true,'9B19-2-B':true},
    wrong:{'8B03-2-B':{id:'8B03',index:2},'8B03-0':{id:'8B03',index:0}}}
  store.set('mrcloud.history.study.v1',before)
  const text=JSON.stringify(snapshot(db,[s])),to=memory(),dest=storage(()=>to)
  commit(to,previewRestore(to,[s],text))
  assert.deepEqual(dest.get(s.storage).priorR5,{'9B18-1':true})
  assert.deepEqual([...status(dest,s).pending],['8B03-0'])
  assert.deepEqual([...status(dest,s).measured],['9B19-2-B'])
  assert.deepEqual(store.get('mrcloud.history.study.v1'),before)
  assert.equal(JSON.stringify(snapshot(to,[s])),text)
  dest.set(s.storage,{...before,priorR5:{}})
  assert(status(dest,s).pending.has('8B03-2-B'))
  assert(status(dest,s).measured.has('9B18-1'))
})
test('civics v1 carries only a valid position, and cannot wipe v2 answers',()=>{
  const s=get('civics'),db=memory(),store=storage(()=>db)
  const key='learning-mate.civics.v1'
  store.set(key,{last:151})
  assert.throws(()=>previewLegacy(db,[s]))
  store.set(key,{last:135,passed:{'EPC135-0':true},miss:{'EPC135-pre':'legacy'}})
  commit(db,previewLegacy(db,[s]))
  assert.deepEqual(store.get(planKey(s)).point,{id:'EPC135'})
  const doc=snapshot(db,[s])
  assert.deepEqual(doc.subjects[0].practice,{last:135,passed:{},exams:{},miss:{}})
  const dest=memory(),d=storage(()=>dest)
  d.set(s.storage,{last:7,passed:{'EPC007-0':true},exams:{},miss:{'EPC007-pre':'current'}})
  const undo=commit(dest,previewRestore(dest,[s],JSON.stringify(doc)))
  assert(status(d,s).pending.has('EPC007-pre'))
  assert(status(d,s).measured.has('EPC007-0'))
  assert.equal(d.get(s.storage).last,135)
  commit(dest,undo)
  assert.equal(d.get(s.storage).last,7)
})
