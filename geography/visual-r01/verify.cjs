const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {geoContains,geoDistance,geoOrthographic,geoArea}=require('d3-geo')
const {lessons,reading,density,costs,rain,sum,data,sceneAt,fps,seconds}=require('./model.cjs')
test('A physical globe, plausible land fraction, correct river order, no bridged long jumps',()=>{
  const world={type:'MultiPolygon',coordinates:data.land}
  const ratio=geoArea(world)/(4*Math.PI)
  assert.ok(ratio>.28&&ratio<.31)
  assert.ok(geoContains(world,[110,32]))
  assert.ok(!geoContains(world,[150,0]))
  const downstream=[(a,b)=>b[1]>a[1]+10,(a,b)=>b[0]>a[0]+20,
    (a,b)=>b[0]<a[0]-10&&b[1]<a[1],(a,b)=>b[0]>a[0]+4]
  for(const [i,r] of data.rivers.entries()){
    const start=r[0][0],end=r.at(-1).at(-1)
    assert.ok(downstream[i](start,end))
    for(let n=1;n<r.length;n++)assert.ok(geoDistance(r[n-1].at(-1),r[n][0])<.001)
    for(const lon of [60,80,94,120,130]){
      const proj=geoOrthographic().rotate([-lon,-34])
      for(const pt of r.flat()){
        assert.ok(geoDistance([lon,34],pt)<Math.PI/2)
        assert.ok(geoDistance(pt,proj.invert(proj(pt)))<1e-7)
      }
    }
  }
})
test('Strait marker points are in water at the delivered resolution and the two island labels are on land',()=>{
  const region={type:'MultiPolygon',coordinates:data.coasts}
  for(const pt of data.straits) assert.equal(geoContains(region,pt),false)
  assert.ok(data.straits[0][0]<data.straits[1][0])
  assert.ok(data.straits[2][1]<0)
  for(const xy of [[101,-1],[109,-7],[102,4]])assert.ok(geoContains(region,xy))
})
test('Population-to-area ratios and full cost ledger independently reconstructed',()=>{
  for(const area of [300,600,1200])for(let people=6;people<=48;people+=6){
    const d=density({area,people})
    assert.equal(d*area,people*10000)
    assert.ok(d<=1600)
  }
  for(let tonnes=0;tonnes<=100;tonnes++){
    const port=tonnes*10+(100-tonnes)*110+2000
    const inland=tonnes*110+(100-tonnes)*10
    assert.deepEqual(costs(tonnes),[port,inland])
    assert.equal(port<inland,tonnes>60)
  }
  assert.deepEqual(costs(60),[7000,7000])
})
test('Monthly station pairs independently transcribed in tenths of a millimetre',()=>{
  const pairs=[[6,197],[10,54],[13,36],[8,224],[60,497],[5165,757],
    [7905,1043],[4833,1415],[3528,1425],[863,2915],[88,3811],[28,1898]]
  for(const [i,p] of pairs.entries())assert.deepEqual(rain(i+1),p.map(t=>t/10))
  assert.deepEqual(sum(6,9),[2143.1,464])
  assert.deepEqual(sum(10,12),[97.9,862.4])
})
test('All 3,120 simulated frames follow the phase order and five new question keys',()=>{
  const keys=['塔里木河','甲地','两地都是 7000 元','按船型和港口复核其他通道','东南沿海秋末仍可能多雨']
  for(const [i,l] of lessons.entries()){
    assert.equal(l.options[l.key],keys[i])
    for(let frame=0;frame<seconds*fps;frame++){
      const v=sceneAt(i,frame)
      assert.equal(v.phase,frame<96?'intro':frame<384?'demo':frame<504?'question':'answer')
      assert.ok(reading(i,v.state).every(s=>s&&!s.includes('NaN')))
      assert.ok(v.progress>=0&&v.progress<=1)
    }
  }
  assert.doesNotMatch(readFileSync('film.jsx','utf8'),/<Audio|<Video|\.mp3|\.wav|approved.json|voiceHash/)
})
test('Five distinct original 1536 by 1024 stills, no fitted map substitutes',()=>{
  const hashes=lessons.map(l=>{
    const a=readFileSync('public/art/'+l.art+'.png')
    assert.equal(a.readUInt32BE(16),1536)
    assert.equal(a.readUInt32BE(20),1024)
    return createHash('sha256').update(a).digest('hex')
  })
  assert.equal(new Set(hashes).size,5)
})
