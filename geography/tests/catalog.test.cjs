const {test} = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync,existsSync} = require('node:fs')
const {join} = require('node:path')
const {course} = require('../catalog.js')
const ids = course.map(r=>r.id)
const sequence = n=> Array.from({length:n},(_,i)=>i+1)
test('all four books, 78 entries, separate skills supplement and a DAG',()=>{
  assert.equal(course.length,85)
  assert.equal(new Set(ids).size,85)
  assert.equal(new Set(course.map(r=>r.exercise)).size,85)
  assert.deepEqual([...new Set(course.flatMap(r=>r.std))].sort((a,b)=>a-b),sequence(78))
  assert.deepEqual([...new Set(course.map(r=>r.toc))].sort(),['SUPP-STD064',...sequence(78).map(i=>'TOC-'+String(i).padStart(3,'0'))])
  assert.deepEqual(['七年级上册','七年级下册','八年级上册','八年级下册'].map(b=>new Set(course.filter(r=>r.book===b&&r.toc.startsWith('TOC')).map(r=>r.toc)).size),[22,17,19,20])
  for(const [i,r] of course.entries()){
    assert.ok(r.pre.every(p=>ids.slice(0,i).includes(p)),r.id)
    assert.ok(!i||r.pre.length)
    assert.ok(r.question.endsWith('？')&&r.facts.length>=3&&r.trap&&r.asset&&r.answer&&r.wrong!==r.answer,r.id)
    assert.ok(r.movie ? !r.batch : r.batch)
  }
})
test('15 preserved movie IDs in teaching order, 14 batches of five, real previews',()=>{
  assert.deepEqual(course.filter(r=>r.movie).map(r=>Number(r.movie.slice(3,6))),[1,2,3,4,5,9,6,7,10,8,11,12,13,14,15])
  for(const b of sequence(14)){
    const batch='B'+String(b).padStart(2,'0')
    const body=readFileSync(join(__dirname,'../briefs',batch+'.md'),'utf8')
    const rows=course.filter(r=>r.batch===batch)
    assert.equal(rows.length,5)
    assert.equal(body.match(/^## G/gm).length,5)
    for(const r of rows){
      const next=course[course.indexOf(r)+1]
      assert.ok(body.includes(r.id+'｜'+r.title)&&body.includes(r.question),r.id)
      if(next) assert.ok(body.includes(next.question),r.id)
    }
  }
})
test('543 distinct section and supplement paragraphs',()=>{
  const seen=new Set()
  for(const r of course) for (const [range,a,b] of r.refs){
    const [first,last=first]=range.split('-').map(Number)
    assert.equal(b-a,2*(last-first))
    for(let i=first;i<=last;i++) seen.add(r.toc+'-P'+String(i).padStart(2,'0'))
  }
  assert.equal(seen.size,543)
})
test('optional independent check on pinned mrcloud checkout', {skip:!process.env.MRCLOUD_GEO},()=>{
  const path=process.env.MRCLOUD_GEO
  const lines=readFileSync(join(path,'ALL-NARRATION.md'),'utf8').split('\n')
  for(const r of course){
    for(const [range,a,b] of r.refs){
      const first=Number(range.split('-')[0])
      for(let line=a;line<=b;line+=2) assert.ok(lines[line-1].startsWith('**'+r.toc+'-P'+String(first+(line-a)/2).padStart(2,'0')+'**'),r.id)
    }
    if(r.movie){
      const report=r.movie.replace(r.id,'acceptance').replace('.mp4','.md')
      const file=join(path,'episodes',r.id,report)
      assert.ok(existsSync(file),r.id)
      assert.match(readFileSync(file,'utf8'),/人工逐句听审/)
    }
  }
})
test('78 section starts from public TOCs, no guesses for the supplement',()=>{
  const verified=course.filter(r=>r.start)
  assert.equal(new Set(verified.map(r=>r.toc)).size,78)
  assert.equal(verified.find(r=>r.id==='G01').start,82)
  assert.equal(verified.find(r=>r.id==='G04').start,94)
  assert.equal(verified.find(r=>r.id==='G31').start,124)
  assert.equal(verified.find(r=>r.id==='G50').start,128)
  assert.ok(!verified.some(r=>r.id==='EPG013'))
  assert.deepEqual(verified.filter(r=>r.book==='八年级下册').map(r=>r.start),
    [2,7,16,25,28,36,41,46,50,57,61,68,75,78,88,95,103,110,117,119])
  for(const r of verified)assert.match(r.preview,/^https:\/\//)
})
test('Media routing locks all 56 tasks linked to the three volumes with existing scripts and audio',()=>{
  const rows=readFileSync(join(__dirname,'../review.template.csv'),'utf8').trim().split('\n').slice(1)
  assert.equal(rows.length,70)
  for(const [i,line] of rows.entries()){
    const r=course[15+i],cells=line.split(',')
    assert.equal(cells.length,17)
    assert.deepEqual(cells.slice(0,3),[r.batch,r.id,r.title])
    assert.equal(cells[16],i<14?'未放行':'禁重配')
    if(i>=14){
      const body=readFileSync(join(__dirname,'../briefs',r.batch+'.md'),'utf8')
      assert.match(body,/禁止重配/)
      assert.doesNotMatch(body,/Gemini TTS/)
    }
  }
  const tail=readFileSync(join(__dirname,'../briefs/UPPER03.md'),'utf8')
  assert.deepEqual([...tail.matchAll(/^## (G\w+)｜/gm)].map(m=>m[1]),['G11','G12','G13a','G13b','G14'])
  assert.doesNotMatch(tail,/G15/)
})
