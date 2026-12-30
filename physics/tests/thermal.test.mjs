import test from 'node:test';
import assert from 'node:assert/strict';
import { thermalInitial, thermalExperiments, diffuse, pistonDepth, engine, liftBudget, mountThermal } from '../thermal.js';

const read = (id,state={},record) =>
  thermalExperiments[id].read({...thermalInitial(id),...state},record&&{...thermalInitial(id),...record});
const stats = (id,state) => Object.fromEntries(read(id,state).stats);
const close = (a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);

const solutions = {
  53:[{mass:100,oil:0}],54:[{temp:2},{temp:0}],55:[{q:0,w:30}],
  56:[{fraction:100,boundary:1}],57:[{angle:450,rpm:1800}],
  58:[{mass:200,exhaust:35}],59:[{seconds:3},{seconds:6}],95:[{p:50,t:8,trips:30}]
};

test('every thermal task has a reachable solution with feedback and valid controls',()=>{
  assert.deepEqual(Object.keys(thermalExperiments),Object.keys(solutions));
  for(const [id,lab] of Object.entries(thermalExperiments)) {
    const [state,record]=solutions[id];
    const solved=read(id,state,record);
    assert.equal(read(id).pass,false,id);
    assert.ok(solved.pass && solved.proof && read(id).hint && lab.boundary,id);
    for(const partial of [{},state,record]) for(const c of lab.controls){
      const value={...thermalInitial(id),...partial}[c.key];
      if(c.options) assert.ok(c.options[value],id);
      else {
        assert.ok(value>=c.min && value<=c.max,id);
        close((value-c.min)/c.step,Math.round((value-c.min)/c.step));
      }
      for(const x of c.options?c.options.keys():[c.min,c.max]){
        const data=read(id,{[c.key]:x});
        assert.doesNotMatch(JSON.stringify(data),/NaN|undefined|Infinity/);
        for(const [a,b] of data.chart.points ?? []) assert.ok(Number.isFinite(a)&&Number.isFinite(b),id);
      }
    }
  }
  assert.throws(()=>mountThermal(null,60),RangeError);
});

test('EPP053 equal heater input does not force equal absorbed heat',()=>{
  assert.equal(stats(53)['水吸热'],'4200 J');
  assert.equal(stats(53)['油吸热'],'3360 J');
  assert.equal(stats(53,{mass:100,oil:0})['水末温'],'30 ℃');
  assert.equal(stats(53,{mass:100,oil:0})['油末温'],'40 ℃');
  assert.equal(stats(53,{mass:200,oil:0})['油末温'],'30 ℃');
});

test('EPP054 finite diffusion model conserves dye, remains symmetric and respects controls',()=>{
  for(let step=0;step<=40;step++) {
    const samples=[0.1,0.2,0.3].map(rate=>diffuse(step,rate));
    for(const cells of samples) {
      close(cells.reduce((a,b)=>a+b,0),100);
      assert.ok(cells.every(x=>x>=0));
      cells.forEach((x,i)=>close(x,cells[40-i]));
    }
    if(step>0) assert.ok(samples[0][20]>samples[1][20]&&samples[1][20]>samples[2][20]);
  }
  assert.throws(()=>diffuse(10,0.6),RangeError);
  assert.throws(()=>diffuse(-1,0.2),RangeError);
  assert.equal(read(54,{temp:2,ticks:10},{ticks:11}).pass,false);
  assert.equal(read(54,{temp:2,ticks:0},{ticks:0}).pass,false);
  assert.equal(read(54,{temp:2,probe:2},{probe:0}).pass,false);
});

test('EPP055 signed heat and work can cancel, adiabatic condition is separate',()=>{
  assert.equal(stats(55,{q:-30,w:30})['内能变化'],'0 J');
  assert.equal(stats(55,{q:-30,w:-30})['末温'],'14 ℃');
  assert.equal(read(55,{q:10,w:20}).pass,false);
  assert.equal(stats(55,{q:10,w:20})['末温'],'23 ℃');
});

test('EPP056 changing the selected system changes transfers and preserves the full budget',()=>{
  for(let fraction=0;fraction<=100;fraction+=10) for(let retained=50;retained<=100;retained+=5) {
    const d=read(56,{fraction,retained});
    close(d.chart.entries.reduce((sum,[,x])=>sum+x,0),500);
    assert.equal(stats(56,{fraction,retained,boundary:1})['范围内合计'],'500 J');
  }
  assert.equal(read(56,{fraction:100,boundary:0}).pass,false);
});

test('EPP057 slider–crank extrema, valve timing, impulse count and direction',()=>{
  for(let angle=0;angle<=720;angle++) {
    const x=pistonDepth(angle);
    assert.ok(x>=0 && x<=100);
    close(x,pistonDepth(angle+360));
  }
  assert.deepEqual([0,180,360,540,720].map(x=>engine(x,1200).phase),['吸气','压缩','做功','排气','吸气']);
  assert.deepEqual([90,270,450,630].map(x=>engine(x,1200).direction),['向下','向上','向下','向上']);
  assert.deepEqual([90,270,450,630].map(x=>engine(x,1200).inlet),['开','关','关','关']);
  assert.deepEqual([90,270,450,630].map(x=>engine(x,1200).outlet),['关','关','关','开']);
  assert.equal(engine(450,1800).events,15);
  assert.equal(engine(360,1800).direction,'换向点');
  close(pistonDepth(0),0);
  close(pistonDepth(180),100);
  assert.ok(pistonDepth(90)>50);
});

test('EPP058 every loss allocation is positive and adds back to the fuel budget',()=>{
  for(let exhaust=30;exhaust<=50;exhaust+=5) for(let cooling=20;cooling<=30;cooling+=5)
    for(let friction=5;friction<=15;friction+=5) for(const q of [0,1]){
      const data=read(58,{exhaust,cooling,friction,q});
      assert.ok(data.chart.entries.every(([,x])=>x>0));
      close(data.chart.entries.reduce((sum,[,x])=>sum+x,0),q?4.5:4);
    }
  assert.equal(stats(58,{q:1})['效率'],stats(58,{q:0})['效率']);
});

test('EPP059 same work in half the time doubles power and leaves efficiency unchanged',()=>{
  const a=stats(59,{seconds:4}),b=stats(59,{seconds:2});
  assert.equal(a['效率'],b['效率']);
  assert.equal(a['平均输出功率'],'0.5 W');
  assert.equal(b['平均输出功率'],'1 W');
  assert.equal(read(59,{seconds:2,weight:3},{seconds:4}).pass,false);
  assert.equal(read(59,{seconds:2},{seconds:4,mode:0}).pass,false);
});

test('EPP095 reject impossible and zero-loss trials, check all energy balances',()=>{
  for(let p=20;p<=80;p+=5) for(let t=4;t<=18;t++) {
    const b=liftBudget(p,t,30);
    assert.equal(b.feasible,p*t>=300);
    if(!b.feasible) {
      assert.equal(b.loss,undefined);
      assert.equal(read(95,{p,t}).pass,false);
    } else {
      close(b.loss+b.useful,b.input);
      assert.ok(b.efficiency<=100 && b.loss>=0);
      close(b.saving,30*(500-p*t));
    }
  }
  assert.equal(read(95,{p:50,t:6}).pass,false);
  assert.equal(read(95,{p:50,t:8,trips:20}).pass,false);
  assert.equal(read(95,{p:40,t:10}).pass,false);
});
