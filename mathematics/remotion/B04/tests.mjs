import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {at,frames,id,size,fee,sticks,merge,substitute,degree,polynomial} from './time.mjs'
import {fps,scenes,marks} from './plan.mjs'
const read=f=>readFileSync(f,'utf8')
const raw=read('../../batches/B04.md')
const hold=[61.984,73.673,57.702,59.073,76.445]
const end=[67.026,78.718,62.763,62.126,79.571]
const duration=[122.12,111.13,106.92,110.71,112.43]
function sample(n){
  const j=n-16
  if(process.env.OUT)return JSON.parse(read(process.env.OUT+'/'+id(n)+'/timing.json'))
  return {n,hold:hold[j],end:end[j],duration:duration[j],rows:[[0,'开场'],[hold[j],''],[end[j],'公布答案']]}
}
for(let n=16;n<=20;n++){
  test(id(n)+' · actual brief, question, answer and next lesson',()=>{
    const parts=scenes[n],data=sample(n)
    assert.equal(data.duration,duration[n-16])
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
        assert.ok(state.wait<=(n>=19?3:5))
        assert.ok(!state.formula.includes(['3(n','3n','14','= 5','= 3'][n-16]))
      }
      last=state
    }
    assert.ok(Math.abs(waiting/fps-(n>=19?3:5))<=.17)
    assert.equal(last.line,'')
    assert.ok(data.rows.find(([s])=>s>=data.end-.008)[1].startsWith('公布答案'))
    assert.ok(chosen.size<size(data))
  })
}
test('16 · whole hour price, boundary and double-charge check',()=>{
  for(const invalid of [0,-2,1.5])assert.equal(fee(invalid),null)
  for(let n=1;n<100;n++){
    assert.equal(fee(n),[8,...Array(n-1).fill(3)].reduce((x,y)=>x+y))
    assert.equal(fee(n),3*n+5)
    assert.equal(8+3*n-fee(n),3)
  }
  assert.equal(fee(4),17)
})
test('17 · preserve side lengths, count unique sticks in both arrangements',()=>{
  for(let n=1;n<=12;n++){
    const r=sticks(n)
    assert.equal(r.need,r.top+r.bottom+r.vertical)
    assert.equal(r.need,3*n+1)
    assert.equal(r.saved,4*n-r.need)
    const bars=p=>new Set(merge(n,p).flatMap(x=>['t'+x,'b'+x,'v'+x,'v'+(x+156)]))
    assert.equal(bars(0).size,4*n)
    assert.equal(bars(1).size,r.need)
    for(let j=0;j<=50;j++){
      const xs=merge(n,j/50)
      assert.ok(Math.abs(xs[0]+xs.at(-1)+156-1600)<1e-6)
      for(let i=1;i<n;i++)assert.ok(xs[i]-xs[i-1]>=156-1e-6)
    }
  }
})
test('18 · distinguish coefficient and base, include zero exception',()=>{
  assert.equal(substitute(-2),14)
  assert.equal(3*(-2)**2-2,10)
  assert.equal(3*-4-(-2),-10)
  assert.equal(3*(-5)**2,75)
  assert.equal((3*-5)**2,225)
  for(let a=-50;a<=50;a++)assert.equal(3*a*a===(3*a)**2,a===0)
})
test('19 · sum of exponents is independent of nonzero coefficient',()=>{
  assert.equal(degree([]),0)
  assert.equal(degree([3,1]),4)
  for(const c of [-5,-7]){
    const value=(x,y)=>c*x**2*y**3
    assert.equal(value(6,9)/value(2,3),3**degree([2,3]))
  }
  assert.equal(degree([2,3]),5)
})
test('20 · maximum only after cancellation',()=>{
  assert.equal(polynomial([[2],[1],[]]),2)
  assert.equal(polynomial([[3],[1,1],[]]),3)
  assert.equal(polynomial([[2]]),2)
  for(let a=-35;a<=35;a++)assert.equal(2*a**3-2*a**3+a**2,a**2)
})
test('illustration provenance, no synthetic audio source references',()=>{
  assert.equal(createHash('sha256').update(readFileSync('public/canal.png')).digest('hex'),'0f5bdccdac5f952be4c6c48a3679179861dfa166f68001b96f25aee3cf84350c')
  assert.ok(read('encode.mjs').includes("'track.wav'"))
  assert.ok(!read('encode.mjs').includes('amix'))
})
test('B05 · examples verified and previews match the course index',()=>{
  const packet=read('../../batches/B05.md'),tree=read('../../INDEX.md')
  for(let i=21;i<=25;i++){
    const title=tree.split('\n').find(row=>row.startsWith('|'+id(i+1)+'|'))?.split('|')[3]
    assert.ok(title&&packet.includes(id(i+1)+'《'+title+'》'))
  }
  for(let x=-20;x<=20;x++){
    for(let y=-20;y<=20;y++)assert.equal(3*x*y-5*y*x||0,-2*x*y||0)
    assert.equal(5*x-(2*x-3),3*x+3)
    assert.equal(2*x+7===19,x===6)
    assert.equal(0*x===0*3,true)
    assert.equal(2*x===2*3,x===3)
    assert.equal((x+1)/3-1===2,x===8)
  }
})
if(process.env.CHECK_RELEASE==='1')test('five released films match the independently checked sources',()=>{
  const base='../../reviews/B04-v1/'
  const sums=read(base+'SHA256SUMS').trim().split('\n')
  const manifest=JSON.parse(read(base+'manifest.json'))
  assert.equal(manifest.length,5)
  for(const [i,entry] of manifest.entries()){
    const n=i+16,data=sample(n)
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

// Render the actual diagram layer, independently of the title and subtitle strings.
import {buildSync} from 'esbuild'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const diagram=buildSync({
  stdin:{contents:"export * from './models.jsx'; export * from './algebra.jsx'",resolveDir:process.cwd()},
  bundle:true,format:'esm',write:false,define:{'process.env.NODE_ENV':'"production"'}
}).outputFiles[0].contents
const ui=await import('data:text/javascript;base64,'+Buffer.from(diagram).toString('base64'))
const keyText={
  16:{time:'第 1 小时',letters:'3 × n',domain:'1.5',general:'剩下',double:'收费',question:'8 元',fixed:'8 元',remaining:'每小时 3 元',bracket:'(n − 1)',total:'追加小时数',one:'应付 8 元',four:'应付 17 元',expand:'3n + (8 − 3)',error:'11 元'},
  17:{row:'共用',two:'省下',shared:'各用 1 根',apart:'互不共边',join:'共用',first:'4 根',add:'+3',top:'上排',bottom:'下排',vertical:'n + 1 根',saving:'省下 3 根',checks:'n = 1',more:'n = 4',question:'从第一个正方形开始数',single:'省下 0 根',sample:'共用 13 根',both:'3n + 1'},
  18:{replace:'3a² − a',wrap:'−5',multiply:'3 × (−5)',replaceBoth:'(−5)',base:'系数和指数',scope:'(3a)²',example:'225',zero:'3 × 0² = 0',minus:'原式',question:'a = −2',actual:'(−2)',square:'3 × 4 − (−2)',plus:'12 + 2',answer:'12 + 2 = 14',ten:'12 − 2 = 10',negative:'3 × (−4) + 2 = −10'},
  19:{start:'−4',sum:'3 + 1 = 4',examples:'−4x³y',split:'系数',hidden:'3 + 1 = 4',constant:'次数为 0',question:'−5x²y³',coef:'−5',letters:'指数 3',count:'2 + 3 = 5',same:'2 + 3 = 5',seven:'−7',error:'两个指数都需要计算'},
  20:{intro:'4x² + 3x − 7',maximum:'最大值为 2',terms:'4x² + 3x − 7',constant:'常数项',sequence:'逐项求次数',degrees:'次数　2',inspect:'2a³ − 2a³ + a²',cancel:'2a³ − 2a³ + a²',reduced:'剩余项的次数为 2',question:'2a³ − 4ab + 6',all:'− 4ab',a:'次数　3',ab:'次数　2',six:'次数　0',result:'最大值为 3'}
}
for(const n of [16,17,18,19,20])test(id(n)+' · inspect visible expressions in every diagram',()=>{
  const component=[ui.Rental,ui.Sticks,ui.Substitute,ui.Monomial,ui.Polynomial][n-16]
  for(const [,k] of scenes[n]){
    if(k==='next'||k==='bike')continue
    for(const p of [0,.25,.5,.75,1]){
      const markup=renderToStaticMarkup(createElement(component,{k,p}))
      const displayed=markup.replace(/<[^>]*>/g,'')
      assert.doesNotMatch(markup,/NaN|undefined|Infinity/)
      if(p===1)assert.ok(keyText[n][k]&&displayed.includes(keyText[n][k]),k+' '+displayed)
      if(k==='question'){
        const answers=[/3n|n − 1/,/3n|省下|n − 1/,/14/,/2 \+ 3|次数为 5/,/最大值|次数为 3/]
        assert.doesNotMatch(displayed,answers[n-16])
      }
      if(n===20&&['inspect','cancel','reduced'].includes(k)){
        assert.ok(displayed.includes('2a³ − 2a³ + a²'))
        assert.ok(!displayed.includes('4ab'))
      }
    }
  }
})
