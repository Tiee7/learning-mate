'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Course=require('../course');
if(!Course.books.length){
  global.register=Course.register;
  for(const n of [7,8,9])require('../g'+n);
}
const {correct}=require('../exercises');
const workshops=require('../workshops');
const tasks=require('../workshop-tasks');
const connections=require('../connections');
const graph=connections.create(Course,workshops);
const read=file=>fs.readFileSync(path.join(__dirname,'..','review',file),'utf8');
const answers=require('./blind-workshops.cjs')(read('blind-workshops.txt'));
const places=require('./blind-places.cjs')(read('blind-places.txt'));
const topicAnswers=require('./blind-topics.cjs')(read('blind-topics.txt'));
assert.equal(graph.topics.length,29);
assert.equal(Object.keys(graph.groups).length,133);
let paths=0,maxSteps=0,orders=0,sets=0;
for(const l of Course.lessons){
  assert(graph.groups[l.id].length);
  for(const x of graph.links.get(l.id)){
    assert(Course.get(x.to));assert.notEqual(x.to,l.id);
    assert(graph.links.get(x.to).some(back=>back.to===l.id));
  }
  for(const other of Course.lessons){
    if(l===other)continue;
    const route=graph.path(l.id,other.id);
    assert.equal(route[0].to,l.id);assert.equal(route.at(-1).to,other.id);
    assert.equal(new Set(route.map(x=>x.to)).size,route.length);
    for(let n=1;n<route.length;n++)assert(graph.links.get(route[n-1].to).some(x=>x.to===route[n].to&&x.label===route[n].label));
    maxSteps=Math.max(maxSteps,route.length-1);
    paths++;
  }
}
assert.deepEqual(graph.path('bad','7A01'),[]);
for(const t of graph.topics){
  assert.equal(new Set(t.items).size,t.items.length);
  assert(new Set(t.items.map(x=>x.slice(0,2))).size>1,t.id);
  assert(t.items.includes(t.target));
  assert.equal(places[t.id],t.target,t.id);
  assert.equal(topicAnswers[t.id],t.answer,t.id);
  assert.equal(t.items.filter(id=>Course.get(id).material===Course.get(t.target).material).length,1,t.id);
  const list=graph.timeline(t);
  assert(list.every((l,n)=>!n||l.key>=list[n-1].key));
  const positions=new Set();
  for(const n of [0,1,2]){
    const options=connections.options(t,n);
    positions.add(options.indexOf(t.answer));
    assert.equal(options.length,3);assert.equal(new Set(options).size,3);
  }
  assert.equal(positions.size,3);
}
assert.deepEqual(graph.timeline(graph.topics[25]).map(x=>x.id),['9B08','9B10','8A11','9B09']);
const [capital,union]=graph.topics.slice(-2);
assert.deepEqual(graph.timeline(capital).map(x=>x.id),['8A02','8B03','8B05','8B09','8B08']);
assert.deepEqual(graph.timeline(union).map(x=>x.id),['9B11','8B07','9B18','8B12']);
assert.deepEqual([capital.target,union.target],['8B08','9B11']);
const stems=new Set();
for(const w of workshops){
  assert(graph.topics.some(t=>w.pair.every(id=>t.items.includes(id))));
  const done={[w.id]:true};
  assert.equal(tasks.count(w,done),0);
  for(let n=1;n<=5;n++){
    for(let v=0;v<2;v++){
      const q=tasks.get(w.id,n,v);
      assert(q.prompt.includes('？')&&q.why&&q.error,q.id);
      assert(!stems.has(q.prompt));stems.add(q.prompt);
      assert(correct(q,answers[q.id]),q.id);
      assert.equal(q.options.length,q.answers.length+2);
      assert(q.options.every(x=>x));assert.equal(new Set(q.options).size,q.options.length);
      for(const attempt of [0,1,5,37]){
        const instance=tasks.get(w.id,n,v,attempt);orders++;
        let accepts=0;
        for(let bits=0;bits<(1<<instance.options.length);bits++){
          if(correct(instance,instance.options.filter((x,k)=>bits&(1<<k))))accepts++;
          sets++;
        }
        assert.equal(accepts,1,q.id);
      }
      done[q.id]=true;
      assert.equal(tasks.count(w,done),n);
    }
  }
}
assert.equal(stems.size,30);
console.log({paths,maxSteps,links:[...graph.links.values()].flat().length/2,topics:graph.topics.length,tasks:stems.size,orders,sets});
