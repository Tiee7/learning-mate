const {test}=require('node:test')
const assert=require('node:assert/strict')
const labs=require('../labs.js')
const {course}=require('../catalog.js')
const m=require('../models.js')
test('Nine diagnostics, 45 staged variations, each has a single key and a misconception',()=>{
  assert.equal(labs.length,9)
  assert.equal(new Set(labs.flatMap(l=>l.items.map(i=>i.prompt))).size,54)
  for(const l of labs){
    assert.equal(l.items.length,6)
    assert.ok(course.find(r=>r.id===l.link))
    for(const item of l.items){
      assert.equal(new Set(item.options).size,3)
      assert.ok(item.options.includes(item.correct)&&item.cause&&item.why)
    }
  }
})
test('Map bearings respect rotated north, distances in km',()=>{
  assert.deepEqual([0,90,180,270].map(d=>m.scale(25000,d).dir),['东北','西北','西南','东南'])
  assert.deepEqual([10000,25000,50000,100000].map(s=>m.scale(s,90).km),[.5,1.25,2.5,5])
})
test('Hemisphere boundaries, poles and the antimeridian',()=>{
  for(const x of [-20,160])assert.deepEqual(m.hemispheres(x,0),['赤道','东西分界'])
  for(const x of [-19,0,159])assert.deepEqual(m.hemispheres(x,30),['北半球','东半球'])
  for(const x of [-180,-21,161,180])assert.deepEqual(m.hemispheres(x,-30),['南半球','西半球'])
  assert.equal(m.hemispheres(100,90)[1],'极点无唯一经度')
  assert.equal(m.wrap(-170-170),20)
  assert.equal(m.coord(-180),m.coord(180))
})
test('Mean solar time in either direction across midnight',()=>{
  assert.deepEqual(m.clock(22,60),{day:1,hours:2,minutes:0})
  assert.deepEqual(m.clock(0,-5),{day:-1,hours:23,minutes:40})
  assert.deepEqual(m.clock(6,1),{day:0,hours:6,minutes:4})
})
test('Spherical day length geometry, equinox, polar circles, opposite latitudes',()=>{
  assert.equal(m.daylight(66.5,23.5),24)
  assert.equal(m.daylight(-66.5,23.5),0)
  assert.equal(m.daylight(0,-23.5),12)
  for(let lat=0;lat<=89;lat++){
    assert.equal(m.daylight(lat,0),12)
    for(let a=0;a<=360;a++){
      const d=m.declination(a),l=m.daylight(lat,d)
      assert.ok(l>=0&&l<=24&&Math.abs(l+m.daylight(-lat,d)-24)<1e-8)
    }
  }
})
test('Wind direction, mountain axis and moisture remain distinct',()=>{
  assert.equal(m.slope(0,0,true)[0],'沿山脊吹')
  assert.equal(m.slope(1,0,true)[0],'东坡迎风')
  assert.equal(m.slope(3,0,true)[0],'西坡迎风')
  assert.equal(m.slope(2,1,false)[0],'南坡迎风')
  assert.ok(m.slope(1,0,false)[1].includes('有限'))
})
test('All simulated stations carry 12 monthly values, totals and seasonal shares match B01',()=>{
  for(const [i] of m.stations.entries()){
    const a=m.climate(i)
    assert.equal(a.t.length,12)
    assert.equal(a.r.length,12)
    assert.ok(a.r.every(n=>n>=0&&n<=230))
    assert.ok(a.t.every(n=>n>=-10&&n<=30))
  }
  assert.equal(m.climate(0).total,600)
  assert.equal(m.climate(1).total,600)
  assert.equal(m.climate(1).delta,30)
  assert.equal(m.climate(0).share,25)
  assert.equal(m.climate(1).share,70)
  assert.equal(m.climate(4).total,810)
})
test('Weighted population density',()=>{
  assert.deepEqual(m.density(1,100,9,300),[100,300,250])
  assert.deepEqual(m.density(60,3000,30,1000),[200,300,225])
})
