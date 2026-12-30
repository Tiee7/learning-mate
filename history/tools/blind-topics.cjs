'use strict';
const {topics}=require('../connections');
let state=29627;
function random(){
  state=state*16807%2147483647;
  return state;
}
const rows=topics.map(t=>{
  const options=t.options.map(text=>({text,id:random()})).sort((a,b)=>a.id-b.id).map(x=>x.text);
  return {id:t.id,prompt:t.prompt,options};
});
function read(text){
  const choices=[...text.replace(/\s/g,'')];
  if(choices.length!==rows.length||choices.some(v=>!'ABC'.includes(v)))throw Error('Invalid response');
  return Object.fromEntries(rows.map((t,i)=>[t.id,t.options['ABC'.indexOf(choices[i])]]));
}
module.exports=read;
if(require.main===module) {
  if(process.argv[2]==='score'){
    const responses=read(require('node:fs').readFileSync(0,'utf8'));
    const mismatches=topics.filter(t=>responses[t.id]!==t.answer).map(t=>t.id);
    console.log({topics:rows.length,mismatches});
    if(mismatches.length)process.exitCode=1;
  }else for(const row of rows)console.log(row.id,row.prompt,row.options.map((o,n)=>'ABC'[n]+' '+o).join(' / '));
}
