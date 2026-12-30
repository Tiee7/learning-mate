'use strict';
// Classroom ordering constraints are local to the stated task. Independent steps may commute.
window.seminarRules=(()=>{
 const kinds={'是':'直接支持','否':'与材料冲突','缺':'信息不足'};
 const reviewLabels=['教材位置与版本','证据与推断','法条与程序','合理的不同答案','迁移题与评价标准'];
 const states=['待核对','需调整','已对照'];
 function verdict(c,level,answer){
   const result=(ok,headline,lines=[])=>({ok,headline,lines});
   const incomplete=t=>result(false,t);
   if(level===0){
     if(answer.length!==3||answer.some(v=>!Object.hasOwn(kinds,v)))return incomplete('请为三项说法分别选择判断。');
     const lines=c.claims.map(([,key,reason],i)=>`${i+1} · ${key===answer[i]?'相符':'请复查'}　${kinds[key]}。${reason}`);
     const ok=answer.every((v,i)=>v===c.claims[i][1]);
     return result(ok,ok?'三项判断都有依据':'区分已有反证和缺少信息',lines);
   }
   if(level===1){
     if(!answer.length)return incomplete('请选择能共同支持这一判断的材料。');
     const expected=[...c.proof[1]];
     const missing=expected.filter(k=>!answer.includes(k));
     const extra=answer.filter(k=>!expected.includes(k));
     const ok=!missing.length&&!extra.length&&answer.length===expected.length;
     const issues=[missing.length?'缺少'+missing.join('、'):'',extra.length?'可去掉'+extra.join('、'):''].filter(Boolean);
     return result(ok,ok?'证据足够且没有多选':'再检查证据范围',[...issues,c.proof[2]]);
   }
   if(level===2){
     if(!answer.length)return incomplete('请选至少一种做法。可以只选其中一条可行路径。');
     if(answer.some(i=>!Number.isInteger(i)||!c.routes[i]))return incomplete('请检查选择。');
     const ok=answer.every(i=>c.routes[i][1]==='可');
     const lines=answer.map(i=>`${c.routes[i][1]==='可'?'可行':'需改'}　${c.routes[i][2]}`);
     if(ok)c.routes.forEach(([action,valid],i)=>{
       if(valid==='可'&&!answer.includes(i))lines.push('另一条可行路径　'+action+'。');
     });
     return result(ok,ok?'所选做法可行，允许不同路径':'有一条做法超出条件，请单独检查',lines);
   }
   if(level===3){
     if(answer.length!==4||new Set(answer).size!==4||answer.some(n=>![1,2,3,4].includes(n)))return incomplete('请将四个步骤全部放入流程。');
     const broken=c.edges.filter(([a,b])=>answer.indexOf(+a)>answer.indexOf(+b));
     return result(!broken.length,broken.length?'有步骤缺少前提':'这一顺序满足任务条件',[
       ...broken.map(([a,b])=>`应先“${c.steps[a-1]}”，再“${c.steps[b-1]}”。`),c.orderNote
     ]);
   }
   throw new RangeError('开放回答不自动评分');
 }
 function validLog(data,ids,revision){
   if(!data||data.revision!==revision||!Array.isArray(data.rows)||data.rows.length!==ids.length)return false;
   return data.rows.every((row,i)=>Array.isArray(row)&&row[0]===ids[i]&&row.length===reviewLabels.length+1&&row.slice(1).every(s=>states.includes(s)));
 }
 return {kinds,verdict,reviewLabels,states,validLog};
})();
