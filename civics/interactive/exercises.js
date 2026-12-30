'use strict';
// Source order describes meaning. Buttons carry display positions only.
window.civicsPractice=(()=>{
  function shuffle(items,random=Math.random){
    const copy=[...items];
    for(let i=copy.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function task(x,level){
    const c=x.card;
    if(level===0)return {
      title:'哪项能从给出的材料直接确认？',options:[c.fact,c.assumption],
      why:`材料只支持“${c.fact}”。“${c.assumption}”缺少材料支持，不能当作本题已知事实`,
      name:'混淆事实与推测'
    };
    if(level===1)return {
      title:'结合材料和本课知识，哪种判断更有依据？',options:[c.inference,c.unsound],
      why:`${x.rule}。据此可判断“${c.inference}”。要避免“${c.unsound}”这一误解`,
      name:'判断依据不当'
    };
    if(level===2)return {
      title:c.challenge,options:[c.correct,c.mistake],why:c.why,name:'新条件下的判断失误'
    };
    throw new RangeError('选择题级别无效');
  }
  function writing(x,level){
    if(level===3)return {
      title:`有人主张“${x.trap}”。如何结合材料回应？`,
      judgment:'找出主张忽略的事实或条件，说明会造成什么误判。',
      support:'用一条原则或反例解释，再给出更恰当的做法。',
      model:`先核实“${x.card.fact}”。${x.rule}。本例可以考虑“${x.action}”。`,
      criteria:['指出了主张中的问题','引用题中具体信息并说明关联','给出有依据的修正或反例']
    };
    return {
      title:x.transfer,
      judgment:'结合新条件写出判断或做法，并说明理由。',
      support:'追问　'+x.card.probe,
      model:x.key+'。<br><br><strong>追问参考</strong>　'+x.card.explanation+'。',
      criteria:['回应迁移题的新情况','用适用原则或证据说明理由','另行回答追问，说明关键条件怎样影响结论']
    };
  }
  function validPair(first,second){
    const normalize=s=>s.match(/[\p{L}\p{N}]/gu)?.join('')||'';
    const a=normalize(first),b=normalize(second);
    return a.length>=8&&b.length>=8&&a!==b;
  }
  function sample(lessons,scope,count,random=Math.random){
    // The all-books draw intentionally excludes the provisional edition and capstones.
    const pool=lessons.filter(x=>scope==='main'?x.n<=133:scope==='project'?x.n>147:x.n<=147&&x.book===scope);
    return shuffle(pool,random).slice(0,count).map(x=>({x,order:shuffle([0,1],random)}));
  }
  return {shuffle,task,writing,validPair,sample};
})();
