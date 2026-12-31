import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rate,keyframes,parameters} from './clock.mjs';
import {programmes} from './program.mjs';
import {lessons,read} from '../r02/models.mjs';
const approved=JSON.parse(readFileSync(new URL('approved.json',import.meta.url)));
const order=['06','07','08','09','10'];
for (const [i,id] of order.entries()){
  const p=programmes[id],[duration,gap,srt,voice]=approved[id];
  test('A'+id+' | ordering, gap, one unique answer, preview',()=>{
    assert.equal(p.name,lessons[i].title);
    assert.equal(p.cards[0][0],0);
    assert.equal(p.cards.filter(c=>c[1]==='quiz').length,1);
    assert.match(srt,/^[a-f0-9]{64}$/);
    assert.match(voice,/^[a-f0-9]{64}$/);
    for (const [j,card] of p.cards.entries()){
      const [s,,,title,...rows]=card,end=p.cards[j+1]?.[0]??duration;
      assert.ok(s<end&&title);
      assert.ok(rows.length<=3);
      rows.forEach(([t,msg],k)=>{
        assert.ok(s<=t&&t<end&&msg);
        if(k)assert.ok(t>rows[k-1][0]);
      });
    }
    const q=p.cards.findIndex(c=>c[1]==='quiz');
    assert.equal(p.options.length,4);
    assert.equal(new Set(p.options).size,4);
    assert.equal('ABCD'[p.answer],'CCBCC'[i]);
    assert.equal(Math.round(gap[2]),[3,5,5,5,3][i]);
    assert.ok(Math.abs(gap[1]-gap[0]-gap[2])<.001);
    const points=[p.cards[q][0],...p.focus,...gap.slice(0,2),p.cards[q+1][0]];
    assert.ok(points.every((n,j)=>!j||n>points[j-1]));
    assert.match(p.cards.at(-1)[2],/下一课/);
  });
  test('A'+id+' | every screen change, quiz frame and model step is rendered',()=>{
    const caps=[[0,'text'],[gap[0],''],[gap[1],'answer'],[duration,'']];
    const frames=new Set(keyframes(p,{duration,gap,caps}));
    let previous='';
    for(let f=0;f<Math.ceil((duration+.44)*rate);f++){
      const t=f/rate,c=p.cards.findLast(c=>c[0]<=t);
      const param=parameters(c[1],t-c[0]);
      if(param){
        const [id,v]=param;
        read(lessons[id-6],v===null?{compare:true}:{value:v});
      }
      const state=JSON.stringify([c[0],Math.min(7,Math.floor((t-c[0])*rate+.00001)),
        c.slice(4).map(([s])=>Math.min(4,Math.max(-1,Math.floor((t-s)*rate+.00001)))),
        p.focus.filter(s=>t>=s).length,param,caps.findLast(([s])=>t>=s)[1],gap[0]<=t&&t<gap[1]?f:0]);
      if(previous!==state)assert.ok(frames.has(f),id+' frame '+f);
      previous=state;
    }
  });
}
test('numerical end points and equal production comparison',()=>{
  const model=(name,time)=>{
    const [id,value]=parameters(name,time);
    return read(lessons[id-6],{value});
  };
  const m=model('gas',4),n=model('gas',8);
  assert.deepEqual([m.slow,m.fast,n.slow,n.fast],[30,60,60,60]);
  assert.equal(model('head',5).state,'恰好平衡');
  assert.equal(model('head',8).delta,8);
  const air=model('heat',9);
  assert.deepEqual([air.density,air.volume,air.pressure],[1,1,1.2]);
  assert.equal(model('h',0).n,0);
  const sodium=model('na',0);
  assert.deepEqual([sodium.p,sodium.n,sodium.e,Number(sodium.mass)],[11,12,11,23]);
});
