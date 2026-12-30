const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const {cases,questions,project,scale,coord,range,juneToAugust,annual,route,revenue}=require('./model.cjs')
const {course}=require('../catalog.js')
const flat=cases.flatMap(c=>c.sites)
test('R02 follows the original sequence, all targets are unfilmed grade 7 second-semester cases',()=>{
 const films=course.filter(x=>x.movie)
 assert.equal(films.length,15)
 assert.deepEqual(cases.map(c=>c.g),['G27','G21','G22','G16','G30'])
 cases.forEach((c,i)=>{
  assert.equal(c.id,'q7'+(i+6).toString().padStart(2,'0'))
  const row=course.find(r=>r.id===c.g)
  assert.ok(row&&!row.movie&&row.book==='七年级下册')
  assert.ok(row.section.endsWith(i===3?'非洲':c.name))
 })
})
test('all 10 stations have both 12-month series and correct hemisphere',()=>{
 assert.deepEqual(flat.map(s=>s.code),['24507','30710','40417','03962','07650','63740','65578','94926','94767','94866'])
 assert.deepEqual(flat.map(s=>s.h),[188,467,22,14,21,1624,7,576,6,132])
 assert.deepEqual(flat.map(s=>annual(s)),[371.3,471.8,132.7,1016,529.3,812.6,1750.1,584.8,973,499.3])
 for(const s of flat){
  assert.equal(s.t.length,12)
  assert.equal(s.p.length,12)
  assert.ok(s.t.every(v=>Number.isFinite(v)&&v>=-50&&v<=50))
  assert.ok(s.p.every(v=>Number.isFinite(v)&&v>=0))
 }
 assert.equal(coord(flat[3].lon,true),'8.92°W')
 assert.equal(coord(flat[5].lat),'1.33°S')
 assert.equal(coord(0),'0.00°')
})
test('station and shoreline share one projection, temperature and rain fit their own axes',()=>{
 for(const c of cases){
  const {x,y,x1,y1,point}=project(c.bounds)
  assert.ok(x>=23.99&&x1<=456.01&&y>=17.99&&y1<=262.01)
  for(const s of c.sites){
   const [px,py]=point(s.lon,s.lat)
   assert.ok(px>x&&px<x1&&py>y&&py<y1)
   assert.ok(point(s.lon+1,s.lat)[0]>px&&point(s.lon,s.lat+1)[1]<py)
  }
  for(const polygon of c.rings)for(const ring of polygon){
   assert.deepEqual(ring[0],ring.at(-1))
   for(const [lon,lat] of ring){
    const [px,py]=point(lon,lat)
    assert.ok(px>=x-.001&&px<=x1+.001&&py>=y-.001&&py<=y1+.001)
   }
  }
  for(const key of ['t','p']){
   const axis=scale(c,key)
   if(key==='p')assert.equal(axis.min,0)
   assert.ok(axis.ticks.includes(0))
   for(const s of c.sites)for(const value of s[key]){
    assert.ok(axis.y(value)>=28&&axis.y(value)<=224)
    assert.ok(axis.y(value)>axis.y(value+.1))
   }
  }
 }
})
test('independent checks of season comparisons and the station examples',()=>{
 const [north,south,gulf,atl,med,ken,abi,can,syd,mel]=flat
 assert.deepEqual([north.t[0],south.t[0],range(north),range(south)],[-34,-17.6,51.3,36.6])
 assert.equal((south.t[6]-north.t[6]).toFixed(1),'1.7')
 assert.equal(gulf.p[6],0)
 assert.equal(gulf.t[6],37.1)
 assert.equal(juneToAugust(gulf),.1)
 assert.deepEqual([juneToAugust(atl),juneToAugust(med)],[230.1,62.5])
 assert.equal((atl.p[6]-med.p[6]).toFixed(1),'65.3')
 for(const s of [atl,med])assert.ok(s.p[11]+s.p[0]+s.p[1]<=400)
 assert.equal((abi.t[6]-ken.t[6]).toFixed(1),'7.7')
 assert.equal(ken.h-abi.h,1617)
 assert.ok(Math.abs(ken.lat)<Math.abs(abi.lat))
 assert.ok([can,syd,mel].every(s=>s.lat<0&&s.t[0]>s.t[6]))
})
test('scenario restrictions and price exposure model, including boundary cases',()=>{
 assert.deepEqual(route.map(s=>s.answer),['信息不足','可以比较两条路','绕行好望角'])
 assert.equal(revenue(20,25),95);assert.equal(revenue(80,25),80)
 for(let a=0;a<=100;a+=10)for(let f=0;f<=100;f+=5)
  assert.equal(revenue(a,f),100-a+a*(100-f)/100)
 for(const x of [-1,101,Infinity,NaN,undefined])assert.throws(()=>revenue(x,10),RangeError)
})
test('10 new questions, distinct alternatives, independently keyed',()=>{
 assert.equal(new Set(questions.flat().map(q=>q[0])).size,10)
 assert.deepEqual(questions.flat().map(q=>q[2]),[0,2,1,0,2,1,0,2,1,0])
 for(const [question,options,k,why] of questions.flat()){
  assert.ok(question&&why&&options[k]);assert.equal(new Set(options).size,3)
 }
})
test('verified model illustration and visual-only preview',()=>{
 const png=fs.readFileSync('public/platypus.png')
 assert.equal(createHash('sha256').update(png).digest('hex'),'9134d67b6f535cb39eb7c33989d3c766421ff95c3e388ed5e9b7e9c9af2f801e')
 assert.equal(png.readUInt32BE(16),1536);assert.equal(png.readUInt32BE(20),1024)
 for(const f of ['app.jsx','Panels.jsx','film.jsx','stills.cjs','public/index.html'])
  assert.doesNotMatch(fs.readFileSync(f,'utf8'),/\b(Audio|Video|renderMedia|OffthreadVideo)\b|<audio|<video|\.mp[34]\b/i)
})
