const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {course}=require('../catalog.js')
const {takes,summary,followup,linked,report}=require('../reuse.cjs')
const read=name=>readFileSync(join(__dirname,'..',name),'utf8')

test('Original slot order, rollovers and final pair survive regrouping',()=>{
  const names=[['七下',13],['八上',15],['八下',14]].flatMap(([book,n])=>
    Array.from({length:n},(_,i)=>book+String(i+1).padStart(2,'0')))
  assert.deepEqual(takes.map(t=>t.slot),names)
  const batches=Object.groupBy(takes,t=>t.batch)
  assert.deepEqual(Object.values(batches).map(g=>g.length),[5,5,5,5,5,5,5,5,2])
  assert.deepEqual(batches.R03.map(t=>t.slot),['七下11','七下12','七下13','八上01','八上02'])
  assert.deepEqual(batches.R06.map(t=>t.slot),['八上13','八上14','八上15','八下01','八下02'])
  assert.deepEqual(batches.R09.map(t=>t.slot),['八下13','八下14'])
})

test('Reuse works both ways across volumes and partial links never imply production',()=>{
  assert.equal(followup.length,56)
  for(const t of takes){
    assert.ok(t.ids.length>0)
    assert.equal(t.ids.length,new Set(t.ids).size)
    assert.ok(t.ids.some(id=>followup.some(r=>r.id===id)))
    for(const id of t.ids){
      assert.ok(course.find(row=>row.id===id&&!row.movie))
      assert.ok(linked(id).includes(t))
    }
  }
  assert.deepEqual(followup.filter(t=>!linked(t.id).length).map(t=>t.id),
    ['G17','G18','G26','G28','G58','G63','G67','G69'])
  assert.deepEqual(linked('G53').map(t=>t.slot),['八下10','八下12','八下13'])
  assert.deepEqual(linked('G70').map(t=>t.slot),['八上15','八下14'])
  const template=read('review.template.csv').trim().split('\n').map(line=>line.split(','))
  const tree=read('TASKS.md')
  for(const t of followup){
    const row=template.find(c=>c[1]===t.id)
    assert.equal(row[4],summary(t.id))
    assert.equal(row.at(-1),'禁重配')
    assert.ok(tree.split('\n').find(s=>s.startsWith('| '+t.id+' ')).includes(summary(t.id)))
    const desc=read('briefs/'+t.batch+'.md').split('## '+t.id+'｜')[1].split('\n## ')[0]
    assert.ok(desc.includes(summary(t.id)))
    assert.ok(desc.includes('禁止重配'))
  }
})

test('Public crosswalk contains no source locations, working files or private contacts',()=>{
  assert.equal(read('REUSE.md'),report())
  for(const path of ['REUSE.md','reuse.cjs','review.template.csv','REVIEW.md','MEDIA.md','TASKS.md']){
    assert.doesNotMatch(read(path),/drive\.google\.com|docs\.google\.com|@gmail\.com|\/Users\/|\/workspace\/|data:audio|\.mp3|\.zip|待转接|等待转接/i)
  }
})
