'use strict';
(()=>{
 const {lessons,seminars,sources,seminarRevision}=window.CIVICS;
 const {verdict,kinds,reviewLabels,states,validLog}=window.seminarRules;
 const {shuffle,validPair}=window.civicsPractice;
 const $=id=>document.getElementById(id);
 const steps=['辨事实','选证据','找路径','排步骤','换条件'];
 const marks=['甲','乙','丙'];
 const id=n=>'EPC'+String(n).padStart(3,'0');
 const label=c=>id(c.n)+' · '+c.title;
 const ids=seminars.map(c=>id(c.n));
 const book=n=>lessons.find(x=>x.n===n);
 const pairs=x=>x.map(v=>`<p>${v}</p>`).join('');
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const action=(key,value,caption,cls='')=>`<button type="button" data-op="${key}" data-value="${value}" class="${cls}">${caption}</button>`;
 const focus=el=>{if(el.tagName==='H3')el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});};
 const rows=ids.map(code=>[code,...reviewLabels.map(()=>states[0])]);
 let c,level,teacher=false,answers,results,randomRoutes,randomOrder,reflect,shown,finished;
 const list=vals=>vals.map((v,i)=>`<label class="pick"><input type="checkbox" name="choice" value="${v[0]}"><span>${v[1]}</span></label>`).join('');
 function select(){
   c=seminars.find(x=>id(x.n)===location.hash.slice(1))||seminars[0];
   level=0;answers=[[],[],[],[],['','']];results=[];shown=finished=false;reflect=[];
   randomRoutes=shuffle([0,1,2]);randomOrder=shuffle([1,2,3,4]);
   const x=book(c.n);
   $('selector').value=x.id;
   $('reader').href='index.html#'+x.id;
   $('mapping').textContent=x.id+' · '+x.map;
   $('ask').textContent=c.ask;
   document.title=c.title+' · 案例研讨';
   $('materials').innerHTML=c.materials.map((t,i)=>`<div><strong>材料${marks[i]}</strong><p>${t}</p></div>`).join('');
   $('sources').innerHTML=sourceNotes(c,x);
   $('basis').open=teacher;
   render();
 }
 function link(k){
   const [name,url]=sources[k];
   return `<a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(name)}</a><small class="printURL">${esc(url)}</small>`;
 }
 function sourceNotes(c,x){
   const catalog=x.n===148?[]:x.refs.filter(k=>[x.book,x.book+'1','B','C','90','91','92'].includes(k));
   return `<h3>${x.map}</h3><p>${x.version}。${x.n===148?'此处用自编阅读角任务检验隐私保护。':'以目录和教研材料定位，未逐页核验教材正文。'}</p>
     <p>第四学段 · ${x.theme}。${link('S')}，印刷页 ${x.pages}。2025 修订全文待核。</p>
     ${catalog.length?`<ul>${catalog.map(k=>`<li>${link(k)}</li>`).join('')}</ul>`:''}
     <h3>法律与规章核对</h3>
     ${c.refs.map(([k,article,summary])=>`<div class="citation">${link(k)}<p><strong>${article}</strong>　${summary}</p></div>`).join('')}
     <p class="sub">以上为教学概括。外部原文链接需联网查看。实际适用须重查有效版本、时间、主体和事实。</p>`;
 }
 function sequence(){
   const selected=answers[3];
   return `<p>依次点选步骤。点已选步骤可以撤回，必须符合题中工作要求。</p>
    <div class="sequence">${selected.map((n,i)=>action('remove',n,`<b>${i+1}</b> ${c.steps[n-1]} <small>撤回</small>`)).join('')||'流程尚为空'}</div>
    <div class="pool">${randomOrder.filter(n=>!selected.includes(n)).map(n=>action('take',n,'＋ '+c.steps[n-1])).join('')}</div>
    ${selected.length?action('restart',0,'重新排序'):''}`;
 }
 function written(){
   const labels=['新条件改变了哪一项判断？引用一条材料或规则。','提出可行办法，并说明限制或另一种可能。'];
   return `<h2>${c.change}</h2><p class="sub">每栏至少 8 个文字或数字，不填写真实个人信息。系统只检查填写和自评状态。</p>
     ${labels.map((v,i)=>`<label class="written">${v}<textarea data-slot="${i}" rows="3" maxlength="450" ${shown?'readonly':''}>${esc(answers[4][i])}</textarea></label>`).join('')}
     ${shown?`<section class="feedback"><h3>两种论证角度，可以组合或另提思路</h3>${pairs(c.models)}</section>
      <div class="warn"><h3>必须守住的边界</h3>${c.limit}</div>
      <h3>逐项对照，未确定可留给老师复核</h3>
      ${['指出变化的条件并联系材料','交代适用依据和范围','说明做法的理由、限制或备选方案'].map((v,i)=>`<label class="pick"><input type="checkbox" data-reflect="${i}" ${reflect[i]?'checked':''}>${v}</label>`).join('')}`:''}`;
 }
 function exercise(){
   if(level===0)return `<h2>判断三条说法</h2><p class="sub">材料已明确否定的说法点“与材料冲突”。尚不能确定的点“信息不足”。</p>
    ${c.claims.map(([q],i)=>`<fieldset><legend>${i+1}. ${q}</legend>
     ${Object.entries(kinds).map(([k,name])=>`<label class="radio"><input type="radio" name="claim${i}" value="${k}" ${answers[0][i]===k?'checked':''}>${name}</label>`).join('')}</fieldset>`).join('')}`;
   if(level===1)return `<h2>${c.proof[0]}</h2><p>选能共同完成这个任务的最少材料。</p>`+
    list(marks.map((m,i)=>[m,`材料${m}　${c.materials[i]}`]));
   if(level===2)return `<h2>哪种做法站得住？</h2><p>可以选一条，也可同时指出几条备选路径。逐条判断，无需全部选出。</p>`+
    list(randomRoutes.map(i=>[i,c.routes[i][0]]));
   if(level===3)return '<h2>按课堂任务排出一条合理流程</h2><p>'+c.mission+'</p><p class="sub">有些步骤可以交换。课堂整理顺序与法定先后要求分开判断。</p>'+sequence();
   return written();
 }
 function feedback(){
   const r=results[level];
   $('check').innerHTML=r?`<div class="${r.ok?'feedback':'warn'}"><h3>${r.headline}</h3>${pairs(r.lines)}</div>`:'';
   $('controls').innerHTML=(level?action('level',level-1,'上一级'):'')+
    `<button class="primary" type="submit">${level<4?'检查判断':shown?'记录自评':'对照不同思路'}</button>`+
    (level<4&&r?.ok?action('level',level+1,'下一级 →','primary'):'')+
    (level===4&&shown?action('edit',0,'保留文字再改'):'');
 }
 function render(){
   $('learner').hidden=teacher;$('teacher').hidden=!teacher;
   $('mode').textContent=teacher?'回到练习':'教师核查';
   if(teacher){review();return;}
   $('levels').innerHTML=steps.map((s,i)=>`<button data-op="level" data-value="${i}" aria-pressed="${i===level}"><b>${i+1}${i===4?(finished?' · 已自评':''):(results[i]?.ok?' ✓':'')}</b>${s}</button>`).join('');
   $('problem').innerHTML=exercise();
   $('problem').querySelectorAll('input[name=choice]').forEach(input=>input.checked=answers[level].includes(level===1?input.value:+input.value));
   feedback();receipt();
 }
 function receipt(){
   $('receipt').hidden=!finished;
   if(finished)$('receipt').innerHTML=`<p>本案前四级已核对 ${results.slice(0,4).filter(r=>r?.ok).length}/4 项。第五级已自评，未判定答案正误。</p><p>可回到对应级别补充理由，或换一个案例。</p>`;
 }
 function review(){
   const i=seminars.indexOf(c);
   const notes=c.routes.map(([path,valid,note])=>`<li><strong>${valid==='可'?'可行':'不成立'}</strong>　${path}。${note}</li>`).join('');
   $('teacher').innerHTML=`<div class="row">${action('print',0,'打印本案核查页','primary')}${action('export',0,'导出全部核查记录')}</div>
    <p class="sub">仅保存案例编号与五项核查状态。未导出前，刷新即清空。记录不含学生回答，也不构成签字验收。</p>
    <label class="load">载入本版记录（替换本页核查选择）<input type="file" accept=".json,application/json" id="importLog"></label>
    <p id="logStatus" role="status"></p>
    <h2>核查用参考 · ${label(c)}</h2>
    <h3>一　逐句核实</h3>${pairs(c.claims.map(([q,k,reason])=>q+'　'+kinds[k]+'。'+reason))}
    <h3>二　最小证据组合</h3><p>${c.proof[0]}。材料${c.proof[1]}。${c.proof[2]}</p>
    <h3>三　可接受的不同路径</h3><ul>${notes}</ul>
    <h3>四　顺序与可交换步骤</h3><p>${c.mission}</p><ol>${c.steps.map(s=>`<li>${s}</li>`).join('')}</ol>
    <p>上列顺序是一例。必须满足 ${c.edges.map(([a,b])=>a+' 在 '+b+' 前').join('，')}。${c.orderNote}</p>
    <h3>五　迁移追问</h3><p><strong>${c.change}</strong></p>${pairs(c.models)}<p>${c.limit}</p>
    <p>接受有材料支持、适用条件正确、能比较后果的其他方案。无据断言或错误扩大权限时，请指出应补核的事实或法条再讨论。</p>
    <h3>按学生自评的缺项追问</h3><ol>${c.probes.map(q=>`<li>${q}</li>`).join('')}</ol>
    <h3>教师核查表</h3>
    ${reviewLabels.map((s,j)=>`<label class="reviewLine">${s}<select data-review="${j+1}">${states.map(state=>`<option ${rows[i][j+1]===state?'selected':''}>${state}</option>`).join('')}</select></label>`).join('')}
    <small>题本 ${seminarRevision} · 真实教师验收另行记录</small>
    <div class="paperNote">授课用书印次与页码 ____________________　核对日期 ____________<br>
    待补材料、适用法条或不同答案的理由 _____________________________________</div>`;
 }
 function clearResult(){
   results[level]=null;feedback();receipt();
   $('levels').children[level].querySelector('b').textContent=String(level+1);
 }
 $('solve').oninput=e=>{
   const el=e.target;
   if(el.matches('textarea')){
     answers[4][Number(el.dataset.slot)]=el.value;clearResult();
   }
 };
 $('solve').onchange=e=>{
   const el=e.target;
   // Text inputs are handled on input. Replacing the submit button on blur loses the first click.
   if(el.matches('textarea'))return;
   if(el.hasAttribute('data-reflect')){
     reflect[+el.dataset.reflect]=el.checked;finished=false;$('receipt').hidden=true;
   }else if(level===0){
     const form=new FormData($('solve'));
     answers[level]=[0,1,2].map(i=>form.get('claim'+i));
   }else if(level<3){
     answers[level]=new FormData($('solve')).getAll('choice').map(v=>level===1?v:+v);
   }
   clearResult();
 };
 $('solve').onsubmit=e=>{
   e.preventDefault();
   if(level<4)results[level]=verdict(c,level,answers[level]);
   else if(!shown){
     if(!validPair(...answers[4]))results[4]={ok:false,headline:'每栏请分别写出至少 8 个文字或数字，内容不要重复。',lines:[]};
     else {shown=true;results[4]=null;}
   }else{
     const missing=c.probes.flatMap((q,i)=>reflect[i]?[]:[['材料核对','适用边界','备选方案'][i]+'　'+q]);
     finished=!missing.length;
     results[4]={ok:finished,headline:finished?'已记录自评，仍可请老师复核':'请按实际情况补充或请老师协助',lines:missing};
   }
   render();
   focus(shown&&!results[4]&&level===4?$('problem').querySelector('.feedback h3'):$('check'));
 };
 $('mode').onclick=()=>{teacher=!teacher;$('basis').open=teacher;render();};
 $('selector').innerHTML=seminars.map(item=>`<option value="${id(item.n)}">${label(item)}</option>`).join('');
 $('selector').onchange=()=>location.hash=$('selector').value;
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-op]');if(!b)return;
   const {op,value}=b.dataset;
   if(op==='print'){$('basis').open=true;window.print();return;}
   if(op==='export'){
     const data=JSON.stringify({revision:seminarRevision,rows},null,2);
     const a=document.createElement('a');
     a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
     a.download='civics-review-'+seminarRevision+'.json';a.click();
     setTimeout(()=>URL.revokeObjectURL(a.href),5000);
     $('logStatus').textContent='已请求下载本版核查状态，请妥善保存文件。';return;
   }
   if(op==='level')level=Number(value);
   if(op==='edit'){shown=finished=false;reflect=[];results[4]=null;}
   if(['take','remove','restart'].includes(op)){
     if(op==='take')answers[3].push(+value);
     if(op==='remove')answers[3]=answers[3].filter(v=>v!==+value);
     if(op==='restart')answers[3]=[];
     results[3]=null;
   }
   render();
   if(op==='level')focus($('levels').children[level]);
   else if(op==='edit')$('problem').querySelector('textarea').focus();
   else focus($('problem').querySelector('.pool button')||$('controls').querySelector('[type=submit]'));
 });
 $('teacher').onchange=async e=>{
   const el=e.target;
   if(el.hasAttribute('data-review'))rows[seminars.indexOf(c)][+el.dataset.review]=el.value;
   if(el.id!=='importLog'||!el.files.length)return;
   const file=el.files[0];
   try{
     if(file.size>16000)throw Error();
     const data=JSON.parse(await file.text());
     if(!validLog(data,ids,seminarRevision))throw Error();
     if(!el.isConnected)return;
     rows.splice(0,rows.length,...data.rows);review();
     $('logStatus').textContent='已载入本版 10 个案例的核查状态。';
   }catch{
     if(el.isConnected)$('logStatus').textContent='记录与本版不符或文件格式错误，原有选择已保留。';
   }
 };
 window.addEventListener('hashchange',select);
 select();
})();
