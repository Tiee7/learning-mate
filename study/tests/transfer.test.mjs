import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {audit,sources} from '../audit.mjs'
import {parse,preview,apply,rollback} from '../transfer.mjs'
import {csv,filter,review} from '../review-model.mjs'
import {record,today} from '../teacher.mjs'
const films=JSON.parse(readFileSync(new URL('../data/films.json',import.meta.url)))
const rows=review(sources,audit,films)
const pick=kind=>rows.find(r=>r.kind===kind)
const samples=['gap','sets','pair','edition','risk','films'].map(pick)
const notes=Object.fromEntries(samples.map((r,i)=>[r.key,record(r,{date:today(),locator:'测试第1版第3次印刷',reason:'模拟,测试 "有引号" 的复核记录',reviewer:'TEST-'+i,decision:'checked',confirm:true})]))
const doc=csv(samples,{},notes)
const encode=table=>table.map(row=>row.map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\n')
const change=(name,val)=>{const table=parse(doc);table.at(-1)[table[0].indexOf(name)]=val;return encode(table)}
test('teacher CSV survives comma, quotes, optional BOM, LF and six different queues',()=>{
  for(const txt of [doc,encode(parse(doc))]){
    const plan=preview(txt,rows)
    assert.deepEqual(apply(plan,{}),notes)
    assert.equal(csv(samples,{},apply(plan,{})),doc)
    assert.equal(preview(txt,rows,notes).skipped,samples.length)
    assert.equal(preview(csv(samples),rows).blank,samples.length)
  }
})
test('one malformed or stale row blocks the batch before writing',()=>{
  const before=JSON.stringify(notes)
  for(const txt of ['','abc','"unfinished',doc+'bad',doc.replace('学科','科目'),doc.replace('核查号','核查\0号'),doc+'q"x',
    ...['核查号','放行','核查格式','学科提交','听审依据','成片清单','核验日期','独立核对声明','复测结果'].map(k=>change(k,'wrong')),
    change('责任学科复核记录','13900000000'),change('实际差异','=SUM(12345678)'),change('依据或版本定位','https://invalid.test/'),csv([pick('matrix')])])
    assert.throws(()=>preview(txt,rows,notes))
  assert.equal(before,JSON.stringify(notes))
})
test('conflicts cannot overwrite, same-file duplicates fail, stale commits and stale undo fail',()=>{
  assert.throws(()=>preview(change('责任学科复核记录','TEST-other'),rows,notes),/冲突/)
  assert.throws(()=>preview(csv([samples[0],samples[0]],{},notes),rows),/重复/)
  assert.throws(()=>apply(preview(doc,rows),notes),/变化/)
  const undo={after:JSON.stringify(notes),before:'{}'}
  assert.deepEqual(rollback(undo,notes),{})
  assert.throws(()=>rollback(undo,{}))
})
test('separate actual files, ledger-only, section references and unavailable media',()=>{
  const partitions={direct:65,ledger:50,section:9,repair:0,reference:7,legacy:99,missing:959}
  const ids=[]
  for(const [stage,count] of Object.entries(partitions)){
    const hits=filter(rows,{kind:'matrix',stage})
    assert.equal(hits.length,count)
    ids.push(...hits.map(x=>x.key))
  }
  assert.equal(new Set(ids).size,1189)
  assert.equal(filter(rows,{kind:'films',stage:'section'}).length,8)
  assert.equal(filter(rows,{kind:'films',stage:'activity'})[0].code,'A08')
  assert.equal(films.filter(f=>f.verification==='hash').length,16)
  assert.equal(films.filter(f=>f.verification==='prior-decode').length,64)
  for(const f of films){
    const [hit]=filter(rows,{kind:'films',query:f.digest})
    assert.equal(hit.video.f.id,f.id)
  }
  for(const stage of ['direct','ledger'])assert.equal(filter(rows,{kind:'films',stage}).length,partitions[stage])
})
test('all edition rows have dated public evidence and original restrictions',()=>{
  const ed=filter(rows,{kind:'edition'})
  assert.equal(ed.length,179)
  for(const r of ed){
    assert(r.reason.includes('2026-12-31')&&r.hold&&r.public.some(u=>u.includes('moe.gov.cn')))
  }
  assert.equal(filter(ed,{subject:'history',query:'23 课点'}).length,22)
})
test('geography R01 links five original recordings to four principal and three transfer topics only',()=>{
  const hits=filter(rows,{kind:'matrix',subject:'geography',stage:'reference',query:'R01'})
  assert.deepEqual(hits.map(r=>r.code).sort(),['G08','G10','G12','G15','G19','G20','G25'])
  assert.equal(hits.filter(r=>r.video.text.includes('仅跨册主题参考')).length,3)
  assert(!hits.some(r=>r.video.f||r.video.text.includes('B03')))
  assert(hits.every(r=>r.path.includes('REUSE.md')))
  const geo=filter(rows,{kind:'films',stage:'reference'})
  assert.equal(geo.length,5)
  assert(geo.every(x=>!x.l.id&&x.video.f.file&&x.action.includes('不计逐课覆盖')))
  assert.equal(filter(rows,{kind:'films',subject:'geography',query:'=G15'}).length,2)
  assert.equal(filter(rows,{kind:'films',subject:'geography',stage:'direct'}).length,0)
})
test('same EPC codes must never transfer a decision or film between subjects',()=>{
  const [ch,law]=['chinese','civics'].map(s=>filter(rows,{kind:'matrix',query:'='+s+'/EPC009'})[0])
  assert(ch.video.f&&ch.video.state==='ledger'&&law.video.f.file&&law.video.state==='direct'&&ch.video.f.digest!==law.video.f.digest)
  const table=parse(csv([filter(rows,{kind:'films',query:'=chinese/EPC001'})[0]]))
  table[1][0]='films/civics/EPC001'
  assert.throws(()=>preview(encode(table),rows))
})

test('CSV limit also applies to the final unterminated line',()=>{
  assert.equal(parse('head\n'+'x\n'.repeat(2499)+'x').length,2501)
  assert.throws(()=>parse('head\n'+'x\n'.repeat(2500)+'x'),/2500/)
})

test('chemistry introduction is archive-only, and each section maps to its own topic',()=>{
  const chems=filter(rows,{kind:'films',subject:'chemistry'})
  assert.deepEqual(Object.fromEntries(chems.map(r=>[r.code,r.linked.map(l=>l.id)])),
    {A01:[],A02:['CH01','CH02'],A03:['CH03'],A04:['CH04'],A05:['CH05'],A06:['CH06'],A07:['CH07'],A08:[],A09:['CH08'],A10:['CH09']})
  const [intro]=filter(chems,{stage:'intro'})
  const [head,data]=parse(csv([intro]))
  assert.equal(data[head.indexOf('课程或组')],'')
  assert.equal(data[head.indexOf('课程标识')],'')
  assert.equal(preview(csv(chems),rows).blank,10)
  assert.deepEqual(filter(rows,{kind:'films',subject:'civics'}).map(x=>x.code).sort(),
    Array.from({length:15},(_,i)=>'EPC'+String(i+1).padStart(3,'0')))
})

test('English B03 does not pick up the hexadecimal substring in EN010, full hash and prefix still locate it',()=>{
  const query=q=>filter(rows,{kind:'films',subject:'english',query:q}).map(r=>r.code)
  assert.deepEqual(query('B03'),['EN011','EN012','EN013','EN014','EN015'])
  const old=films.find(f=>f.id==='EN010')
  assert(old.digest.includes('b03'))
  assert.deepEqual(query(old.digest.slice(0,12)),['EN010'])
  assert.deepEqual(query(old.digest),['EN010'])
})
