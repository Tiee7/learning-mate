const test=require('node:test')
const assert=require('node:assert/strict')
const {normalizeNumber}=require('../assessment/core')
const {course}=require('../catalog')
const {items,packs,chapters}=require('./banks.cjs')
const blind=require('./chapter-key.json')
const geo=require('../models')
test('85 diagnostics and 425 distinct progressive questions, then held-out papers for 18 chapters',()=>{
  assert.equal(packs.size,85)
  assert.equal(chapters.size,18)
  const prompts=new Set()
  for(const [k,i] of items){
    assert.ok(i.prompt.endsWith('？')&&i.why&&i.cause&&i.correct,k)
    assert.ok(!prompts.has(i.prompt),k)
    prompts.add(i.prompt)
    if(i.options){
      assert.equal(new Set(i.options).size,packs.has(k)?2:3,k)
      assert.ok(i.options.includes(i.correct),k)
    }else assert.equal(normalizeNumber(i.correct),i.correct,k)
  }
  const held=new Set()
  for(const r of course){
    const pack=packs.get(r.id)
    assert.equal(pack.variants.length,5)
    assert.ok(pack.tests.length)
    assert.equal(pack.chapter.title,r.chapter)
    assert.equal(pack.chapter.book,r.book)
    for(const k of pack.tests){
      assert.ok(pack.chapter.questions.includes(k))
      assert.ok(!pack.variants.includes(k))
      held.add(k)
    }
  }
  assert.equal(held.size,98)
  assert.equal(items.size,85+425+98)
  assert.equal([...items.values()].filter(x=>!x.options).length,104)
})
test('Chapter answer key prepared separately from the application, including 36 fill-ins',()=>{
  assert.deepEqual([...chapters.keys()],Object.keys(blind))
  const nums=[]
  for(const [id,c] of chapters){
    assert.ok(c.questions.length>=5&&c.questions.length<=7)
    assert.deepEqual(c.questions.map(k=>items.get(k).correct),blind[id],id)
    nums.push(...c.questions.filter(k=>!items.get(k).options))
  }
  assert.equal(nums.length,36)
})
test('Diagnostics show short answers only, the longer explanation follows selection',()=>{
  let longer=0,equal=0
  for(const r of course){
    const item=items.get(r.id)
    const [a,b]=item.options
    assert.equal(item.why,r.answer)
    assert.ok(!a.includes('。')&&!b.includes('。')&&a.length<=15&&b.length<=15,r.id)
    if(a.length>b.length)longer++
    if(a.length===b.length)equal++
  }
  assert.ok(longer<=15&&equal>=40,{longer,equal})
})
test('Exact decimal handling for keyboards and invalid input',()=>{
  for(const [x,y] of [['２．４０','2.4'],[' +003.000 ','3'],['−０．００','0'],['.50','0.5'],['0','0'],['0.20000000000000001','0.20000000000000001']])assert.equal(normalizeNumber(x),y)
  for(const x of ['',null,undefined,'-','1.','+ 6','15%','0x10','1e2','1,1','Infinity','NaN','<b>2</b>',[],{},'0'.repeat(21)])assert.equal(normalizeNumber(x),null)
})
test('All 68 numeric variants solved from their inputs',()=>{
  const calculations={
    EPG003:[4*20_000/100,100_000/2],EPG004:[12800/6.4],EPG005:[360%360],EPG006:[360-172-174],
    EPG007:[10*1440/360,(1+24-45/15)%24],EPG010:[24-14],EPG013:[350-200,100/2000*100],
    G02:[7-(-6),19-(-5)],G03:[6*(90+30),120*3/900*100,105-40],G04:[21-15*.6],
    G05:[[8,20,40,50,80,115,180,150,120,75,25,15].filter(r=>r<50).length],G07:[6/10*100],
    G08:[5e4/200,6e4/400],G11:[140-100],G12:[900e8/3e6],G13:[50-15],G14:[2+13+2*2],
    G15:[26+8],G16:[1500/100*.6],G20:[40-18-10],G21:[18-7-5],G22:[8-3],G24:[15/(6*5),.3*40],
    G25:[40-5],G27:[12-5],G28:[5*6],G30:[900/15],G31:[2*15],G32:[(115-100)*4],G34:[24e4/2000],
    G36:[220-140,90-30],G37:[1300-250],G38:[12+16],G39:[150-110],G41:[2*25],
    G43:[110+35+25,150-20-100-15],G44:[15+3],G46:[12*80,10/40*100],G48:[3*40,75*1.2],
    G49:[15+20+70+10,(160-95-15)/2],G50:[12000/30,50/500*100],G54:[(710+790+840)/3],G56:[1993-1975],
    G58:[25/100*100],G60:[80+100-120],G62:[40+20,.5*2*100],G63:[12*20,400/16],G66:[90-25-15,40+40-70],
    G68:[(20-8)/20*100],G69:[3-1],G70:[.5*160]
  }
  assert.equal(Object.values(calculations).flat().length,68)
  for(const [id,p] of packs){
    const keys=p.variants.filter(k=>!items.get(k).options)
    assert.deepEqual(keys.map(k=>Number(items.get(k).correct)),calculations[id]||[],id)
  }
})
test('All degree steps obey the hemisphere boundary and solar-time conventions',()=>{
  for(let lon=-180;lon<=180;lon++){
    const dist=(lon+20+360)%360
    assert.equal(geo.hemispheres(lon,0)[1],dist%180===0?'东西分界':dist<180?'东半球':'西半球')
    for(const lat of [-90,90])assert.equal(geo.hemispheres(lon,lat)[1],'极点无唯一经度')
    for(let h=0;h<24;h++){
      const t=geo.clock(h,lon)
      assert.equal(t.day*1440+t.hours*60+t.minutes,h*60+lon*4)
    }
  }
  for(const [key,answer] of Object.entries({'EPG003-v4':'东','EPG005-v5':'0','EPG009-v1':'东西半球分界',
    'EPG009-v3':'西半球内部','EPG009-v4':'东西半球分界','EPG006-v4':'不能唯一判定东西',
    'G04-v5':'无法据此判断','G05-v4':'5','G06-v4':'地中海'}))assert.equal(items.get(key).correct,answer,key)
})
test('Chart-reading papers can be solved from their printed data and keep the missing month unfilled',()=>{
  const {climatePapers,paperEvidence}=require('../reading')
  const t=climatePapers['G02-t1'].rows[0]
  assert.equal(Math.max(...t)-Math.min(...t),Number(blind.c05[1]))
  const r=climatePapers['G03-t1'].rows[0]
  assert.equal(r[11],null)
  assert.equal(840-r.slice(0,11).reduce((a,b)=>a+b,0),Number(blind.c05[2]))
  const [temps,rain]=climatePapers['G06-t1'].rows
  assert.ok(temps[6]>temps[0]&&temps[0]>0&&rain[0]>rain[6]*10)
  assert.match(paperEvidence('G03-t1'),/缺测/)
  assert.doesNotMatch(paperEvidence('G03-t1'),/>120</)
  assert.match(paperEvidence('EPG005-t1'),/20°E.*15°N.*30°E.*15°N/)
  assert.match(paperEvidence('EPG003-t2'),/圆内有锚.*两道同心圆/)
})
