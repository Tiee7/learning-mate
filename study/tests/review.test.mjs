import assert from 'node:assert/strict'
import test from 'node:test'
import {audit,sources} from '../audit.mjs'
import {review,filter,csv,mark,pending} from '../review-model.mjs'
import {release,signature} from '../contract.mjs'
const rows=review(sources,audit)
const query=(kind,params={})=>filter(rows,{kind,...params})
test('semantic review uses every additional slot once and compares unordered choices and original answers',()=>{
  assert.equal(new Set(audit.pairs.map(r=>r.subject+'/'+r.left)).size,58)
  assert.equal(new Set(audit.pairs.map(r=>r.subject+'/'+r.right)).size,71)
  const counts={}
  for(const p of audit.pairs){
    counts[p.category]=(counts[p.category]||0)+1
    assert.equal(p.feedback,p.category==='prior')
    assert.equal(p.options,['prior','repeat'].includes(p.category))
    assert.equal(p.answer,['prior','repeat','sameFact'].includes(p.category))
    assert.equal(Boolean(p.pre),p.category==='prior')
  }
  assert.deepEqual(counts,{prior:63,place:6,synonym:1,angle:1})
  assert.equal(query('pair',{category:'prior',subject:'history'}).length,34)
  assert.equal(query('pair',{category:'prior',subject:'civics'}).length,29)
  assert.equal(query('gap',{query:'=B38-L2'})[0].code,'EN187-R3')
  assert(!JSON.stringify(audit.pairs).includes('the room is'))
})
test('no whole set repeats even after ignoring level order and track labels',()=>{
  let n=0
  for(const s of sources){
    const tracks=new Map()
    for(const q of s.tasks.filter(q=>q.kind==='level')){
      const key=q.owner+' '+q.track
      if(!tracks.has(key))tracks.set(key,[])
      tracks.get(key).push(signature(q))
    }
    assert.equal(tracks.size,new Set([...tracks.values()].map(qs=>JSON.stringify(qs.sort()))).size)
    n+=tracks.size
  }
  assert.equal(n,1551)
  assert.equal(audit.sets.length,12)
  assert.equal(audit.sets.filter(x=>x.key.startsWith('@')).length,0)
  assert.deepEqual(audit.gaps,[])
  assert.equal(query('gap',{stage:'open'}).length,8)
  assert.equal(query('gap',{stage:'separated'}).length,6)
  assert.equal(query('sets',{stage:'separated'}).length,10)
  assert.equal(query('sets',{stage:'open'}).length,12)
  for(const row of query('sets'))assert.deepEqual(row.targets.map(t=>t.level),[1,2,3,4,5])
  for(const row of [...query('sets'),...query('gap')])assert.equal(row.public.length,2)
})
test('all explicit edition holds have evidence and a source location, other cautions stay distinct',()=>{
  const editions=query('edition')
  assert.equal(editions.length,179)
  assert.equal(query('edition',{book:'九下'}).length,126)
  assert.equal(query('edition',{subject:'biology'}).length,53)
  assert.equal(query('edition',{subject:'physics'}).length,0)
  assert.equal(query('edition',{subject:'english'}).filter(r=>r.action.includes('只作选学')).length,10)
  assert.equal(query('matrix',{subject:'physics'}).filter(r=>r.action.includes('未确认印次')).length,64)
  for(const r of editions){
    assert(r.l.hold&&r.public.every(url=>url.startsWith('https://'))&&r.public.length&&r.action.includes('ISBN'))
    assert(r.detail.includes(r.l.context))
  }
  assert.equal(Object.keys(audit.sections).length,64)
  assert.equal(new Set(Object.values(audit.sections).map(v=>v.split(' · ')[0])).size,22)
  assert.equal(query('matrix',{query:'KB246'})[0].code,'EPB037')
  assert.equal(query('matrix',{query:'=ＥＰＣ００１'}).length,2)
  assert.equal(query('matrix',{query:'=EPC001',subject:'chinese'}).length,1)
})
test('risk checks span nine subjects, and cross-subject suggestions never alter prerequisites',()=>{
  assert.equal(query('risk').length,22)
  assert.deepEqual(query('risk',{query:'同义题对'})[0].targets.map(x=>x.key),['8B04-1','9B19-1'])
  assert.equal(new Set(query('risk').map(r=>r.s.id)).size,9)
  assert.equal(query('risk',{query:'旧稿查重'}).length,8)
  const connections=query('matrix',{stage:'link'})
  assert.equal(connections.length,16)
  assert.equal(new Set(connections.map(r=>r.s.id)).size,9)
  for(const r of connections)for(const t of r.links){
    assert(t.subject!==r.s.id&&t.text)
    assert(connections.find(x=>x.s.id===t.subject&&x.l.id===t.id).links.some(x=>x.id===r.l.id&&x.subject===r.s.id))
  }
})
test('invalid review versions, missing duplicate pairs and altered prerequisites fail closed',()=>{
  for(const edit of [a=>a.pairs.pop(),a=>a.pins.history='0'.repeat(40),a=>a.gaps.push('english/EN036'),a=>a.sets.pop(),
    a=>a.pairs.find(p=>p.pre).pre='9B22',a=>a.pairs.find(p=>p.pre).answer=false,a=>delete a.focus['biology/EPB001']]){
    const a=structuredClone(audit)
    edit(a)
    assert.throws(()=>review(sources,a))
  }
})
test('local draft marks and recorded errors cannot grant release or rewrite a course',()=>{
  const d=Object.fromEntries(rows.map(r=>[r.key,'ready']))
  assert.equal(filter(rows,{kind:'pair',stage:'ready'},d).length,71)
  assert.equal(mark({foo:'approved'},'foo'),'todo')
  const progress=new Map([['english',{pending:new Set(['EN036-R3','B08-L1'])}]])
  const misses=filter(rows,{kind:'matrix',stage:'miss'},d,progress)
  assert.equal(misses.length,1)
  assert.deepEqual(pending(misses[0],progress).map(q=>q.key),['EN036-R3'])
  assert.equal(sources.filter(s=>release(s).length).length,6)
  const out=csv(rows,d)
  assert.equal((out.match(/"未放行"/g)||[]).length,rows.length)
  assert(!out.includes('已放行'))
  assert.equal(out.split('\r\n').length,rows.length+2)
})
test('CSV exports sanitize formula-like values, quotes and line breaks',()=>{
  const data=csv([{...query('risk')[0],detail:'=2+3',title:' \t@ROW()\n"x"',action:'－1'}])
  assert(data.includes("'=2+3")&&data.includes("'  @ROW()")&&data.includes('""x""')&&data.includes("'－1"))
  assert.equal(data.split('\r\n').length,3)
  assert.equal(data.charCodeAt(0),0xfeff)
})
import {record,current,today} from '../teacher.mjs'
import {indexFilms,archiveLink} from '../film-index.mjs'
import {readFileSync} from 'node:fs'
const films=JSON.parse(readFileSync(new URL('../data/films.json',import.meta.url)))
test('teacher record requires date, independent confirmation and edition evidence without unblocking',()=>{
  const row=query('edition')[0]
  const draft={reviewer:'QA-1',date:today(),decision:'checked',locator:'模拟第1版第2印',reason:'仅用于本地自动化测试。',confirm:true}
  for(const mutation of [{decision:'pass'},{confirm:false},{reviewer:''},{locator:'旧书目录'},{locator:'版次印次不详'},{reviewer:'13900000000'},{date:'2099-02-30'},{reason:'https://example.com/test'}])
    assert.throws(()=>record(row,{...draft,...mutation}))
  assert.doesNotThrow(()=>record(row,{...draft,locator:'模拟 ISBN 9780000000000 第1版第2次印刷'}))
  const notes={[row.key]:record(row,draft)}
  assert.equal(current(row,notes).decision,'checked')
  assert.equal(current({...row,s:{sha:'different'}},notes),null)
  assert(csv([row],{},notes).includes('未放行'))
  assert.equal(filter(rows,{kind:'edition',stage:'noted'},{},new Map(),notes).length,1)
})
test('archive proof keeps private, MP4 and topic-only records separate',()=>{
  const desk=review(sources,audit,films),movies=desk.filter(r=>r.kind==='films')
  assert.equal(movies.length,59)
  const row=movies.find(r=>r.code==='EN008')
  assert(row&&!row.video.f.file)
  assert.equal(movies.filter(r=>r.s.id==='physics'&&r.video.f.file&&r.video.f.version==='B02 v2').length,5)
  assert.equal(movies.find(r=>r.s.id==='chinese'&&r.code==='EPC009').video.f.version,'grade7a-b02-v1 · v1')
  const note=record(row,{reviewer:'QA-2',date:today(),decision:'compare',locator:'私有清单',reason:'仅用于本地测试模拟。',confirm:true})
  assert.equal(current({...row,video:{f:{digest:'different'}}},{[row.key]:note}),null)
  assert.equal(movies.filter(r=>r.video.f.file).length,32)
  assert.equal(movies.filter(r=>r.video.f.scope==='section').length,2)
  assert.equal(desk.filter(r=>r.kind==='matrix'&&r.video.f?.scope==='lesson').length,57)
  assert.throws(()=>indexFilms([...films,films[0]],sources))
  assert.throws(()=>indexFilms([{...films[0],id:'EN999'}],sources))
  assert.throws(()=>archiveLink(films[0],'chinese/../../secret'))
  assert(!csv(movies).includes('drive.google.'))
})
