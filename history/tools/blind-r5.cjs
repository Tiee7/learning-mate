'use strict';
// Print a deck with no key or feedback. Include both unchanged domestic anchors as controls.
const fs=require('node:fs'), path=require('node:path');
const course=require('../course');
if(!course.books.length){
  global.register=course.register;
  for(const grade of [7,8,9])require('../g'+grade);
}
const {activities}=require('../exercises');
const rows=['8B08-1','9B18-1-B','8B05-2-B','8B08-2-B','9B18-1','8B03-2-B','8B08-1-B'].map((key,i)=>{
  const [id,n,v]=key.split('-');
  const q=activities(course.get(id),course,11+i,Number(!!v))[n];
  return {key,q};
});
const letters='ABCD';
function selections(text){
  const keys=[...text.replace(/\s/g,'')];
  if(keys.length!==rows.length)throw Error('Expected '+rows.length+' answers');
  return Object.fromEntries(rows.map(({key,q},i)=>{
    const answer=q.options[letters.indexOf(keys[i])];
    if(!answer)throw Error('Unknown choice '+(i+1));
    return [key,answer];
  }));
}
if(require.main===module){
  if(process.argv[2]==='score'){
    const picked=selections(fs.readFileSync(0,'utf8'));
    const mismatches=rows.filter(({q,key})=>q.answers[0]!==picked[key]).map(x=>x.key);
    console.log({checks:rows.length,mismatches});
    if(mismatches.length)process.exitCode=1;
  }else rows.forEach(({q},i)=>console.log(i+1,q.prompt,q.material,q.options.map((x,n)=>letters[n]+' '+x).join(' / ')));
}
module.exports=()=>selections(fs.readFileSync(path.join(__dirname,'../review/blind-r5.txt'),'utf8'));
