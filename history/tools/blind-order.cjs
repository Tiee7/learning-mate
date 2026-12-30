'use strict';
const c=require('../course');
const chrono=require('../chronology');
global.register=c.register;
for(const n of [7,8,9])require('../g'+n);
const tests=c.books.flatMap(b=>b.units.map((_,i)=>{
  const lesson=b.items.find(l=>l.u===i+1);
  const {cards}=chrono.get(lesson);
  const ids=chrono.shuffled(lesson,4);
  const deck=ids.map((x,j)=>'ABC'[j]+' '+cards[x].event).join(' / ');
  const key=ids.map((_,k)=>'ABC'[ids.indexOf(k)]).join('');
  return {id:b.code+(i+1),deck,key,choices:ids.map(k=>cards[k].event)};
}));
function selections(raw){
  const answers=raw.trim().split(/\s+/);
  if(answers.length!==tests.length)throw Error('Expected '+tests.length+' sequences');
  return Object.fromEntries(tests.map((t,i)=>[t.id,[...answers[i]].map(letter=>t.choices['ABC'.indexOf(letter)])]));
}
if(require.main!==module)module.exports={selections};
else if(process.argv[2]==='score'){
  const answers=require('node:fs').readFileSync(0,'utf8').trim().split(/\s+/);
  if(answers.length!==tests.length)throw Error('Expected '+tests.length+' sequences');
  const errors=tests.filter((t,i)=>t.key!==answers[i]).map(t=>t.id);
  console.log({tests:tests.length,errors});
  if(errors.length)process.exitCode=1;
}else tests.forEach(t=>console.log(t.id,t.deck));
