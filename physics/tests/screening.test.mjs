import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../production/remaining/simulation.js';
import '../production/remaining/draw.js';

const model=globalThis.physicsModel;
const read=path=>readFileSync(new URL('../production/'+path,import.meta.url),'utf8');
function csv(path){
  const [header,...rows]=read(path).trimEnd().split(/\r?\n/);
  const keys=header.split(',');
  return rows.map(row=>{
    const cells=row.split(',');
    assert.equal(cells.length,keys.length);
    return Object.fromEntries(keys.map((k,i)=>[k,cells[i]]));
  });
}
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' ≠ '+expected);
test('EP06–28 independent hearings link to the original audio and four full batches plus three in B06',()=>{
  const old=csv('INDEX.csv').slice(5);
  const hearings=csv('remaining/sessions.csv'),points=csv('remaining/anchors.csv');
  assert.equal(hearings.length,23);assert.equal(points.length,23);
  let total=0,windows=0,cues=0;
  const count={},frames=new Set();
  for(const [i,row] of hearings.entries()){
    const r=old[i],a=points[i];
    for(const k of ['ep','sha256','batch','chapter','page','subject','quietStart','quietEnd'])assert.equal(row[k],r[k]);
    assert.equal(row.id,r.lesson);assert.equal(row.duration,r.seconds);
    assert.equal(row.key,r.keyInScript);assert.equal(row.pause,r.pauseTarget);
    assert.equal(row.track,'hold');assert.equal(row.batchGate,'hold');
    const starts=[...new Set(row.listenStarts.split('|').map(Number))].sort((x,y)=>x-y);
    assert.equal(starts[0],0);assert.ok(starts.at(-1)<Number(row.duration));
    starts.push(Number(row.duration));
    for(let j=1;j<starts.length;j++)assert.ok(starts[j]-starts[j-1]<=22.01);
    total+=+row.duration;
    assert.equal(a.ep,row.ep);assert.equal(a.flags,row.flags);assert.equal(a.key,row.key);
    assert.equal(a.status,'hold');assert.ok(+a.flags>0);
    assert.equal(+a.quietStart,+row.quietStart);assert.equal(+a.reveal,+row.quietEnd);
    const times=[0,...['question','A','B','C','D','wait','quietStart','reveal'].map(k=>+a[k]),+row.duration];
    assert.ok(times.slice(1).every((t,j)=>t>times[j]));
    assert.ok(+a.frame>=0&&+a.frame<6);
    frames.add(a.art+'-'+a.frame);cues+=+a.cues;
    const report=read('remaining/'+row.batch+'.md');
    assert.doesNotMatch(report,/drive\.google|docs\.google|\/workspace\//);
    const section=report.split('## '+row.ep+'　')[1].split('\n## ')[0];
    const parse=(m,s)=>Number(m)*60+Number(s);
    const found=[...section.matchAll(/^- \*\*(\d\d):(\d\d\.\d\d)–(\d\d):(\d\d\.\d\d)　([^*]+)\*\*　.+$/gm)];
    assert.equal(found.length,+a.flags);
    for(const [,m1,s1,m2,s2] of found){
      const start=parse(m1,s1),end=parse(m2,s2);
      assert.ok(start>=0&&start<end&&end<=Number(row.duration)+.001);windows++;
    }
    count[row.batch]=(count[row.batch]||0)+found.length;
  }
  close(total,3255.37);assert.equal(frames.size,23);
  assert.deepEqual(count,{B02:22,B03:21,B04:19,B05:13,B06:15});
  assert.equal(windows,90);assert.equal(cues,993);
});
test('All 23 canvas scenes use finite geometry across endpoints, focus and moving transitions',()=>{
  const command=(...args)=>{for(const x of args)if(typeof x==='number')assert.ok(Number.isFinite(x))};
  const ctx={canvas:{width:1520,height:640}};
  for(const cmd of ['fillText','save','restore','moveTo','lineTo','setTransform','setLineDash','fill','stroke','beginPath','arc','fillRect'])ctx[cmd]=command;
  for(let ep=6;ep<=28;ep++){
    for(let i=0;i<=100;i++){
      const frame=globalThis.drawPhysics(ctx,ep,i/100);
      assert.ok(frame.label&&frame.note);
      assert.doesNotMatch(frame.label+frame.note,/NaN|Infinity|undefined/);
      command(...Object.values(frame));
    }
  }
  assert.throws(()=>model(29,1),RangeError);assert.throws(()=>model(6,NaN));
  assert.equal(model(7,-1).p,0);assert.equal(model(7,2).p,1);
});
test('Acoustics and thermal examples preserve energy accounting and restrict phase changes',()=>{
  close(model(6,0).cycles,2);close(model(6,1).cycles,8);
  close(model(7,.5).x,34);close(model(7,1).x,0);close(model(7,1).t,.2);
  close(model(8,.5).ratio,.1);close(model(8,1).ratio,.01);
  for(const p of [0,.25,.5,.75,1]){
    const {r,t,a}=model(9,p);close(r+t+a,1);assert.ok(t>=0&&r>=0&&a>=0);
  }
  close(model(10,1).peak,38.5);close(model(10,1).current,36.8);
  for(const [q,T] of [[0,-10],[21,0],[231,0],[355,0],[397,10]])close(model(11,q/397).T,T);
  close(model(12,1).Q,22.6);
  const steps=Array.from({length:6},(_,i)=>model(13,(i+.5)/6));
  assert.deepEqual(steps.map(a=>a.from+a.to+a.sign),['固液1','液固-1','液气1','气液-1','固气1','气固-1']);
  const boil=model(14,1);close((1000-boil.a)*2260,500*120);assert.ok(boil.a>boil.b);
});
test('Ray optics uses normal angles, refractive indices, signed images and no finite focus-plane image',()=>{
  close(model(15,1).h,-8);close(model(16,1).r,50);close(model(17,1).separation,3);
  close(model(18,0).depth,.75);
  for(const p of [.25,.5,.75,1]){
    const {i,r,depth}=model(18,p);assert.ok(r>i&&depth<1);
    close(Math.sin(r*Math.PI/180),4/3*Math.sin(i*Math.PI/180));
    const {violet,red}=model(19,p);assert.ok(violet<red);
  }
  close(model(20,.5).width,0);
  for(const ep of [21,22]){
    for(const [u,v,m] of [[5,-10,2],[10,null,null],[15,30,-2],[20,20,-1],[30,15,-.5]]){
      const f=model(ep,(u-5)/25);assert.equal(f.v,v);assert.equal(f.m,m);
    }
    assert.ok(model(ep,.19999).v<0&&model(ep,.20001).v>0);
  }
  close(model(23,0).focus,.8);close(model(23,1).focus,1);
  close(model(24,.39).exit/model(24,.39).slope,-6);
});
test('Balance and density calculations reject premature readings and expose inconsistent volume transfer',()=>{
  assert.equal(model(25,.5).mass,null);close(model(25,1).mass,57.6);
  close(model(27,0).bad,1.1);close(model(27,1).bad,1.375);
  for(const p of [0,.2,.5,.75,1]){
    const sample=model(26,p);close(sample.m/sample.V,2.7);
    const salt=model(27,p);close(salt.m/salt.V,salt.good);
    const block=model(28,p);close(block.steel/block.alloy,7.8/2.7);
  }
});
