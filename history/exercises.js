'use strict';
function activities(l,course,seed=0){
  const near=l.book.items.filter(x=>x!==l).sort((a,b)=>Math.abs(l.n-a.n)-Math.abs(l.n-b.n));
  const pre=course.get(l.pre), pair=pre||near[0];
  function choice(name,error,prompt,right,wrong,why,material='',multi=false) {
    const answers=Array.isArray(right)?right:[right];
    const distractors=[...new Set(wrong)].filter(x=>!answers.includes(x)).slice(0,multi?2:3);
    const options=[...answers,...distractors];
    // Stable within an attempt. The practice revision changes order without changing the answer.
    let rand=(l.pos+1)*337+name.length*41+seed*13+prompt.length*11;
    for(let j=options.length-1;j>0;j--){
      rand=(rand*16807)%2147483647;
      const k=rand%(j+1);
      [options[j],options[k]]=[options[k],options[j]];
    }
    return {name,error,prompt,options,answers,why,material,multi};
  }
  // Do not ask a learner to choose between overlapping reigns, periods or dates.
  const overlap=[['7A04','7A08'],['7A19','7A20'],['7B10','7B11','7B12','7B13'],
    ['7B15','7B16','7B17','7B18','7B19','7B20','7B21'],['8A12','8A22'],['9A07','9A11']];
  const facts=near.filter(x=>!overlap.some(group=>group.includes(l.id)&&group.includes(x.id))).map(x=>x.date);
  const direct=l.source+' · '+l.material;
  const diagnostic=pre?choice('前置诊断','前置概念','复习《'+pre.title+'》。下列哪项判断有材料支持？',pre.claim,[pre.trap],pre.notes,pre.source+' · '+pre.material):
    choice('前置诊断','证据类型','要判断某处远古遗址是否有人类活动，优先查什么？','有明确出土层位的石器和人类化石',['后人绘制的远古生活场景','题材相近的神话故事'],'遗物出土地层和伴生关系能帮助判断年代与人类活动。');
  const relation=x=>x.source+' → '+x.claim;
  const misread=x=>x.source+' → '+x.trap;
  return [diagnostic,
    choice('一级 · 定时间','年代混淆','给“'+l.event+'”选出相符的课内时间标签。',l.date,facts,l.date+' · '+l.event+'。'+l.notes),
    choice('二级 · 找地点','空间错位','这张学习卡的地点线索在哪里？',l.place,near.filter(x=>Math.hypot(x.lat-l.lat,x.lon-l.lon)>0.8).map(x=>x.place),l.place+' · '+l.event+'。地图标示事件、遗址或材料相关地点。',l.date+' · '+l.event+'。'+l.source),
    choice('三级 · 辨材料','来源错配','为这段转述选择对应的材料。',l.source,near.map(x=>x.source),direct,l.material),
    choice('四级 · 判推论','结论越界','以下哪项结论得到这份材料的支持？',l.claim,[l.trap],direct+' 因此可支持“'+l.claim+'”。',direct),
    choice('五级 · 交叉核对','张冠李戴','选出两组都能成立的“材料 → 推论”。每份材料各选一项。',[relation(l),relation(pair)],[misread(l),misread(pair)],
      relation(l)+'。'+relation(pair)+'。','甲 · '+l.material+'\n乙 · '+pair.material,true),
    choice('单元通关','史实与证据','请为“'+l.event+'”和“'+l.source+'”分别选择一张正确的展签。选两项。',[l.event+' · '+l.date,l.claim],
      [l.event+' · '+facts.find(x=>x!==l.date),l.trap],l.notes+' '+direct,l.material,true)];
}
function correct(task,selected){
  return task.answers.length===new Set(selected).size && task.answers.every(a=>selected.includes(a));
}
if(typeof module!=='undefined')module.exports={activities,correct};
