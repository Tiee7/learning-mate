'use strict';
const sheets=require('../workshop-tasks');
const lessons=require('../workshops');
const alphabet='ABCD';
const seed=20261231;
const tasks=lessons.flatMap(w=>Array.from({length:10},(_,i)=>sheets.get(w.id,1+Math.floor(i/2),i%2,seed)));
function read(raw){
  const picked={};
  const entries=raw.trim().split(/\s+/);
  if(entries.length!==tasks.length)throw Error('Expected '+tasks.length+' responses');
  for(const [i,item] of tasks.entries()){
    const letters=entries[i];
    if(letters.length!==item.answers.length||new Set(letters).size!==letters.length)throw Error('Invalid length '+item.id);
    picked[item.id]=[...letters].map(ch=>item.options[alphabet.indexOf(ch)]);
    if(picked[item.id].includes(undefined))throw Error('Invalid response '+item.id);
  }
  return picked;
}
module.exports=read;
if(require.main===module){
  if(process.argv[2]==='score'){
    const picks=read(require('node:fs').readFileSync(0,'utf8'));
    const mismatches=tasks.filter(t=>picks[t.id].some(text=>!t.answers.includes(text))).map(t=>t.id);
    console.log({seed,questions:tasks.length,mismatches});
    if(mismatches.length)process.exitCode=1;
  }else for(const t of tasks){
    if(process.argv[2]&&!t.id.startsWith(process.argv[2]))continue;
    console.log(t.id,t.prompt,t.options.map((x,i)=>alphabet[i]+' '+x).join(' / '));
  }
}
