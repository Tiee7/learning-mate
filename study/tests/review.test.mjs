import assert from 'node:assert/strict'
import test from 'node:test'
import {audit,sources} from '../audit.mjs'
import {review,filter,csv,mark,pending} from '../review-model.mjs'
import {release,signature} from '../contract.mjs'
const rows=review(sources,audit)
const query=(kind,params={})=>filter(rows,{kind,...params})
test('semantic review uses every additional slot once and compares unordered choices and original answers',()=>{
  assert.equal(new Set(audit.pairs.map(r=>r.subject+'/'+r.left)).size,63)
  assert.equal(new Set(audit.pairs.map(r=>r.subject+'/'+r.right)).size,77)
  const counts={}
  for(const p of audit.pairs){
    counts[p.category]=(counts[p.category]||0)+1
    assert.equal(p.feedback,p.category==='prior')
    assert.equal(p.options,['prior','repeat'].includes(p.category))
    assert.equal(p.answer,['prior','repeat','sameFact'].includes(p.category))
    assert.equal(Boolean(p.pre),p.category==='prior')
  }
  assert.deepEqual(counts,{repeat:1,grammar:1,prior:63,place:8,synonym:1,angle:1,sameFact:2})
  assert.equal(query('pair',{category:'prior',subject:'history'}).length,34)
  assert.equal(query('pair',{category:'prior',subject:'civics'}).length,29)
  assert.equal(query('pair',{query:'=B38-L2'})[0].code,'EN187-R3')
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
  assert.equal(audit.sets.length,22)
  assert.equal(audit.sets.filter(x=>x.key.startsWith('@')).length,2)
  assert.deepEqual(query('gap').map(r=>[r.code,r.targets.length]),[['EN036',1],['EN187',1],['8B08',3],['9B18',2]])
})
test('all explicit edition holds have evidence and a source location, other cautions stay distinct',()=>{
  const editions=query('edition')
  assert.equal(editions.length,179)
  assert.equal(query('edition',{book:'九下'}).length,126)
  assert.equal(query('edition',{subject:'biology'}).length,53)
  assert.equal(query('edition',{subject:'physics'}).length,0)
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
  assert.equal(query('risk').length,21)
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
  for(const edit of [a=>a.pairs.pop(),a=>a.pins.history='0'.repeat(40),a=>a.gaps.pop(),a=>a.sets.pop(),
    a=>a.pairs.find(p=>p.pre).pre='9B22',a=>a.pairs.find(p=>p.pre).answer=false,a=>delete a.focus['biology/EPB001']]){
    const a=structuredClone(audit)
    edit(a)
    assert.throws(()=>review(sources,a))
  }
})
test('local draft marks and recorded errors cannot grant release or rewrite a course',()=>{
  const d=Object.fromEntries(rows.map(r=>[r.key,'ready']))
  assert.equal(filter(rows,{kind:'pair',stage:'ready'},d).length,77)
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
