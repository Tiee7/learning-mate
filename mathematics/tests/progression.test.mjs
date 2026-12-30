import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reference,diagnostic} from './solutions.mjs'
import {readFeedback,readDrills,isRight,explainMiss,blindSet} from '../progression.mjs'
import {parseCourse,correctNumber} from '../course.mjs'
const load=name=>readFileSync(new URL('../'+name+'.txt',import.meta.url),'utf8')
const {lessons,chapters}=parseCourse(load('lessons'),load('practice'))
readDrills(load('drills'),lessons)
const exits=load('exit').trim().split('\n').map((row,i)=>{
  const [question,answer,explain]=row.split('|')
  return chapters[i].exit={question,answer,explain}
})
test('200 original prompts match separate expected outcomes',()=>{
  assert.equal(diagnostic.length,200)
  const differences=lessons.flatMap((q,i)=>q.answer===diagnostic[i]?[]:[q.id+' '+q.answer+' vs '+diagnostic[i]])
  assert.deepEqual(differences,[])
})
test('1000 exercise responses agree with separately calculated solutions',()=>{
  const differences=[]
  for(const [i,l] of lessons.entries())for(const [j,q] of l.drills.entries()){
    const expected=reference[i][j]
    const parts=q.answer.split('/').map(Number)
    const valid=q.binary?expected===q.answer:Math.abs(parts[0]/(parts[1]??1)-expected)<1e-10
    if(!valid) differences.push([i+1,j+1,q.question,q.answer,expected])
    assert.equal(isRight(q,q.binary?(q.answer==='是'?'否':'是'):'897219'),false)
    assert.ok(isRight(q,q.answer))
  }
  assert.deepEqual(differences,[])
  assert.equal(new Set([...lessons,...lessons.flatMap(i=>i.drills),...chapters.flatMap(c=>c.levels),...exits].map(i=>i.question)).size,1404)
})
test('rational grading: exact strings, invalid input and full-width signs',()=>{
  assert.equal(correctNumber('.00000000001','0'),false)
  assert.equal(correctNumber('0.33333333333333','1/3'),false)
  assert.equal(correctNumber('9007199254740993','9007199254740992'),false)
  for(const input of ['−.50','１／－２','2.5/−5','-.1/0.2','-1.0/2.0'])assert.ok(correctNumber(input,'-1/2'))
  for(const input of ['', '1/0','—','()','0x1','1e3','1/2/2'])assert.equal(correctNumber(input,'0'),false)
})
test('blind sampling without replacement until the available pool is exhausted',()=>{
  for(let b=0;b<6;b++){
    const counts={}
    for(let i=0;i<4;i++){
      const set=blindSet(chapters,b,counts,()=>.73)
      assert.equal(new Set(set.map(q=>q.key)).size,5)
      for(const q of set){
        assert.equal(chapters[Number(q.key.split('-')[0])-1].book,b)
        assert.ok(!counts[q.key])
        counts[q.key]=1
      }
    }
  }
})
test('response-specific checks and edge cases',()=>{
  const miss=(n,l,value)=>explainMiss(lessons[n-1].drills[l-1],value,lessons[n-1])
  assert.match(miss(1,1,'12'),/符号/)
  assert.match(miss(11,2,'-7'),/分母/)
  assert.match(miss(165,2,'7'),/倍数/)
  assert.match(miss(68,3,'4'),/端点/)
  assert.match(miss(98,5,'3'),/原分母/)
})
test('geometry data admit real constructions and scale factors point in the requested direction',()=>{
  const item=(lesson,level)=>lessons[lesson-1].drills[level-1]
  const e85=item(85,5),e173=item(173,4),e179=item(179,5)
  const [base,perimeter]=e85.question.match(/\d+/g).map(Number)
  const leg=(perimeter-base)/2
  assert.ok(leg>base && base>0 && 2*leg>base)
  assert.match(e85.question,/∠A＝∠B＞∠C/)
  assert.ok(isRight(e85,String(leg)))
  // The 5–12–13 right triangle witnesses all of the givens in this exercise.
  const [p,r]=e173.question.match(/\d+/g).map(Number)
  assert.equal(p,5+12+Math.hypot(5,12))
  assert.equal(r,5*12/p)
  assert.ok(isRight(e173,String(5*12/2)))
  assert.match(e179.explain,/35\/21＝5\/3/)
  assert.ok(isRight(e179,String((21-5-7)*35/21)))
})
test('all 1000 exercises can appear in a blind paper, with per-lesson and per-volume scopes',()=>{
  for(const l of lessons){
    const paper=blindSet(chapters,chapters[l.chapter-1].book,{},()=>.37,'single',l.n)
    assert.deepEqual(paper.map(q=>q.key).sort(),l.drills.map(q=>q.id))
  }
  const seen={}
  for(let b=0;b<6;b++){
    const items=chapters.filter(c=>c.book===b).flatMap(c=>c.items)
    for(const _ of items){
      for(const q of blindSet(chapters,b,seen,()=>.51,'volume')){
        assert.ok(!seen[q.key]);seen[q.key]=1
        assert.ok(items.some(l=>q.key.startsWith(l.id+'-')))
      }
    }
  }
  assert.equal(Object.keys(seen).length,1000)
})
test('400 distractors each have tailored feedback, never keyed to option order',()=>{
  const rows=load('feedback')
  readFeedback(rows,lessons)
  assert.equal(new Set(lessons.flatMap(l=>l.byChoice)).size,400)
  assert.throws(()=>readFeedback(rows.replace('1|6|','1|7|'),lessons),/EPM001/)
  assert.throws(()=>readFeedback(rows.split('\n').slice(1).join('\n'),lessons),/不完整/)
})
