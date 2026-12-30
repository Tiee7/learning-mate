const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
require('../curriculum/lessons.js')
require('../practice/variants.js')
require('../interactive/models.js')

assert.equal(chemRows.length,45)
assert.equal(chemPractice.length,45)
assert.equal(chemModels.length,45)
const questions=new Set(), chapters=new Set()
let executions=0
for(const [i,row] of chemRows.entries()){
  const [id,chapter,topics,pre,title,hook,,,,...diag]=row
  const pack=fs.readFileSync(path.resolve(__dirname,'../batches/B'+String(1+Math.floor(i/5)).padStart(2,'0')+'.md'),'utf8')
  assert.equal(row.length,13)
  assert.ok(row.every(Boolean))
  assert.equal(Number(id),i+1)
  assert.equal(chemPractice[i].id,id)
  assert.equal(chemPractice[i].items.length,5)
  assert.equal(Number(chapter.split('.')[0])<=7,i<27)
  assert.match(topics,/^[1-5](,[1-5])*$/)
  if(i) for(const p of pre.split(','))assert.ok(Number(p)<Number(id)&&chemRows[Number(p)-1][0]===p)
  assert.ok(pack.includes('## CH'+id+'　'+title))
  assert.ok(pack.includes(hook))
  assert.equal((pack.match(/^## CH/gm)||[]).length,5)
  if(i<44)assert.ok(pack.includes('》'+chemRows[i+1][5]))
  else assert.ok(pack.includes('全程收束'))
  for(const q of [diag,...chemPractice[i].items]){
    assert.equal(q.length,4)
    assert.ok(q.every(t=>t.trim()))
    assert.notEqual(q[1],q[2])
    if(q[2]==='#')assert.ok(Number.isFinite(Number(q[1])))
    assert.ok(!questions.has(q[0]),q[0])
    questions.add(q[0])
  }
  chapters.add(chapter)
  const {controls,run}=chemModels[i]
  const results=new Set()
  function sample(values){
    const c=controls[values.length]
    if(!c){
      const result=run(...values)
      assert.ok(result.key&&result.value&&result.note)
      const txt=JSON.stringify(result)
      assert.doesNotMatch(txt,/NaN|Infinity|null|undefined/)
      results.add(txt)
      executions++
      return
    }
    const options=c.labels?c.labels.map((_,idx)=>idx):Array.from({length:(c.max-c.min)/c.interval+1},(_,idx)=>idx*c.interval+c.min)
    assert.ok(options.includes(c.start))
    options.forEach(v=>sample([...values,v]))
  }
  sample([])
  assert.ok(results.size>1,id)
}
assert.equal(questions.size,270)
;[2,3,3,3,2,3,2,3,3,3,2].forEach((count,i)=>{
  for(let j=1;j<=count;j++)assert.ok(chapters.has((i+1)+'.'+j))
})
const modelAt=(id,...args)=>chemModels[id-1].run(...args)
assert.equal(modelAt(5,200,100).value,'21%')
assert.equal(modelAt(5,200,50).value,'10.5%')
assert.deepEqual(modelAt(14,3,3).table.map(t=>t[1]),['2 × 3 = 6','3 × 3 = 9','12 × 3 = 36'])
assert.equal(modelAt(15,2,3).value,'0')
assert.equal(modelAt(16,3).value,'342')
assert.equal(modelAt(17,7,1).value,'86 g')
assert.match(modelAt(18,2,2,1).key,/最简配平/)
assert.match(modelAt(18,4,4,2).key,/约简/)
assert.match(modelAt(18,2,1,1).key,/待配平/)
assert.equal(modelAt(19,18,100).value,'16 g')
assert.equal(modelAt(25,1,1,0).value,'条件不足')
assert.equal(modelAt(30,1,2).value,'析出铜')
assert.equal(modelAt(30,2,1).value,'无置换')
assert.equal(modelAt(34,50,30).value,'10 g')
assert.equal(modelAt(35,100,50,30).value,'23.08%')
assert.equal(modelAt(35,100,0,30).value,'0%')
assert.equal(modelAt(38,7).value,'中性')
assert.equal(modelAt(40,6,6).value,'恰好中和')
assert.equal(modelAt(42,3,5).value,'3 份')
assert.equal(modelAt(45,2,4).value,'4 kg')
console.log({lessons:chemRows.length,chapters:chapters.size,questions:questions.size,executions})
let total=0
for(const [id,solution] of Object.entries({'30':[1,1,1,1],'39':[1,6,2,3],'40':[1,2,1,2],'42':[1,1,1,2]})){
  const m=chemTransfers[id]
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++)for(let d=1;d<=6;d++){
    const input=[a,b,c,d]
    const result=m.run(...input)
    const proportional=input.every((n,i)=>n===a*solution[i])
    assert.equal(result.key,proportional?(a===1?'最简配平':'已守恒，需约简'):result.key)
    assert.equal(result.key.startsWith('待配平'),!proportional)
    total++
  }
}
console.log('Transfer coefficient combinations',total)
for(const [key,[message,target]] of Object.entries(chemHints)){
  const [id,index,value]=key.split('-')
  const question=chemPractice[+id-1].items[+index-1]
  assert.equal(question[2],'#')
  assert.notEqual(+value,+question[1])
  assert.ok(message&&chemRows[+target-1])
}
console.log('Numeric error patterns',Object.keys(chemHints).length)
