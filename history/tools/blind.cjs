'use strict';
const inquiries=require('../inquiries.js');

function deck(seed){
  let state=seed;
  const random=()=>((state=state*16807%2147483647)/2147483647);
  return Object.entries(inquiries).map(([id,q])=>{
    const choices=[q.answer,...q.others].map(x=>[random(),x]).sort((x,y)=>x[0]-y[0]).map(([_,v])=>v);
    return {id,choices,prompt:q.prompt};
  });
}

function selections(seed,input){
  const exams=deck(seed), picks={};
  for(const row of input.trim().split(/\s+/)){
    const [vol,letters]=row.split('=');
    const questions=exams.filter(x=>x.id.startsWith(vol));
    if(!/^[789][AB]$/.test(vol)||!letters||letters.length!==questions.length||/[^ABC]/.test(letters))throw Error('Invalid input for '+vol);
    questions.forEach((q,i)=>{
      if(picks[q.id])throw Error('Duplicate response '+q.id);
      picks[q.id]=q.choices['ABC'.indexOf(letters[i])];
    });
  }
  return picks;
}
if(require.main===module){
  const seed=Number(process.argv[3]||617);
  if(process.argv[2]==='score'){
    const picks=selections(seed,require('node:fs').readFileSync(0,'utf8'));
    const mismatches=Object.keys(picks).filter(id=>picks[id]!==inquiries[id].answer);
    const results=[...new Set(Object.keys(picks).map(id=>id.slice(0,2)))].map(vol=>{
      const ids=Object.keys(picks).filter(id=>id.startsWith(vol));
      return [vol,ids.filter(id=>!mismatches.includes(id)).length,ids.length];
    });
    console.log({seed,results,mismatches});
    if(mismatches.length)process.exitCode=1;
  }else for(const {id,prompt,choices} of deck(seed)){
    if(!process.argv[2]||id.startsWith(process.argv[2]))console.log(id,prompt,choices.map((v,i)=>'ABC'[i]+' '+v).join(' / '));
  }
}
module.exports={deck,selections};
