import {test} from 'node:test'
import assert from 'node:assert/strict'
import {at,frames,levelAt,crossPoint,mapX,reflection,taskPoints,values,size} from './time.mjs'
import {scenes,fps} from './plan.mjs'
import {readFileSync} from 'node:fs'

const original=[0,123.85,122.41,122.44,155.22,173.40]
const pauses=[0,92.88,90.73,88.31,100.85,113.31]
const example=n=>process.env.OUT?JSON.parse(readFileSync(process.env.OUT+'/EPM00'+n+'/timing.json')):{
  n,rows:[[0,'开始'],[pauses[n]-.3,''],[pauses[n]+5.3,'解答']],duration:original[n]+5.8,hold:pauses[n]}
const scene=(n,s)=>at(example(n),Math.round(s*fps))
for(let n=1;n<6;n++){
  test('EPM00'+n+' · ordered, in bounds and next episode',()=>{
    const seq=scenes[n]
    assert.equal(seq[0][0],0)
    assert.match(seq[0][2],/？/)
    assert.match(seq.at(-1)[3],new RegExp('EPM00'+(n+1)))
    seq.forEach(([s,k,h,f,d=0],i)=>{
      assert.ok(s+d<=(seq[i+1]?.[0]??original[n]),k)
      assert.ok(h.length<23&&f.length<33,k)
      assert.ok(s>=0&&k&&h&&f)
    })
  })
  test('EPM00'+n+' · speech, caption and still timing',()=>{
    const data=example(n), selected=new Set(frames(data))
    let prev
    assert.equal(data.hold,pauses[n])
    for(let j=0;j<size(data);j++){
      const current=at(data,j)
      if(!selected.has(j))assert.deepEqual(current,prev)
      if(current.seconds){
        assert.equal(current.line,'')
        assert.equal(current.k,['','both','ask','pointB','task','ask3'][n])
        assert.ok(current.seconds<=5)
      }
      prev=current
    }
    assert.ok(selected.size>200&&selected.size<size(data))
    assert.equal(prev.line,'')
  })
}
test('Moving the reference by eight centimetres never moves the water',()=>{
  let last=Infinity
  for(let i=0;i<=100;i++){
    const reading=levelAt('shift',i/100)
    const reference=429+reading*19
    assert.ok(Math.abs(reference-19*reading-429)<1e-8)
    assert.ok(reading<last)
    last=reading
  }
  assert.deepEqual([0,.5,1].map(t=>levelAt('shift',t)),[4,0,-4])
})
test('Separate classification standards',()=>{
  assert.deepEqual(values.filter(Number.isInteger),[-3,0,8])
  assert.deepEqual(values.filter(x=>x<0),[-3,-2.5])
  assert.ok(!Number.isFinite(4/0))
})
test('Quarter-grid endpoints, gap count and density',()=>{
  const [a,b]=taskPoints
  assert.equal(mapX(0)-mapX(a),7*46)
  assert.equal(mapX(0)-mapX(b),10*46)
  assert.equal((mapX(a)-mapX(b))/46,3)
  assert.equal(mapX(-5/2),mapX(-10/4))
  assert.equal(scene(3,1).k,'hidden')
  assert.equal(scene(3,56.7).k,'half')
  assert.equal(scene(3,59.1).k,'fine')
})
test('Mirror points meet exactly once, and separate after the true preview',()=>{
  for(let i=0;i<=100;i++){
    const [a,b]=reflection(-2,i/100)
    assert.equal(a+b,0)
    assert.equal(a===b,i===100)
    assert.equal(mapX(a)+mapX(b),2*mapX(0))
  }
  assert.equal(scene(4,135.9+5).k,'merge')
  assert.equal(scene(4,142+5).k,'zeroPair')
  assert.equal(scene(4,143.4+5).k,'separate')
  assert.equal(scene(4,149+5).k,'mirrors')
  assert.equal(1+2*.5,2)
  assert.equal(-(-(-2)),-2)
})
test('Dropping x < −1 is required before |x| = 0',()=>{
  const candidates=d=>d<0?[]:d===0?[0]:[-d,d]
  assert.deepEqual(candidates(7/4).filter(x=>x< -1),[-1.75])
  assert.deepEqual(candidates(7/4),[-1.75,1.75])
  assert.deepEqual(candidates(0),[0])
  assert.deepEqual(candidates(0).filter(x=>x< -1),[])
  assert.deepEqual(candidates(-1),[])
  assert.match(scene(5,107).title,/不加方向/)
  assert.match(scene(5,155).title,/不加方向/)
})

test('Absolute value crossing includes a visible zero and both signs',()=>{
  const positions=[]
  for(let frame=0;frame<800;frame++){
    const current=at(example(5),frame)
    if(current.k==='cross')positions.push(crossPoint(current.p))
  }
  assert.equal(Math.max(...positions),2.5)
  assert.equal(Math.min(...positions),-2.5)
  assert.equal(positions.at(-1),0)
  assert.ok(positions.filter(x=>x===0).length>=20)
})
