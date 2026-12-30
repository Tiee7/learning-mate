import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import {atFrame,lessons,read,hold,fps} from './models.mjs';
const [iron,gas,back,heat,atom]=lessons;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test('five original audio-slot identifiers, silent stills and distinct assets',async()=>{
  assert.deepEqual(lessons.map(l=>l.code),['A06','A07','A08','A09','A10']);
  const files={'observations.png':'764233dc0b36cebd84d8ea7dabf1991ac19b7c00cdd8079014d179e6741f29d2',
    'helium.png':'31d2284cdd50eb33cd9b8e9c1a405627ff0bc6b71037bcc2ac914ca91a097697'};
  assert.deepEqual((await readdir('r02/assets')).sort(),Object.keys(files).sort());
  for(const name of Object.keys(files)){
    const bytes=await readFile('r02/assets/'+name);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),files[name]);
    assert.equal(bytes.readUInt32BE(16),bytes.readUInt32BE(20));
  }
  for(const name of (await readdir('r02')).filter(f=>/\.jsx$/.test(f))){
    assert.doesNotMatch(await readFile('r02/'+name,'utf8'),/<(svg|audio|video|OffthreadVideo)\b|new Audio\b|\.(mp3|wav|mp4|webm)\b/i);
  }
});
test('all 3875 frames respect controls, reach every stop and reject invalid inputs',()=>{
  let count=0;
  for(const l of lessons){
    for(let frame=0;frame<l.duration;frame++){
      const s=atFrame(l,frame);
      if(s.step)assert.ok(read(l,s.params).note);
      if(frame%hold===3*fps)assert.deepEqual(s.params,s.step?l.steps[s.step-1]:null);
      count++;
    }
    for(const invalid of [-1,1.2,l.duration,NaN])assert.throws(()=>atFrame(l,invalid),RangeError);
    const c=l.control;
    for(const value of [NaN,-1,c.min===undefined?c.choices.length:c.max+1,.1]){
      assert.throws(()=>read(l,{value}),RangeError);
    }
    assert.throws(()=>read(l,{...l.steps[0],mode:2}),RangeError);
  }
  assert.equal(count,3875);
});
test('A06 distinguish evidence, ignition, hazard and protection',()=>{
  const [c,s,f]=iron.steps.map(p=>read(iron,p));
  assert.match(c.note,/着火条件/);
  assert.match(c.oxygen,/白光/);
  assert.match(s.oxygen,/蓝紫/);
  assert.match(s.note,/部分二氧化硫.*不能/);
  assert.match(f.oxygen,/黑色固体/);
  assert.match(f.note,/不足以鉴定.*保护瓶底/);
  assert.match(globalThis.chemModels[5].run(1).note,/着火条件/);
});
test('A07 41 readings · distinct times to 30, same terminal volume',()=>{
  for(let value=0;value<=80;value+=2){
    const {slow,fast}=read(gas,{value});
    assert.equal(slow,60*value/80);
    assert.equal(fast,60*Math.min(1,value/40));
    assert.equal(slow===fast,value===0||value===80);
  }
  assert.throws(()=>read(gas,{value:3}),RangeError);
  assert.match(globalThis.chemModels[6].run(20,1).note,/同一反应充分转化/);
});
test('A08 42 readings · head deficit, equality, excess, broken path',()=>{
  for(const mode of [0,1])for(let value=90;value<=110;value++){
    const p=read(back,{value,mode});
    assert.equal(p.delta,100-value);
    assert.equal(p.state,mode?'断开':value>=100?'无上升驱动力':value>95?'未达参考高度':value===95?'恰好平衡':'超过参考压差');
  }
});
test('A09 38 readings · compare fixed pressure vs fixed volume and momentum flux',()=>{
  for(const mode of [0,1])for(let value=270;value<=360;value+=5){
    const p=read(heat,{value,mode});
    near(p.pressure*p.volume,value/300);
    near(p.volume*p.density,1);
    near(p.flux*p.speed,p.pressure);
    near(p.speed*p.speed,value/300);
    assert.equal(mode?p.pressure:p.volume,1);
  }
  assert.throws(()=>read(heat,{value:301}),RangeError);
});
test('A10 isotope counts and neutrality are independent checks',()=>{
  const numbers=atom.steps.slice(0,-1).map(p=>read(atom,p));
  assert.deepEqual(numbers.map(r=>[r.p,r.n,r.e,r.mass]),[[2,2,2,4],[1,0,1,1],[1,1,1,2],[11,12,11,23]]);
});

test('five contrasting observations close each sequence independently',()=>{
  const last=lessons.map(l=>read(l,atFrame(l,l.duration-1).params));
  assert.deepEqual(last.map(r=>r.title),['比较生成物','分离与分解','带火星木条复燃','原子计数','同一标准']);
  assert.match(last[2].limit,/向上排空气法/);
  assert.match(last[2].note,/测不出纯度/);
  assert.match(last[3].note,/各有四个/);
  assert.match(last[4].second,/约为/);
});
