'use strict';
const {topics}=require('../connections');
const course=require('../course');
if(!course.books.length){
  global.register=course.register;
  for(const n of [7,8,9])require('../g'+n);
}
const roles=require('../inquiries');
const rows=topics.map(t=>({
  id:t.id, material:course.get(t.target).material,
  cards:t.items.map(course.get).sort((a,b)=>a.id.localeCompare(b.id))
}));
function read(response){
  const ids=response.trim().split(/\s+/);
  if(ids.length!==rows.length)throw Error('Expected '+rows.length+' picks');
  return Object.fromEntries(rows.map((row,i)=>{
    if(!row.cards.some(x=>x.id===ids[i]))throw Error('No such card: '+row.id+' '+ids[i]);
    return [row.id,ids[i]];
  }));
}
module.exports=read;
if(require.main===module){
  if(process.argv[2]==='score'){
    const picks=read(require('node:fs').readFileSync(0,'utf8'));
    const mismatches=topics.filter(t=>picks[t.id]!==t.target).map(t=>t.id);
    console.log({cards:rows.length,mismatches});
    if(mismatches.length)process.exitCode=1;
  }else for(const row of rows){
    console.log(row.id,row.material);
    for(const l of row.cards)console.log(l.id,l.title,l.date,roles[l.id].role,l.place);
  }
}
