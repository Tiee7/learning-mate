import test from 'node:test';
import assert from 'node:assert/strict';
import { experiments, initialState, network, storageBalance, mountElectricity } from '../electricity.js';

const read = (id, overrides={}, previous) => experiments[id].read(
  {...initialState(id),...overrides}, previous && {...initialState(id),...previous});
const stat = (id,key,state) => Object.fromEntries(read(id,state).stats)[key];
const close = (a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} ≠ ${b}`);

// Values in this table must be reachable with the controls, including the chosen step.
// For experiments that compare runs the second entry gives the saved first reading.
const solutions = {
  60:[{a:0,b:1}], 61:[{on:1}], 62:[{parallel:1,cut:1}],
  63:[{wiring:0,scale:0,answer:0.4}], 64:[{parallel:1}],
  65:[{wiring:0,scale:0,answer:2.5}], 66:[{u:6,b:20}],
  67:[{length:2,area:2}], 68:[{terminals:1,pos:75}], 69:[{r:12}],
  70:[{u:4},{u:2}], 71:[{u:6,r:30}], 72:[{u:4,answer:20},{u:2}], 73:[{parallel:1,b:10}],
  74:[{p:500,h:2}], 75:[{u:3}], 76:[{lamp:2,h:5}], 77:[{i:2},{i:1}],
  78:[{caseId:1,answer:1}], 79:[{main:1,light:0}], 80:[{a:1}],
  81:[{left:1,guess:2}], 82:[{clock:1,i:2}], 83:[{turns:300}],
  84:[{current:1}], 85:[{mode:2,angle:270},{mode:2,angle:90}], 86:[{on:1,v:-1}],
  87:[{f:150,x:2}], 88:[{f:92,width:0}], 89:[{length:10000,round:1}],
  90:[{nuclear:25,wind:45}], 91:[{sun:11,capacity:5}], 92:[{p:400,h:6}]
};

function checkValues(id,state) {
  for (const {key,options,min,max,step} of experiments[id].controls) {
    const value=state[key];
    if(options) assert.ok(options[value]);
    else {
      assert.ok(value>=min && value<=max);
      const k=(value-min)/step;
      close(k,Math.round(k));
    }
  }
}
function checkNumbers(data) {
  assert.doesNotMatch(JSON.stringify(data),/undefined|Infinity|NaN/);
  if(data.chart?.points) {
    const {min,max,at,points,y}=data.chart;
    assert.ok(min<=at && at<=max);
    assert.ok(Number.isFinite(y));
    for(const pair of points) assert.ok(pair.every(Number.isFinite));
  }
  if(data.chart?.entries) for(const [,v] of data.chart.entries) assert.ok(Number.isFinite(v));
  if(data.chart?.count!=null) assert.ok(data.chart.count>=0 && data.chart.count<=30);
}

test('33 experiments have reachable solutions, feedback and finite endpoint values',()=>{
  assert.deepEqual(Object.keys(experiments),Array.from({length:33},(_,i)=>String(i+60)));
  for(const [id,lab] of Object.entries(experiments)) {
    const [solution,previous]=solutions[id];
    for(const state of [{},solution,previous]) checkValues(id,{...initialState(id),...state});
    assert.equal(read(id).pass,false,id);
    const answer=read(id,solution,previous);
    assert.equal(answer.pass,true,id);
    assert.ok(answer.proof && lab.guide && lab.boundary && read(id).hint,id);
    checkNumbers(answer);
    for(const c of lab.controls) {
      for(const val of c.options?c.options.keys():[c.min,c.max]) {
        checkNumbers(read(id,{[c.key]:val}));
      }
    }
  }
  assert.throws(()=>mountElectricity(null,93),RangeError);
});

test('electron exchange conserves charge including surroundings',()=>{
  assert.equal(stat(60,'相互作用',{a:4,b:4}),'无静电力');
  assert.equal(stat(60,'相互作用',{a:4,b:1}),'也可吸引');
  for(let a=0;a<4;a++) for(let b=0;b<4;b++) {
    const [x,y,total,other]=read(60,{a,b}).chart.entries.map(([,v])=>v);
    assert.equal(x+y,total);
    assert.equal(total+other,0);
    assert.equal(stat(60,'相互作用',{a,b}),x*y>0?'排斥':'吸引');
  }
});

test('short circuit stops simulation, opening just one branch never breaks its parallel path',()=>{
  assert.equal(read(61,{on:1,path:2}).chart,null);
  assert.equal(stat(61,'负载电流',{on:0,path:2}),'0 A');
  assert.equal(stat(62,'完整路径',{parallel:1,cut:1}),1);
  assert.equal(stat(62,'完整路径',{parallel:0,cut:1}),0);
});

test('series and parallel networks conserve power across every resistance pair',()=>{
  for(let a=5;a<=30;a+=5) for(let b=5;b<=30;b+=5) for(let u=0;u<=6;u++) {
    for(const parallel of [false,true]) for(const cut of [false,true]) {
      const {i,ia,ib,ua,ub,us,r}=network({a,b,u,parallel,cut});
      close(us,cut ? u : 0);
      close(ua+us+(parallel?0:ub),u);
      close(i*u,ia*ua+ib*ub);
      close(i,u/r);
      if(parallel) {
        close(i,ia+ib);
        close(ub,u);
        close(1/r,(cut?0:1/a)+1/b);
        if(!cut) assert.ok(r<Math.min(a,b));
      } else {
        close(ia,ib);
        if(!cut) close(ua+ub,u);
        else close(i,0);
      }
    }
  }
});

test('meter readings must use the intended component, polarity and range',()=>{
  for(const [id,count,wideCount] of [[63,20,4],[65,25,5]]) {
    const [ok]=solutions[id];
    assert.equal(read(id,ok).chart.count,count);
    assert.equal(read(id,{...ok,scale:1}).chart.count,wideCount);
    for(const error of [{wiring:1},{wiring:2},{scale:1},{answer:0},{reverse:1}]) {
      assert.equal(read(id,{...ok,...error}).pass,false);
    }
    assert.equal(read(id,{...ok,reverse:1}).chart.count,null);
    assert.equal(read(id,{...ok,wiring:1}).chart.count,null);
  }
});

test('both simulated loads produce exact meter divisions and distinct whole-circuit readings',()=>{
  // Expected by independent branch current and series voltage division calculations.
  for(const [id,testCases] of [[63,[[0.4,0.5],[0.2,0.3]]],[65,[[2.5,3],[1.5,3]]]]) {
    for(const [pair,[target,whole]] of testCases.entries()) {
      for(const scale of [0,1]) {
        for(const wiring of [0,2]) {
          const answer = wiring===0 ? target : whole;
          const state = {pair,wiring,scale,answer};
          const {chart,pass} = read(id,state);
          close(chart.count*chart.limit/30,answer);
          assert.equal(pass,scale===0 && wiring===0);
          assert.equal(read(id,{...state,reverse:1}).chart.count,null);
          assert.equal(read(id,{...state,wiring:1}).chart.count,null);
        }
      }
      assert.equal(read(id,{pair,scale:0,wiring:0,answer:whole}).pass,false);
    }
  }
  assert.match(read(63,{wiring:1}).hint,/短路/);
  assert.match(read(65,{wiring:1}).hint,/电流为零/);
  assert.equal(stat(62,'开关两端',{cut:1,parallel:0}),'6 V');
  assert.equal(stat(62,'开关两端',{cut:1,parallel:1}),'6 V');
  assert.equal(stat(62,'开关两端',{cut:0,parallel:1}),'0 V');
  assert.equal(stat(66,'测量节点',{parallel:1}),'甲乙均跨 P、Q');
});

test('conductors, rheostat connections and virtual lamp limit',()=>{
  assert.equal(stat(67,'电阻比',{material:1,length:3,area:2}),'3 倍');
  for(let pos=0;pos<=100;pos+=5) {
    close(read(68,{pos,terminals:0}).chart.y+read(68,{pos,terminals:1}).chart.y,20);
    close(read(68,{pos,terminals:2}).chart.y,20);
  }
  assert.equal(stat(69,'状态',{r:8}),'限制内');
  assert.equal(stat(69,'状态',{r:7}),'超限');
});

test('exclude mixed variables, missing records and identical trials',()=>{
  for(const id of [70,72,77,85]) {
    const [ok]=solutions[id];
    assert.equal(read(id,ok).pass,false);
    assert.equal(read(id,ok,ok).pass,false);
  }
  assert.equal(read(70,{u:4,r:20},{u:2,r:10}).pass,false);
  assert.equal(read(70,{r:20},{r:10}).pass,true);
  assert.equal(read(72,{answer:20,u:6},{part:1}).pass,false);
  assert.equal(read(72,{part:1,u:6,answer:20},{u:3}).pass,false);
  assert.equal(read(77,{i:2,t:15},{i:1,t:10}).pass,false);
  assert.equal(read(77,{i:2,r:15},{i:1,r:10}).pass,false);
});

test('electrical energy units, relative power, heating and service time',()=>{
  assert.equal(stat(74,'折合焦耳',{p:100,h:10}),'3600000 J');
  close(read(75,{u:6}).chart.y,4*read(75,{u:3}).chart.y);
  assert.equal(read(76,{lamp:2,h:4}).pass,false);
  assert.equal(stat(76,'每月节省',{lamp:2,h:5}),'36 kW·h');
  close(read(77,{i:2}).chart.y,4*read(77,{i:1}).chart.y);
});

test('household scenarios distinguish abnormal current, shared switch and separate budgets',()=>{
  assert.equal(read(78,{caseId:2,answer:1}).pass,false);
  assert.equal(stat(78,'两者之差',{caseId:0}),'0 mA');
  assert.equal(stat(78,'两者之差',{caseId:1}),'100 mA');
  assert.equal(stat(78,'两者之差',{caseId:2}),'100 mA');
  assert.equal(stat(79,'风扇',{main:0,fan:1}),'停止');
  for(const a of [0,1]) for(const b of [0,1]) {
    const [x,y]=read(80,{a,b}).chart.entries;
    close(x[1]+y[1],3400);
  }
});

test('magnetism changes sign with one reversal, commutation preserves rotation',()=>{
  assert.equal(stat(81,'最近的极',{left:1,point:1}),'N 极');
  assert.equal(stat(81,'N 极朝向',{left:2}),'大致向右');
  assert.equal(stat(82,'左端',{i:0}),'无电流');
  assert.equal(stat(82,'左端',{clock:1}),'S 极');
  assert.equal(stat(82,'左端',{clock:1,winding:1}),'N 极');
  assert.equal(stat(82,'左端外侧磁针 N 极',{clock:0,winding:1}),'向右');
  assert.equal(stat(83,'负载',{contact:1,turns:300}),'停止');
  assert.equal(stat(83,'负载',{contact:1,turns:200}),'工作');
  assert.equal(stat(84,'受力方向',{field:1,current:1}),'向屏幕外');
  assert.equal(stat(84,'受力方向',{i:0}),'磁场力为零');
  close(read(85,{angle:270}).chart.y,-1);
  close(read(85,{angle:270,mode:1}).chart.y,1);
  close(read(85,{angle:270,mode:2}).chart.y,0);
  assert.equal(stat(85,'静止起动',{angle:90,mode:2,friction:100}),'不能');
  assert.equal(read(85,{mode:2,angle:270},{mode:2,angle:90,friction:0}).pass,false);
  for(const angle of [0,180,360]) close(read(85,{mode:1,angle}).chart.y,0);
  // Zero torque at a dead centre is not sufficient to infer zero current.
  assert.equal(stat(85,'线圈供电',{angle:180,mode:0}),'正向通电');
  assert.equal(stat(85,'线圈供电',{angle:180,mode:1}),'反向通电');
  assert.equal(stat(85,'线圈供电',{angle:180,mode:2}),'断电');
  assert.equal(stat(85,'线圈供电',{angle:360,mode:2}),'正向通电');
  assert.equal(stat(86,'感应电流',{v:1,on:1}),'逆时针');
  assert.equal(stat(86,'感应电流',{v:1,on:1,field:1}),'顺时针');
  assert.equal(stat(86,'感应电流',{v:0,on:1}),'无');
  assert.equal(stat(86,'感应电流',{v:3,on:0}),'无');
});

test('frequency, filter width and one-way versus round-trip delays',()=>{
  close(read(87,{x:1,f:150}).chart.y,-1);
  close(read(87,{x:2,f:150}).chart.y,1);
  assert.equal(stat(88,'完整通过',{f:92,width:2}),'甲、乙、丙');
  assert.equal(stat(88,'所选阶段',{step:3}),'无线电波传输');
  assert.equal(read(88,{f:92,width:0,step:4}).pass,false);
  assert.equal(stat(89,'卫星链路',{round:1}),'480 ms');
  assert.equal(stat(89,'光纤',{round:0,length:10000}),'50 ms');
  assert.equal(stat(89,'光纤含处理',{round:1,length:10000,processing:15}),'130 ms');
});

test('finite energy resources, storage balance and service constraints',()=>{
  assert.equal(stat(90,'不可再生',{wind:45,nuclear:25}),'55%');
  for(let sun=4;sun<=14;sun++) for(let capacity=0;capacity<=5;capacity++) {
    const {stored,delivered,curtail,external,loss,remaining}=storageBalance({sun,capacity});
    assert.ok(stored<=capacity && delivered<=4 && external>=0);
    close(sun+external,10+curtail+loss+remaining);
  }
  assert.equal(read(92,{p:300,h:5}).pass,false);
  assert.equal(read(92,{p:425,h:6}).pass,false);
  assert.equal(stat(92,'日均节电率',{days:10}),'0%');
  assert.equal(stat(92,'试行用电',{days:10}),'40 kW·h');
});

// Lightweight host for testing event and cleanup logic without a GUI dependency.
// It deliberately makes no assertions about actual browser rendering or sizing.
function eventFixture(lab) {
  const sectionNodes = new Map();
  const fields = lab.controls.map(c=>({
    name:c.key,type:c.options?'select-one':'range',
    parentElement:{querySelector:()=>({})},setAttribute(){}
  }));
  const listeners = {};
  const section = {
    isConnected:true,
    setAttribute(){},
    querySelector(selector) {
      if(!sectionNodes.has(selector)) sectionNodes.set(selector,{
        dataset:{},focus(){},querySelector(){return {focus(){}};}
      });
      return sectionNodes.get(selector);
    },
    querySelectorAll() {return fields;},
    addEventListener(key,fn) {listeners[key]=fn;},
    removeEventListener(key,fn) {assert.equal(listeners[key],fn); delete listeners[key];},
    remove(){this.isConnected=false;}
  };
  return {
    host:{ownerDocument:{createElement:()=>section},replaceChildren(){}},
    fields,section,listeners,
    click(action){listeners.click({target:{closest:()=>({dataset:{action}})}});},
    set(values) {
      for(const [key,value] of Object.entries(values)) {
        const target=fields.find(field=>field.name===key);
        target.value=String(value);
        listeners.input({target});
      }
    }
  };
}

test('all electricity notebooks support record, change, check, undo, reset and teardown',()=>{
  for(const [id,lab] of Object.entries(experiments)) {
    const fixture=eventFixture(lab);
    const {host,section,click,set}=fixture;
    const end=mountElectricity(host,id);
    const [solution,previous]=solutions[id];
    set(previous||{});
    click('save');
    assert.match(section.querySelector('.ec-log').innerHTML,/1\/4/);
    set(solution);
    click('check');
    assert.equal(section.querySelector('.ec-feedback').dataset.style,'ok',id);
    assert.doesNotMatch(section.querySelector('.ec-view').innerHTML,/undefined|NaN|Infinity/,id);
    click('undo');
    assert.equal(section.querySelector('.ec-log').innerHTML,'');
    click('reset');
    click('check');
    assert.equal(section.querySelector('.ec-feedback').dataset.style,'try',id);
    end();
    assert.equal(section.isConnected,false);
    assert.deepEqual(fixture.listeners,{});
  }
});

test('step scans stop on user input, at the last tick and on lesson cleanup', t=>{
  const active=new Set();
  t.mock.method(globalThis,'setInterval',fn=>{active.add(fn);return fn;});
  t.mock.method(globalThis,'clearInterval',fn=>active.delete(fn));
  const tick=()=>[...active].forEach(fn=>fn());
  const {host,fields,click,set}=eventFixture(experiments[85]);
  const end=mountElectricity(host,85);
  const dial=fields.find(c=>c.name==='angle');
  click('scan');
  tick();
  assert.equal(dial.value,'105');
  set({angle:345});
  assert.equal(active.size,0);
  click('scan');
  tick();
  assert.equal(dial.value,'360');
  assert.equal(active.size,0);
  click('scan');
  assert.equal(dial.value,'0');
  click('scan');
  assert.equal(active.size,0);
  click('scan');
  end();
  assert.equal(active.size,0);
});
