import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseCourse,batch,numberInput,correctNumber} from '../course.mjs'
import {config,draw,axisX,position,lens,fnValue} from '../labs.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const {chapters,lessons}=parseCourse(read('lessons.txt'),read('practice.txt'))
const exits=read('exit.txt').trim().split('\n').map(row=>row.split('|'))
test('6 volumes, 34 chapters, 200 diagnoses, 170 variants and 34 exits are distinct',()=>{
  assert.deepEqual(Array.from({length:6},(_,k)=>chapters.filter(c=>c.book===k).flatMap(c=>c.items).length),[35,35,35,35,35,25])
  assert.equal(new Set(lessons.map(i=>i.title)).size,200)
  const all=[...lessons,...chapters.flatMap(c=>c.levels)].map(i=>i.question).concat(exits.map(r=>r[0]))
  assert.equal(exits.length,34)
  assert.equal(new Set(all).size,404)
  assert.ok(lessons.every(i=>i.title.endsWith('？') && i.prior && i.trap && i.explain))
})
test('40 briefs contain five consecutive episodes and real next titles',()=>{
  const index=read('INDEX.md')
  for(let n=1;n<=200;n+=5){
    const file=read('batches/'+batch(n)+'.md')
    const ids=[...file.matchAll(/^## (EPM\d{3}) /gm)].map(match=>match[1])
    assert.deepEqual(ids,lessons.slice(n-1,n+4).map(i=>i.id))
    for(const item of lessons.slice(n-1,n+4)){
      assert.ok(index.includes('|'+item.id+'|'))
      if(n>5){
        assert.ok(file.includes(item.question))
        assert.ok(file.includes(lessons[item.n]?.title??'全程收束'))
      }
    }
  }
})
test('numeric input rejects missing, invalid, nonfinite or injected text and accepts equivalent fractions',()=>{
  for(const v of ['',' ','-','+','1/0','0/0','1/','/1','Infinity','3/4/5','1e3','1+1','2 cm','0x10','<script>'])assert.ok(Number.isNaN(numberInput(v)),v)
  assert.equal(numberInput('－３／４'),-.75)
  assert.equal(numberInput('0'),0)
  assert.ok(correctNumber(' −3 / 4 ','-.75'))
  assert.ok(!correctNumber('0.7','0.75'))
})
test('independent calculations check all five level keys in each chapter',()=>{
  const expected=[
    [4,8,-7*.5,-6,-3],[-9+13,-5+12,(-9)/(-3),(-2)**3+4*(-3),16-(3+5)/(-2)],
    [5*4,7-3*(-2),2*(-3)**2-3,4+8*3,4+11*5],[-7,2+4,6-9,-2*3-4,3*(4+3)-2*(2+6)],
    [15-9,12/4,7+6,5+2,6/2],[180,90-32,120+18,3+(13-3)/2,180*4/5],
    [4,180-37,63,180/5,(180-46)/2],[Math.sqrt(121),Math.cbrt(-216),Math.floor(Math.sqrt(58)),-Math.sqrt(.81),8-5],
    [-6,6,3-7,5+3,4*6/2],[11-7,24/4,21/3,(19-4)/5,(38-26)/2],
    [3,-3,5,6,Math.ceil(29/6)],[10*100/40,360*.15,4,1200*14/80,45*360/108*.4],
    [180,180-60-75,132-57,13,10-4+1],[5,44,24-15,180-53-67,(13-1)/2],
    [3,8,180-76,(180-100)/2,2*7+3],[2+6,3*4,-3*2,-7*2,98*102],
    [3,Math.min(5,3),Math.sqrt(81),-2*7,(52**2-48**2)/4],[8,-4,2/4,3/6,180/(90-60)],
    [5,8,Math.sqrt(12*3),Math.sqrt(50/2)-Math.sqrt(8/2),7-3],[Math.hypot(3,4),Math.sqrt(17**2-8**2),Math.hypot(9,12),12-5,12*Math.sqrt(100-36)/2],
    [4*180,64,20/2,Math.hypot(5,12),12*6/2],[3*2+2,(-3)**2,-4,8/2,35/2.5],
    [4,8,(11-3)/(5-1),8/2,Math.ceil(20/3)],[15/3,(2+4)/2,(4+4)/2,(4+6)/2,(84-.4*75)/.6],
    [Math.sqrt(16),-3-2,(7+Math.sqrt(49-48))/2,36/4,(Math.sqrt(225)-3)/2],
    [2*(-2)**2,3,13-16,6,4*6],[12/3,-2*5,-9/3,18/2,2*Math.sqrt(16)],
    [180,-3,4,6*2-2,6],[18/2,90,2*Math.sqrt(100-36),12*120/360,36/144*360],
    [1,90,Math.sqrt(100-64),360/12,6/(12/2)],[9/3,16*3/2,4**2,3*8/2,(4+2)*3-2],
    [.5,1,4/5,28/4,Math.sqrt(100-36)],[4,8*3,8*5,2*3*2,4],[1,3/6,1/4,6/20,1-1/8]
  ]
  for(const c of chapters)for(const [j,item] of c.levels.entries()){
    assert.ok(correctNumber(expected[c.id-1][j],item.answer),item.question)
  }
})
test('exit answers checked independently',()=>{
  const values=[-9/4,-8-4-6,9+7*4,3*(-2-6)-2*(-4-3),20/2.5,(180-34)/2,180*5/6,12-7,Math.abs(2-7),4+3,Math.floor(94/13),36*90/72,180-180*4/9,8+6+9,(180-30)/3,-2*2*5,(73**2-27**2)/100,8,(Math.sqrt(27)+Math.sqrt(3))/Math.sqrt(3),7*24/2,10*24/2,15/3,4+2*3,40-24,6-(-1),-8+16+1,-18/(-2),-3-2,4/16*360,Math.sqrt(289-225),27*Math.sqrt(4/9),15*3/5,6*4,6/12]
  for(const [i,row] of exits.entries())assert.ok(correctNumber(values[i],row[1]),row[0])
})
test('all slider stops draw finite mathematical views',()=>{
  for(const current of lessons){
    const settings=config(current.chapter,current.n).slice(1)
    const nums=settings.map(s=>s.start)
    for(const [i,s] of settings.entries())for(let step=0;step<=Math.round((s.max-s.min)/s.step);step++){
      const vals=[...nums]; vals[i]=s.min+step*s.step
      const [svg,readout,description]=draw(current.chapter,vals,current.n)
      assert.ok(svg && readout && description)
      assert.doesNotMatch(svg+readout+description,/NaN|Infinity|undefined/)
    }
  }
})
test('quarter tick scale, mirrors, moving height and tangent transitions',()=>{
  for(let i=-20;i<=20;i++){
    assert.equal(axisX(i/4)+axisX(-i/4),440)
    assert.equal(axisX((i+1)/4)-axisX(i/4),10)
  }
  for(let i=0;i<=100;i++){
    const p=position(i/10)
    assert.equal((375-65)*(211-p.y)/2/31**2,p.area)
    assert.ok(p.x>=65 && p.x<=375)
  }
  assert.deepEqual([0,7,8,9].map(d=>lens(d,8).count),[2,2,1,0])
  assert.equal(lens(3,5).half,4)
})
test('vertex, symmetry, rational branches and forbidden values',()=>{
  assert.equal(fnValue(26,-3,-2,-3),-2)
  assert.equal(fnValue(26,2,-2,-3),fnValue(26,-8,-2,-3))
  assert.equal(fnValue(23,2,3,-2),4)
  assert.equal(fnValue(27,0,4),null)
  assert.equal((draw(27,[4,0])[0].match(/polyline/g)||[]).length,2)
  assert.ok(draw(18,[1])[1].includes('无意义'))
  for(let n=2;n<=12;n++){
    const cnt=[1,2,3,4,5,6].filter(x=>n-x>=1 && n-x<=6).length
    assert.ok(draw(34,[n])[1].endsWith(cnt+'/36'))
  }
})
import {walk,walkDiagram} from '../labs.mjs'
test('point rounds both corners continuously, graph uses elapsed time',()=>{
  for(const t of [0,5,15,20]){
    const p=walk(t)
    assert.equal(p.area,t===0 || t===20?0:25)
    assert.equal(p.x,t<=5?0:10)
  }
  for(let step=1;step<=200;step++){
    const t=step/10, prev=walk((step-1)/10),cur=walk(t)
    assert.ok(Math.abs(Math.hypot(cur.x-prev.x,cur.h-prev.h)-.1)<1e-10)
    assert.ok(Math.abs(cur.area-Math.min(5*t,25,100-5*t))<1e-10)
    assert.doesNotMatch(walkDiagram(t)[0],/NaN|Infinity|undefined/)
  }
  assert.throws(()=>walk(-1),RangeError)
  assert.throws(()=>walk(21),RangeError)
})
