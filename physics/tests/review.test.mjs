import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lessons} from '../course.js';
import {practical,reportFor} from '../practical.js';
import {questions} from '../training.js';
import {investigations} from '../investigations.js';
const table=name=>readFileSync(new URL('../review/'+name+'.tsv',import.meta.url),'utf8')
  .trimEnd().split('\n').map(line=>line.split('\t'));

test('blind worksheets cover exactly the 708 base items before and after revisions',()=>{
  const order=table('order'),old=new Map(),seen=new Set();
  const changes=table('changes');
  for(const [id,k,prev,value] of changes){
    assert.notEqual(prev,value,id);
    assert.equal(questions.get(id)?.[k],value,id+' '+k);
    assert.ok(!old.has(id+':'+k));
    old.set(id+':'+k,prev);
  }
  assert.equal(new Set(changes.map(row=>row[0])).size,69);
  for(const [sheet,count] of [['early',246],['middle',216],['late',246]]){
    const rows=table(sheet);
    assert.equal(rows.length,count);
    for (const [id,answer,math] of rows){
      assert.ok(!seen.has(id)&&questions.has(id),id);
      seen.add(id);
      assert.ok(math?.length>5,id);
      const [key,right,text]=order.shift();
      assert.match(answer,/^[AB]$/);
      assert.equal(key,id);
      assert.equal(answer,right,id);
      assert.equal(text,old.get(id+':right')??questions.get(id).right,id);
      const norm=s=>s.normalize('NFKC').replace(/[。！？，、\s]+/gu,'');
      const q=questions.get(id);
      assert.notEqual(norm(q.right),norm(q.wrong),id);
    }
  }
  assert.equal(order.length,0);
  assert.equal(seen.size,questions.size);
});
test('ambiguous conditions and order-dependent explanations have been removed',()=>{
  for(const [id,part] of Object.entries({
    C10L1:'上方细绳竖直悬挂',C4L5:'RGB',C5L5:'焦距',C18L5:'阻值不变',C19L3:'同相',
    C20L1:'自由转动',C22L0:'用电强度',C23L5:'相同高度',EPP027:'部分浸没',
    EPP032:'整体',EPP037:'静水',EPP041:'支承',EPP049L2:'左侧 8 cm 和右侧 4 cm',
    EPP061:'正常放电',EPP065L4:'有限',EPP081:'稳定后'
  })) assert.ok(questions.get(id).question.includes(part),id);
  assert.doesNotMatch(questions.get('EPP078L5').reason,/前者|后者/);
});
test('phase transitions conserve sample mass at each stage and plot exact melting corners',()=>{
  const plot=investigations[11].read({q:3550}).chart;
  for(const x of [210,3550]) assert.deepEqual(plot.points.find(p=>p[0]===x),[x,0]);
  assert.ok(plot.points.every(([x,t],i)=>Number.isFinite(t)&&(!i||plot.points[i-1][0]<x)));
  for(const [path,stages] of [['水蒸气','水滴','冰'],['水蒸气','冰','冰'],['冰','水蒸气','水蒸气']].entries()){
    for(const [stage,name] of stages.entries()){
      const {entries}=investigations[13].read({path,stage}).chart;
      assert.equal(Object.fromEntries(entries)[name],10);
      assert.equal(entries.reduce((sum,[,x])=>sum+x,0),10);
    }
  }
});
test('9 measurement and 12 inquiry records map to all 23 relevant lesson pages',()=>{
  const required=[...Array.from({length:9},(_,i)=>'4.1.'+(i+1)),...Array.from({length:12},(_,i)=>'4.2.'+(i+1))];
  assert.deepEqual(Object.keys(practical),required);
  assert.deepEqual([...new Set(lessons.flatMap(reportFor))].sort(),required.sort());
  assert.equal(lessons.filter(l=>reportFor(l).length).length,23);
  for (const row of Object.values(practical)){
    assert.equal(row.length,4);
    assert.ok(row.every(v=>v.length>=4));
    assert.ok(row[2].endsWith('？'));
  }
});
