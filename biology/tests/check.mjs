import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {load,makeSubject} from '../adapter.mjs'
import vm from 'node:vm'
const {groups,lessons,tasks,standards,textbook}=load()
const pts=lessons.flatMap(x=>x.points)
const unique=(xs,n)=>{assert.equal(xs.length,n);assert.equal(new Set(xs).size,n)}
unique(textbook.map(x=>x.id),64)
assert.equal(new Set(textbook.map(x=>x.chapter)).size,22)
assert.deepEqual(new Set(textbook.map(x=>x.id)),new Set(pts.flatMap(x=>x.ref.split(' '))))
unique(lessons.map(x=>x.example[0]),53)
unique([...lessons.map(x=>x.example[0]),...tasks.map(q=>q.prompt)],431)
unique(groups.map(x=>x.id),10)
unique(lessons.map(x=>x.id),53)
unique(pts.map(x=>x.id),257)
unique(standards.map(x=>x.id),186)
unique(tasks.map(x=>x.key),378)
unique(tasks.map(x=>x.prompt.normalize('NFKC').replace(/[\p{P}\s]/gu,'')),378)
unique(tasks.map(x=>x.why),378)
unique(lessons.flatMap(l=>l.paragraphs),227)
const owners=new Map(lessons.flatMap(l=>l.points.map(p=>[p.id,l.id])))
const index=new Map(pts.map(p=>[p.id,p]))
const seen=new Set()
function visit(p,path=[]){
  assert(p&&!path.includes(p.id))
  if(seen.has(p.id))return
  for(const k of p.requires)visit(index.get(k),[...path,p.id])
  seen.add(p.id)
}
pts.forEach(p=>visit(p))
for(const [i,l] of lessons.entries()){
  assert.equal(l.id,'EPB'+String(i+1).padStart(3,'0'))
  assert(l.points.length&&l.paragraphs.length>=3)
  assert(l.paragraphs.every(p=>p.length>=35&&!/占位|TODO|中考真题|下一课/.test(p)))
  assert(l.requires.every(k=>lessons.slice(0,i).some(x=>x.id===k)))
  const aux=l.points.flatMap(p=>p.requires.map(k=>owners.get(k))).filter(k=>k!==l.id)
  assert.deepEqual([...new Set(aux)].sort(),l.requires)
  const items=tasks.filter(q=>q.owner===l.id)
  assert.deepEqual(items.map(q=>q.level),[0,1,2,3,4,5])
  assert(items[0].kind==='diagnostic')
  assert(groups.some(g=>g.ch===l.ch&&g.title===l.chapter))
}
for(const g of groups)assert.equal(tasks.filter(q=>q.owner===g.id&&q.kind==='exam').length,6)
for(const q of tasks){
  assert(q.options.every(x=>x.trim())&&q.why.length>=15)
  unique(q.options,3)
  const l=lessons.find(x=>x.id===q.back)
  assert(l&&(q.kind==='exam'?q.owner==='@ch'+l.ch:q.owner===l.id))
}
const links=new Set(pts.flatMap(p=>[p.content,p.ability,p.lab,p.practice].flatMap(c=>c.split(' ').filter(Boolean).map(id=>id+'-'+p.id))))
assert.equal(links.size,605)
assert.deepEqual(new Set(standards.flatMap(r=>r.points.map(id=>r.id+'-'+id))),links)
for(const r of standards)assert.deepEqual([...new Set(r.points.map(k=>owners.get(k)))].sort(),r.lessons)
const box={window:{}}
vm.runInNewContext(readFileSync(new URL('../labs.js',import.meta.url),'utf8'),box)
const labs=box.window.bioLabs
unique(labs.map(x=>x.id),8)
assert.equal(new Set(labs.map(x=>lessons.find(l=>l.id===x.lesson).book)).size,4)
const s=makeSubject('0'.repeat(40))
assert(s.tasks.every(q=>!('answer'in q||'options'in q||'why'in q)))
assert(Buffer.byteLength(JSON.stringify(s))<524288)
console.log('53 lessons | 227 paragraphs | 257 nodes | 186 references | 605 crosslinks | 378 unique prompts | 8 labs')
if(process.argv[2]){
 const hub=await import(resolve(process.argv[2]))
 hub.validate(s);console.log(hub.inspect(s));assert.deepEqual(hub.release(s),[])
}
