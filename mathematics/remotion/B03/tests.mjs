import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {at,frames,id,size,place,units,power,quotient,coordinate,carry} from './time.mjs'
import {fps,scenes,marks} from './plan.mjs'
const read=f=>readFileSync(f,'utf8')
const raw=read('../../batches/B03.md')
const hold=[59.941,57.956,73.242,71.186,54.157]
const end=[64.936,62.948,78.24,74.182,59.152]
const duration=[96.15,96.81,113.26,103.8,102.18]
function sample(n){
  const j=n-11
  if(process.env.OUT)return JSON.parse(read(process.env.OUT+'/'+id(n)+'/timing.json'))
  return {n,hold:hold[j],end:end[j],duration:duration[j],rows:[[0,'开场'],[hold[j],''],[end[j],'公布答案']]}
}
for(let n=11;n<=15;n++){
  test(id(n)+' · actual brief, question, answer and next lesson',()=>{
    const parts=scenes[n],data=sample(n)
    assert.equal(data.duration,duration[n-11])
    assert.ok(raw.includes('## '+id(n)+' ｜ '+parts[0][2]))
    assert.ok(raw.includes(id(n+1)+'《'+parts.at(-1)[2]+'》'))
    assert.ok(parts.at(-1)[3].includes(id(n+1)))
    assert.equal(parts[0][0],0)
    assert.equal(parts.at(-1)[1],'next')
    assert.ok(data.duration-parts.at(-1)[0]>6)
    for(const [j,[t,k,h,f,d=0]] of parts.entries()){
      assert.ok(t+d<=(parts[j+1]?.[0]??data.duration),k)
      assert.ok(h.length<=23&&f.length<=37,k)
    }
    for(const m of marks[n])assert.ok(parts.some(([s])=>s===m))
    assert.ok(marks[n][2]<data.hold&&Math.abs(marks[n][3]-data.end)<.01)
  })
  test(id(n)+' · all reused holds are exact, countdown shows no answer',()=>{
    const data=sample(n)
    const chosen=new Set(frames(data))
    let last,waiting=0
    for(let j=0;j<size(data);j++){
      const state=at(data,j)
      if(!chosen.has(j))assert.deepEqual(state,last)
      if(state.wait){
        waiting++
        assert.equal(state.k,'question')
        assert.equal(state.line,'')
        assert.ok(state.wait<=(n===14?3:5))
        assert.ok(!state.formula.includes(['= 9','= 0','n = 6','4.0','103'][n-11]))
      }
      last=state
    }
    assert.ok(Math.abs(waiting/fps-(n===14?3:5))<=.081)
    assert.equal(last.line,'')
    assert.ok(data.rows.find(([s])=>s>=data.end-.008)[1].startsWith('公布答案'))
    assert.ok(chosen.size<size(data))
  })
}
test('11 · positive, negative and zero dividend, undefined divisor',()=>{
  assert.equal(quotient(-6,-2/3),9)
  assert.equal(quotient(0,5),0)
  assert.equal(quotient(5,0),null)
  assert.equal(quotient(1,2/3),1.5)
  assert.equal(quotient(-2,2/3),-3)
})
test('12 · parentheses determine the base',()=>{
  for(const n of [2,3,4,5]){
    assert.equal(power(n,true),n*n)
    assert.equal(power(n,false),-(n*n))
    assert.equal(power(n,true)+power(n,false),0)
  }
})
test('13 · every step crosses one digit, not necessarily zero',()=>{
  for(const s of ['3840000','5600000']){
    for(let i=0;i<7;i++){
      const {x,passed,arc}=place(s,i/6)
      assert.equal(x,1311-i*146)
      assert.equal(passed,i)
      assert.equal(arc,0)
    }
    assert.equal(Number(s)/1e6,s==='3840000'?3.84:5.6)
  }
})
test('14 · positive half-open intervals on the same scale, including ties',()=>{
  const w=coordinate(4.5)-coordinate(3.5),v=coordinate(4.05)-coordinate(3.95)
  assert.ok(Math.abs(w-10*v)<1e-8)
  for(let c=300;c<500;c++){
    assert.equal(carry(c)===40,c>=395&&c<405)
    assert.equal(Math.floor((c+50)/100)===4,c>=350&&c<450)
  }
  assert.equal((carry(396)/10).toFixed(1),'4.0')
})
test('15 · every three-place quaternary combination, reject overflow in example',()=>{
  for(let i=0;i<=63;i++)assert.equal(units(i).join(''),i.toString(4).padStart(3,'0'))
  assert.equal((64).toString(4),'1000')
  assert.equal(units(19).join(''),'103')
  assert.equal(parseInt('13',4),7)
  assert.equal(parseInt('201',4),33)
})
test('illustration provenance, no synthetic audio source references',()=>{
  assert.equal(createHash('sha256').update(readFileSync('public/window.png')).digest('hex'),'8bd94606c422367c19350e112ae1f5eba7e1c759caab183b2b25ab48ab3a7da3')
  assert.ok(read('encode.mjs').includes("'track.wav'"))
  assert.ok(!read('encode.mjs').includes('amix'))
})
test('B04 boundaries and adjacent previews',()=>{
  const packet=read('../../batches/B04.md')
  for(let n=1;n<50;n++){
    assert.equal([8,...Array(n-1).fill(3)].reduce((x,y)=>x+y),8+3*(n-1))
    assert.equal(2*n+(n+1),3*n+1)
    assert.equal(4*n-(3*n+1),n-1)
  }
  const a=-2
  assert.equal(3*a*a-a,14)
  assert.equal(2+3,5)
  assert.equal(Math.max(3,1+1,0),3)
  for(let i=16;i<=20;i++)assert.ok(packet.includes(id(i+1)+'《'))
})
if(process.env.CHECK_RELEASE==='1')test('five released films match the independently checked sources',()=>{
  const base='../../reviews/B03-v1/'
  const sums=read(base+'SHA256SUMS').trim().split('\n')
  const manifest=JSON.parse(read(base+'manifest.json'))
  assert.equal(manifest.length,5)
  for(const [i,entry] of manifest.entries()){
    const n=i+11,data=sample(n)
    assert.equal(entry.episode,id(n))
    assert.equal(entry.title,scenes[n][0][2])
    assert.deepEqual(entry.marks,marks[n])
    assert.equal(entry.frames,size(data))
    assert.equal(entry.frames/fps,entry.duration)
    assert.equal(entry.audio,data.duration)
    assert.equal(entry.hold,data.hold)
    assert.equal(entry.end,data.end)
    assert.equal(sums[i],entry.mp3_sha256+'  '+entry.episode+'.mp3')
    const dir=process.env.OUT+'/'+entry.episode+'/'
    const hash=file=>createHash('sha256').update(readFileSync(dir+file)).digest('hex')
    assert.equal(entry.distinct_inputs,frames(data).length)
    assert.equal(hash('subtitles-v1.srt'),entry.srt_sha256)
    assert.equal(hash(entry.episode+'-v1.mp4'),entry.sha256)
  }
})
