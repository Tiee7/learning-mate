'use strict';
// 每册一个可改条件的专题。例数仅供课堂比较，不是统计资料。
window.civicsLabs = new Map([
  [2, {
    title:'把三件事排开',note:'周三值日，周五试讲。每个可用时段只能处理一件事，资料须先于提纲。',
    label:'试调每件事所在的日期',
    fields:['借资料','列提纲','模拟试讲'].map(label=>[label,['周一','周二','周三','周四'],3]),
    result:([a,b,c])=>{
      if([a,b,c].includes(2))return '与周三的固定值日冲突。先把不能移动的安排留出来。';
      if(new Set([a,b,c]).size<3)return '有两件事挤进同一个时段。试试把准备工作提前。';
      if(a>b||b>c)return '步骤前后颠倒了。先取得资料，再整理内容，最后留时间检验。';
      return '排得开。周一拿到资料，周二完成提纲，周四演练。若取不到资料，还需提前寻找替代来源。';
    }
  }],
  [48, {
    title:'同一张照片，换一种用途',note:'只讨论可识别的个人特写。这里假设不涉及法定合理使用，未成年人另需核实监护与个人信息保护要求。',
    label:'比较授权和实际用途',
    fields:[['现有约定',['只供本人留念','允许班内纪念册','允许本次公开海报'],0],['准备用于',['班内纪念册','公开宣传海报'],1],['是否拍到个人住址',['没有','拍到了'],0]],
    result:([a,b,c])=>{
      const allowed=a===b+1;
      return (allowed?'题设中的用途相符，仍需确认授权有效、范围与期限。':'现有约定没有覆盖这次使用，先暂停，另行核实授权。')+
       (c?'照片另含私人住址，须处理隐私风险，不能用肖像许可替代。':'没有住址也不代表其他权益都已处理。');
    }
  }],
  [58, {
    title:'停课消息核验台',note:'周二收到一条“明天停课”的截图。改变三个条件，观察能否作为本校安排的依据。',
    label:'逐项核对',fields:[['消息来源',['群聊转述','学校正式通知'],0],['通知日期',['未显示','上周','本周二'],0],['适用范围',['隔壁学校','本校本年级'],0]],
    result:([a,b,c])=>a===0?'继续查原文。转述再多也无法替代正式通知。':b!==2?'核查日期。真实的旧通知不能说明本周安排。':!c?'范围不符。不能把其他学校安排套到本校。':'来源、时间、范围均匹配题设，可依原通知确认安排，转述时保留出处。'
  }],
  [80, {
    title:'修改宪法需要多少票',note:'课堂模拟。假设提议和其他法定程序已满足，全体代表固定为 300 名。调节出席与赞成票。',
    label:'宪法第六十四条 · 只检验表决门槛',
    fields:[['出席人数',[240,270,300],1],['赞成票',[179,180,190,199,200,201,220],2]],
    result:([att,yes],values)=>{
      const [p,v]=values;
      return `全体的三分之二为 200 票。赞成 ${v} 票，${v>=200?'达到表决门槛':'尚差 '+(200-v)+' 票'}。若误以出席 ${p} 人作分母，会算成 ${p*2/3} 票。${p===300?'这里结果碰巧相同，仍应以全体代表为准。':'试着只改变出席人数。'}`;
    }
  }],
  [129, {
    title:'产量上升，质量提高了吗',note:'虚构工厂原来生产 100 件，合格率 90%，每件耗能 2 个单位。对照合格品 90 件、总耗能 200 单位。',
    label:'调节新生产线的条件',
    fields:[['产量（件）',[80,100,150,200],2],['合格率（%）',[60,80,90,100],0],['每件耗能',[1,1.5,2],1]],
    result:(_,values)=>{
      const [qty,rate,power]=values,good=qty*rate/100,total=qty*power;
      const cmp=(n,base)=>n>base?'增加':n===base?'持平':'减少';
      return `合格品 ${good} 件（${cmp(good,90)}），总耗能 ${total} 单位（${cmp(total,200)}）。${power<2&&total>200?'每件耗能下降，总耗能却上升了。':'观察产量和合格品的差异。'}还需关注需求、排放与成本。`;
    }
  }],
  [140, {
    title:'一次合作交付是否稳妥',note:'模拟跨国订单。客户要求 10 天内交货，运输需 3 天。这里暂不计节假日，所有时间均为假设。',
    label:'先核查条件，再做承诺',
    fields:[['生产天数',[5,7,9],1],['产品标准',['尚未核实','已确认符合'],0],['意外延误天数',[0,1,3],0]],
    result:([a,b],values)=>{
      const d=values[0]+3+values[2];
      return `预计 ${d} 天。${!b?'标准待核，即使时间看似足够也应先查验。':d>10?'已超期，需要协商调整交付方案。':d===10?'刚好满足日期，需考虑缺少缓冲的风险。':'时间有余量，还需核实资源和协议条件。'}`;
    }
  }]
]);
function renderLab(n){
 const lab=window.civicsLabs.get(n);
 if(!lab)return '';
 return `<section class="lab"><h3>动手试一试 · ${lab.title}</h3><p>${lab.note}</p><fieldset><legend>${lab.label}</legend><div class="inputs">${lab.fields.map(([label,options,selected],i)=>
   `<label>${label}<select data-lab="${i}">${options.map((o,j)=>`<option value="${j}" ${j===selected?'selected':''}>${o}</option>`).join('')}</select></label>`
 ).join('')}</div></fieldset><output aria-live="polite"></output></section>`;
}
function updateLab(n){
 const lab=window.civicsLabs.get(n),root=document.querySelector('.lab');
 if(!lab||!root)return;
 const indices=[...root.querySelectorAll('select')].map(el=>+el.value);
 root.querySelector('output').textContent=lab.result(indices,indices.map((k,i)=>lab.fields[i][1][k]));
}
