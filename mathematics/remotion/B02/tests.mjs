import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {at,frames,id,size,xpos,tempY,route,order,sign,lift} from './time.mjs'
import {fps,scenes,marks} from './plan.mjs'
const raw=readFileSync('../../batches/B02.md','utf8')
const hold=[62.482,70.040,66.098,70.363,66.993]
const end=[65.477,75.044,71.093,75.361,71.980]
const duration=[96.03,112.85,104.98,111.01,106.44]
function sample(n){
  const j=n-6
  if(process.env.OUT)return JSON.parse(readFileSync(process.env.OUT+'/'+id(n)+'/timing.json','utf8'))
  return {n,hold:hold[j],end:end[j],duration:duration[j],rows:[[0,'开始'],[hold[j],''],[end[j],'公布答案']]}
}
for(let n=6;n<=10;n++){
  test(id(n)+' · sequence, chapter brief, pacing, immediate preview',()=>{
    const parts=scenes[n],data=sample(n)
    assert.equal(data.duration,duration[n-6])
    assert.ok(raw.includes('## '+id(n)+' ｜ '+parts[0][2]))
    assert.ok(raw.includes(id(n+1)+'《'+parts.at(-1)[2]+'》'))
    assert.ok(parts.at(-1)[3].includes(id(n+1)))
    assert.equal(parts[0][0],0)
    assert.equal(parts.at(-1)[1],'next')
    assert.ok(data.duration-parts.at(-1)[0]>6)
    for(const [j,[t,k,h,f,d=0]] of parts.entries()){
      assert.ok(t+d<=(parts[j+1]?.[0]??data.duration),k)
      assert.ok(h.length<=23&&f.length<=32,k)
    }
    for(const m of marks[n])assert.ok(parts.some(([s])=>s===m))
  })
  test(id(n)+' · only static holds reused, no answer in countdown',()=>{
    const data=sample(n)
    const chosen=new Set(frames(data))
    let last
    let waiting=0
    for(let j=0;j<size(data);j++){
      const state=at(data,j)
      if(!chosen.has(j))assert.deepEqual(state,last)
      if(state.wait){
        waiting++
        assert.equal(state.k,'question')
        assert.equal(state.line,'')
        assert.ok(state.wait<=(n===6?3:5))
        assert.ok(!state.formula.includes(['−1 >','−3','10','9 ℃','−24'][n-6]))
      }
      last=state
    }
    assert.ok(Math.abs(waiting/fps-(n===6?3:5))<=.041)
    assert.equal(last.line,'')
    assert.equal(data.rows.find(([s])=>s>=data.end-.008)[1].startsWith('公布答案'),true)
    assert.ok(chosen.size<size(data))
  })
}
test('EPM006 · position and absolute value order diverge',()=>{
  const x=v=>xpos(v,1000,280)
  assert.equal((x(0)-x(-7/4))/70,7)
  assert.equal(x(-1)-x(-7/4),210)
  assert.ok(Math.abs(-7/4)>Math.abs(-1))
})
test('EPM007 · direction, zero boundary and unequal opposite signs',()=>{
  for(const [a,b] of [[-4,3],[-3,-2],[-5,2],[-5,3],[-4,4],[-8,5],[-8,8],[-8,9]]){
    assert.equal(route(a,b,0),0)
    assert.equal(route(a,b,.5),a)
    assert.equal(route(a,b,1),a+b)
    assert.equal(Math.sign(a+b),Math.abs(a)===Math.abs(b)&&a*b<0?0:Math.sign(Math.abs(a)>Math.abs(b)?a:b))
  }
  assert.equal(route(-8,5,1),-3)
  assert.ok(marks[7][2]<sample(7).hold&&sample(7).hold>70)
})
test('EPM008 · signs travel with their cards',()=>{
  const before=[-17,8,17,2],after=order(before,1,2)
  assert.deepEqual(after,[-17,17,8,2])
  assert.deepEqual(order([-17,8],0,1),[8,-17])
  assert.equal(after.reduce((a,b)=>a+b),10)
  assert.equal(before.reduce((a,b)=>a+b),10)
  for(const width of [322,426])for(let j=0;j<=1000;j++){
    const p=j/1000
    assert.ok(width*Math.abs(1-2*p)>235||2*lift(p)>116)
    assert.ok(425-lift(p)-58>=220&&425+lift(p)+58<=640)
  }
})
test('EPM009 · equal temperature intervals and provenance',()=>{
  assert.equal(tempY(-6)-tempY(0),192)
  assert.equal(tempY(0)-tempY(3),96)
  for(const [a,b] of [[-6,3],[-4,5]])assert.equal(tempY(a)-tempY(b),9*32)
  assert.equal(createHash('sha256').update(readFileSync('public/winter.png')).digest('hex'),'af573fb32585912f65e33cc0faee99511c7a7e3784920580d0944ac65fea06d3')
})
test('EPM010 · test zero before negative parity',()=>{
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)for(let c=-4;c<=4;c++){
    assert.equal(sign([a,b,c]),Math.sign(a*b*c)||0)
  }
  assert.equal(sign([-2,-3,-4])*2*3*4,-24)
  assert.equal(sign([-2,-3,-4,0]),0)
})
test('all five indexed films correspond to reviewed audio, scenes and practice cues',()=>{
  const base='../../reviews/B02-v1/'
  const sums=readFileSync(base+'SHA256SUMS','utf8').trim().split('\n')
  const manifest=JSON.parse(readFileSync(base+'manifest.json','utf8'))
  assert.equal(manifest.length,5)
  for(const [i,entry] of manifest.entries()){
    const n=i+6,data=sample(n)
    assert.equal(entry.episode,id(n))
    assert.equal(entry.title,scenes[n][0][2])
    assert.deepEqual(entry.marks,marks[n])
    assert.equal(entry.frames,size(data))
    assert.equal(entry.frames/fps,entry.duration)
    assert.equal(entry.audio,data.duration)
    assert.equal(entry.hold,data.hold)
    assert.equal(entry.end,data.end)
    assert.equal(sums[i],entry.mp3_sha256+'  '+entry.episode+'.mp3')
    if(process.env.OUT){
      const dir=process.env.OUT+'/'+entry.episode+'/'
      const hash=file=>createHash('sha256').update(readFileSync(dir+file)).digest('hex')
      assert.equal(entry.distinct_inputs,frames(data).length)
      assert.equal(hash('subtitles-v1.srt'),entry.srt_sha256)
      if(process.env.CHECK_RELEASE==='1')assert.equal(hash(entry.episode+'-v1.mp4'),entry.sha256)
    }
  }
})
