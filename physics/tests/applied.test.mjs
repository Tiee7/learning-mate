import test from 'node:test';
import assert from 'node:assert/strict';
import {chapterProblems,expected,checkQuantity,quantity,dimensions} from '../applied.js';
import {scenarios,initial,validate} from '../transfer.js';
import {lessons} from '../course.js';
import {extras,questions,readState,mark,extraErrors,chapterProgress,link,parseRoute} from '../training.js';
import {chart} from '../workshop.js';

const chapters=[
  ['6.25','22.50'],['62.90','6290'],['3.5',null],['124',null],['0.19','19'],['2.675','2675'],
  ['2.50','2500'],['3.70','3700'],['37240','37.240'],['0.75','750'],['42.7','0.0427'],
  ['80.0','0.800'],['19110','19.110'],['37.6','0.376'],['0.470','470'],['5.35','5350'],
  ['9.38','0.00938'],['15','0.015'],['1.450','1450'],['25.0','0.0250'],['0.242','242'],
  ['16.500','16500'],['90.0','0.0900']
];
const transfer=[['12.0','0.0120'],['4.1',null],['480','0.480'],['64.000','64000'],['0.667','667'],['0.054','54']];
test('23 applications and 6 transfer computations match independent references in each offered unit',()=>{
  assert.equal(chapterProblems.length,chapters.length);
  chapterProblems.forEach((q,i)=>assert.equal(lessons[q.source-1].chapter,i+1));
  const numeric=extras.filter(q=>q.type==='quantity');
  assert.equal(numeric.length,29);
  for(const [i,q] of numeric.entries()){
    const solutions=[...chapters,...transfer][i];
    for(const [j,reference] of solutions.entries()) {
      assert.equal(expected(q,j),reference,q.key);
      if(reference!==null){
        assert.equal(checkQuantity(q,reference,j).ok,true,q.key);
        if(solutions[1]) assert.equal(checkQuantity(q,reference,1-j).tag,'unit',q.key);
      } else assert.equal(checkQuantity(q,'1',j).tag,'dimension');
    }
    assert.equal(checkQuantity(q,solutions[0],2).tag,'dimension');
    for(const [v] of q.errors) assert.equal(checkQuantity(q,String(v),0).tag,'method',q.key);
  }
});
test('decimal rounding and input diagnostics avoid floating half ties and spurious grades',()=>{
  const q=chapterProblems[16];
  assert.equal(checkQuantity(q,'９。３８',0).ok,true);
  assert.equal(checkQuantity(q,'9.37',0).tag,'round');
  assert.equal(checkQuantity(q,'9.375',0).tag,'round');
  assert.equal(checkQuantity(q,'9.380',0).tag,'precision');
  assert.equal(checkQuantity(chapterProblems[6],'2.5',0).gradable,false);
  assert.equal(checkQuantity(chapterProblems[6],'2.50',0).ok,true);
  assert.equal(checkQuantity(chapterProblems[4],'.19',0).ok,true);
  for (const bad of [null,undefined,'','  ','9.38Ω','+9.38','1e3','NaN','Infinity','<img>','-1','9..38','0.123456789','1234567890123']) assert.equal(checkQuantity(q,bad,0).gradable,false,String(bad));
  for (const [num,den,ans] of [[1005,1000,'1.01'],[2675,1000,'2.68'],[9995,1000,'10.00'],[0,2,'0.00']])
    assert.equal(expected(quantity(1,'',num,den,dimensions.length,'')),ans);
  for(const x of [0,-1,1.23,Infinity]) assert.throws(()=>expected({...q,den:x}),RangeError);
});
test('38 additional challenges have distinct stems, safe state and independent progress',()=>{
  const all=[...questions.values(),...extras];
  assert.equal(extras.length,38);
  assert.equal(new Set(all.map(q=>q.key)).size,746);
  const stems=[...all.map(q=>q.question),...lessons.map(l=>l.example)].map(s=>s.replace(/[\p{P}\s]+/gu,''));
  assert.equal(new Set(stems).size,841);
  const state=readState(null);
  for(const q of extras){
    assert.ok(q.proof&&lessons[q.source-1]);
    if(q.type==='choice'){
      assert.deepEqual(q.options.map(row=>!!row[1]),[false,true,true]);
      assert.equal(new Set(q.options.map(row=>row[0])).size,3);
    }
    mark(state,q.key,false);
  }
  assert.equal(extraErrors(readState(JSON.stringify(state))).length,38);
  for(const q of extras) mark(state,q.key,true);
  assert.equal(extraErrors(state).length,0);
  assert.equal(chapterProgress(state,0).passed,false);
  assert.throws(()=>mark(state,'bad',true));
  assert.throws(()=>mark(state,'D1','false'));
});
function* enumerate([control,...rest],s={}){
  if(!control){yield s;return;}
  const {key,min,max,step,values}=control;
  for(let i=values?0:min;i<=(values?values.length-1:max);i+=values?1:step){
    yield* enumerate(rest,{...s,[key]:i});
  }
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' and '+b);
const winners=[{mode:1,mass:200,time:360},{motor:1,h:4,time:64},{panel:1,hours:10,time:24}];
for (const [index,p] of scenarios.entries()) {
  test(p.key+' complete sweep of controls, conservation, graph limits and unique accepted design',()=>{
    const base=initial(p);
    assert.deepEqual(parseRoute(link(p.source,p.key),1),{current:lessons[p.source-1],mode:p.key});
    assert.deepEqual(p.tasks.map(q=>q.type),['choice','quantity','quantity','choice','design']);
    assert.ok(p.solve(null,base));
    assert.ok(p.solve(base,base));
    for(const time of [null,-1,0.1,400,Infinity,NaN]) assert.throws(()=>validate(p,{...base,time}));
    assert.throws(()=>validate(p,{...base,[p.controls[0].key]:3}));
    const ok=[];
    let total=0;
    for(const s of enumerate(p.controls)){
      total++;
      const m=p.read(validate(p,s)),g=m.chart;
      assert.ok(g.at===s.time&&g.at>=0&&g.at<=g.xMax);
      near(g.y(0),0);
      assert.ok(g.y(g.xMax)<=g.yMax&&g.target<=g.yMax);
      if(!s.time||s.time===g.xMax) assert.doesNotMatch(chart(g),/undefined|Infinity|NaN/);
      if(p.key==='heat'){
        near(m.current,12/[36,12,8][s.mode]);
        near(m.water,12*m.current*.8*s.time);
        near(m.water,4200*s.mass/1000*(m.t-20));
        near(g.y(s.time),m.t-20);
        assert.equal(Boolean(m.warning),s.mode===2);
      } else if(p.key==='water'){
        near(m.volume*10*s.h,m.power*s.time*m.efficiency);
        near(m.cost*m.efficiency,12*10*s.h);
        near(g.y(s.time),m.volume);
      } else {
        near(m.supply,[16,24,32][s.panel]*3*.8);
        near(g.y(6),6);
        near(g.y(6+s.hours),6+4*s.hours);
        near(g.y(24),24+3*s.hours);
        near(m.balance,m.supply-m.load);
      }
      if(p.solve(base,s)==='') ok.push(s);
    }
    assert.equal(total,[999,1812,525][index]);
    assert.deepEqual(ok,[winners[index]]);
  });
}
