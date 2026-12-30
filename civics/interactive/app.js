'use strict';
const {lessons,chapters,sources}=window.CIVICS;
const $=id=>document.getElementById(id);
const key='learning-mate.civics.v2';
const {shuffle,task,writing,validPair}=window.civicsPractice;
const stages=['先诊断','看案例','五级练习','章节测验'];
const levels=['分清事实与推断','选择判断依据','变换条件独立判断','回应不同意见','换个情境再判断'];
const books=['七上','七下','八上','八下','九上','九下'];
const blank=()=>({passed:{},miss:{},exams:{},last:1});
let record=blank(),persist=true;
try{
 const data=JSON.parse(localStorage.getItem(key));
 if(data&&['passed','miss','exams'].every(k=>data[k]&&typeof data[k]==='object'&&!Array.isArray(data[k]))){
   record=data;
 }else if(!data){
   const previous=JSON.parse(localStorage.getItem('learning-mate.civics.v1'));
   if(previous&&Number.isInteger(previous.last)&&lessons[previous.last-1]){
     record.last=previous.last;
     $('storage').textContent='已回到旧版学习位置。题目已更新，本版单独记录进度，旧记录仍保留。';
   }
 }
}catch{persist=false;}
function save(){
 try{localStorage.setItem(key,JSON.stringify(record));}
 catch{persist=false;}
 if(!persist)$('storage').textContent='浏览器未允许保存，本页进度可能在关闭后丢失';
}
const safe=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const lesson=n=>lessons[n-1];
const levelMark=(x,i)=>!!record.passed[x.id+'-'+i];
const completed=x=>levels.every((_,i)=>levelMark(x,i));
const chapterItems=x=>lessons.slice(chapters[x.ch].start-1,chapters[x.ch].start-1+chapters[x.ch].count);
const pending=x=>levels.findIndex((_,i)=>!levelMark(x,i));
const wrong=x=>Object.keys(record.miss).some(k=>k.startsWith(x.id+'-'));
const go=(x,text=x.title)=>`<a href="#${x.id}">${text}</a>`;
const button=(act,text,cls='',extra='')=>`<button type="button" class="${cls}" data-go="${act}" ${extra}>${text}</button>`;
let current,book,step,level,pick,demo,draft,detail,shown,checked,order;
function resetExercise(){
 pick=null;demo=0;draft=detail='';shown=false;checked=[];order=shuffle([0,1]);
}
function openStep(i,j=0){
 step=i;level=j;resetExercise();
 render();
 const nav=$('stages');
 if(nav.getBoundingClientRect().top<0)nav.scrollIntoView({block:'start'});
 $('workspace').setAttribute('tabindex','-1');
 $('workspace').focus({preventScroll:true});
}
function library(){
 $('books').innerHTML=books.map(b=>button('book-'+b,b==='九下'?'九下·旧':b,'',`aria-pressed="${book===b}"`)).join('');
 const q=$('query').value.trim().toLowerCase();
 const misses=$('missed').checked;
 let prev=-1,html='';
 for(const x of lessons){
   if(misses&&!wrong(x))continue;
   if(!q&&!misses&&x.book!==book)continue;
   if(q&&!`${x.id} ${x.title} ${x.map} ${x.hook} ${x.rule} ${x.batch}`.toLowerCase().includes(q))continue;
   const c=chapters[x.ch];
   if(prev!==x.ch){
      html+=`<h3>${x.book} · ${x.n>147?'实践':c.chapterNo} ${c.name} ${record.exams[x.ch]?'✓':''}</h3>`;
      prev=x.ch;
   }
   html+=`<a href="#${x.id}" ${current===x?'aria-current="page"':''}><small>${x.id.slice(3)} ${wrong(x)?'待改':completed(x)?'✓':''}</small>${x.focus}${window.civicsLabs.has(x.n)?' · 动手':''}</a>`;
 }
 $('contents').innerHTML=html||'<p class="sub">没有符合条件的课。可清除筛选或切换册次。</p>';
 $('overall').textContent=`练完 ${lessons.filter(completed).length}/150 · 过关 ${Object.keys(record.exams).length}/68`;
}
function loadLesson(){
 const requested=lessons.find(x=>x.id===location.hash.slice(1));
 current=requested||lesson(record.last)||lesson(1);
 record.last=current.n;book=current.book;save();
 step=0;level=0;resetExercise();toggleLibrary(false);
 $('query').value='';$('missed').checked=false;
 render();window.scrollTo(0,0);
 const active=$('contents').querySelector('[aria-current]');
 if(active)$('library').scrollTop=Math.max(0,active.offsetTop-$('library').querySelector('.tools').offsetHeight-60);
}
function toggleLibrary(open){
 $('library').classList.toggle('open',open);
 $('browse').setAttribute('aria-expanded',String(open));
 $('browse').textContent=open?'返回':'选课';
 if(open){window.scrollTo(0,0);$('query').focus();}
}
function heading(x){
 const c=chapters[x.ch];
 document.title=x.title+' · 道德与法治';
 $('heading').innerHTML=`<div class="hero"><div class="sub">${x.n>147?'跨册实践 · 自编':x.book+' · '+c.unit+' / 第'+c.chapterNo+'课 '+c.name}</div>
 <h1>${x.hook}</h1><div class="sub"><strong>${x.title}</strong>　${x.id} · ${x.batch}</div></div>`+
 (x.n>133&&x.n<=147?'<div class="warn">九下沿用 2018 年版，供过渡复习。修订版目录待核。</div>':'');
 $('stages').innerHTML=stages.map((t,i)=>button('step-'+i,t,'',`aria-pressed="${step===i}"`)).join('');
}
function sourceList(refs){
 return `<ul>${refs.map(k=>`<li><a target="_blank" rel="noopener noreferrer" href="${safe(sources[k][1])}">${safe(sources[k][0])}</a></li>`).join('')}</ul>`;
}
function knowledge(x){
 const prev=x.pre?lesson(x.pre):null,nxt=lesson(x.n+1);
 const misses=Object.entries(record.miss).filter(([k])=>k.startsWith(x.id+'-'));
 const panel=window.CIVICS.seminars.find(s=>s.n===x.n);
 const taskPanel=panel?`<a class="seminarLink" href="seminar.html#${x.id}">案例研讨 · ${panel.title} →</a>`:'';
 const topic=`<details><summary>知识联系与依据</summary>
 ${x.alias?`<div class='warn'>${x.alias}</div>`:''}<p>${x.map}</p><p>${x.version}</p>
 <p>建议先学　${prev?go(prev,prev.id+' '+prev.focus):'小学集体活动经验'}</p>
 <p>本章　${chapterItems(x).map(y=>go(y,y.focus)).join(' · ')}</p>
 <p>第四学段 · ${x.theme}。2022 年版印刷页 ${x.pages}，2025 修订差异待复核。${x.article?'宪法定位 '+x.article+'。':''}</p>
 ${x.updates.map(u=>`<p><strong>2025 年修订线索 · ${u.title}</strong><br>${u.note}<br><small>教研对照资料第 ${u.page} 页，修订原件待核。</small></p>`).join('')}
 <p class="sub">教材目录与现行依据分列。法律快照为 2026-12-31，实际适用须核实时间、主体和情节。</p>
 ${sourceList(x.refs)}</details>`;
 const next=nxt?`<div class="next"><div><small>下一课 ${nxt.n===134?'· 九下旧版过渡':nxt.n===148?'· 自编实践':''}</small>${go(nxt,nxt.id+' '+nxt.title)}<div class="sub">${nxt.hook}</div></div></div>`:
 '<div class="next">研习到此收束。回到选课目录，检查待订正的判断。</div>';
 $('study').innerHTML=(misses.length?`<details open><summary>本课待订正 · ${misses.length}</summary>${misses.map(([k,name])=>button('fix-'+k.split('-')[1],safe(name))).join(' ')}</details>`:'')+taskPanel+topic+next;
}
// Each answer carries its own meaning. The order can change without changing correctness.
function question(x){
 const c=chapters[x.ch];
 if(step===0){
   const prior=lesson(x.pre);
   if(!prior)return {title:'小组临时缺少一名记录员，怎样做比较负责？',options:['核对自己的时间后再承诺','先答应，等任务开始再说'],why:'参与集体需要衡量承担任务的条件',name:'承担之前先判断条件'};
   return {title:prior.scene+'。哪种判断更恰当？',options:[prior.action,prior.error],why:prior.rule,name:'前置 · '+prior.focus};
 }
 if(step===3)return {title:c.prompt,options:[c.ok,c.bad],why:c.because,name:'章测 · '+c.name};

 return task(x,level);
}
function questionHTML(x){
 const q=question(x),finished=pick!==null,ok=pick===0;
 const after=step===0?button('step-1','进入案例','primary'):step===3?
  (lesson(chapters[x.ch].start+chapters[x.ch].count)?go(lesson(chapters[x.ch].start+chapters[x.ch].count),'下一章 →'):'已完成综合实践'):
  (completed(x)?button('step-3','进入章节测验','primary'):button('level-'+pending(x),'继续未完成的练习','primary'));
 const options=order.map((id,i)=>button('answer-'+i,`<b>${'ABCD'[i]}</b><span>${q.options[id]}</span>`,
   pick===id?(ok?'picked':'wrong'):'',finished?'disabled':'')).join('');
 const response=finished?`<div role="status" class="${ok?'feedback':'warn'}"><h3>${ok?(step===3?'本章通关':'判断成立'):'再想一步 · '+q.name}</h3>${q.why}。
  ${step===3?`<details class="exam-sources"><summary>查阅章测依据</summary>${sourceList(chapters[x.ch].refs)}</details>`:''}
  ${!ok&&step===0&&x.pre?go(lesson(x.pre),'回看前置内容'):''}</div><div class="row">${ok?after:button('retry','重新判断','primary')+(step===0?button('step-1','先看案例'):'')}</div>`:'';
 return `<h2>${q.title}</h2><div class="options">${options}</div>${response}`;
}
function demoHTML(x){
 const data=[
 ['已知材料',x.scene,'只使用给定信息。还有哪些细节没有交代？'],
 ['观点检验',x.trap,'这是待反驳的看法。依据是“'+x.rule+'”。'],
 ['方案对照',x.action,'另一种提议是“'+x.error+'”。回到原材料，说明它为什么不够恰当。']];
 return `<div class="eyebrow">案例推演 · ${x.focus}</div>
 <h2>${x.scene}。</h2>
 <div class="row">${data.map(([label],i)=>button('demo-'+i,label,'',`aria-pressed="${demo===i}"`)).join('')}</div>
 <div class="${demo===1?'warn':'case'}" aria-live="polite"><h3>${demo?data[demo][1]:'先找事实，再下判断'}</h3>${data[demo][2]}</div>
 <p><em>核心知识</em>　${x.rule}。</p>${renderLab(x.n)}
 <div class="row">${demo<2?button('demo-'+(demo+1),demo?'比较方案':'检验一种观点','primary'):button('step-2','开始五级练习','primary')}</div>`;
}
function freeHTML(x){
 const q=writing(x,level);
 const field=(id,label,value)=>`<label for="${id}">${label}</label>
 <textarea id="${id}" rows="3" maxlength="500" ${shown?'readonly':''}>${safe(value)}</textarea>`;
 return `<h2>${q.title}</h2>
 <p class="sub">每栏至少 8 个字，分别写下两点。不要填写个人信息。</p>
 ${field('reason',q.judgment,draft)}
 ${field('detail',q.support,detail)}
 ${shown?`<div class="feedback"><h3>参考思路 · 可有其他合理答案</h3>${q.model}</div>
 <p class="sub">系统不会判读内容。做法和表达可以不同，事实、权限与适用条件仍要核实。</p>
 <details class="contrast"><summary>我的思路不同，怎样核对？</summary>
 <p>换一种做法时，说明它怎样回应题中条件。若你的判断与示例相反，请指出改变了哪个前提，或提供反例。</p>
 <p>${level===3?'重点检查是否把“'+x.card.assumption+'”当成事实。':'再用这条原则复查你的理由。'+x.rule+'。'}</p>
 <p>${x.article?'可查宪法'+x.article+'。':''}若材料不足，可以写出尚缺的证据和下一步核实办法。仍有分歧时，可带两种思路请老师核对。</p>
 </details>
 ${q.criteria.map((s,i)=>`<label class="toggle"><input type="checkbox" data-check="${i}" ${checked[i]?'checked':''}>${s}</label>`).join('')}
 <div class="row">${button('assess','确认自评','primary')+button('edit','再修改')}</div>`:button('reveal','对照参考思路','primary')}
 <div id="notice" class="red" role="status"></div>`;
}
function practiceHTML(x){
 return `<div class="steps">${levels.map((_,i)=>button('level-'+i,`${i+1}${levelMark(x,i)?' ✓':''}`,'',`aria-label="第${i+1}级 ${levels[i]}" aria-pressed="${i===level}"`)).join('')}</div>
 <div class="eyebrow">第 ${level+1} 级 · ${levels[level]}</div>
 ${level!==2?`<div class="case"><em>原情境</em>　${x.scene}。</div>`:''}
 ${level<3?questionHTML(x):freeHTML(x)}`;
}
function examHTML(x){
 const leftovers=chapterItems(x).filter(y=>!completed(y));
 return `<div class="eyebrow">${chapters[x.ch].name} · 独立情境</div>`+
 (leftovers.length?`<h2>先完成本章各节五级练习</h2><p>前置诊断仅供复习，不计入通关。每节含三道客观判断与两道开放自评。先补齐以下课时，再做通关题。</p>${leftovers.map(y=>`<div class="row">${button('resume-'+y.n,y.focus+' · '+levels.filter((_,i)=>levelMark(y,i)).length+'/5')}</div>`).join('')}`:questionHTML(x));
}
function render(){
 const x=current;
 library();heading(x);knowledge(x);
 $('workspace').innerHTML=step===0?`<div class="eyebrow">前置诊断 · ${x.pre?lesson(x.pre).focus:'集体活动经验'}</div>${questionHTML(x)}`:
 step===1?demoHTML(x):step===2?practiceHTML(x):examHTML(x);
 updateLab(x.n);
}
function evaluate(success,name){
 const tag=step===0?'pre':step===3?'exam':level;
 const token=current.id+'-'+tag;
 if(success){
   delete record.miss[token];
   if(step===2)record.passed[token]=true;
   if(step===3){
     record.exams[current.ch]=true;
     for(const x of chapterItems(current)) delete record.miss[x.id+'-exam'];
   }
 }else{
   record.miss[token]=name;
   if(step===2)delete record.passed[token];
   if(step!==0)delete record.exams[current.ch];
 }
 save();
}
function navigate(x,practice=false){
 if(location.hash!=='#'+x.id)history.pushState(null,'','#'+x.id);
 loadLesson();
 if(practice)openStep(2,Math.max(0,levels.findIndex((_,i)=>!levelMark(x,i))));
}
document.addEventListener('click',event=>{
 const a=event.target.closest('a[href^="#EPC"]');
 if(a){
   event.preventDefault();
   const x=lessons.find(y=>y.id===a.hash.slice(1));
   if(x)navigate(x);
   return;
 }
 const b=event.target.closest('button[data-go]');
 if(!b||b.disabled)return;
 const [cmd,id]=b.dataset.go.split('-');
 if(cmd==='book'){book=id;$('query').value='';$('missed').checked=false;library();$('library').scrollTop=0;return;}
 if(cmd==='resume'){navigate(lesson(+id),true);return;}
 if(cmd==='step'){openStep(+id,+id===2?Math.max(0,pending(current)):0);return;}
 if(cmd==='level'){openStep(2,+id);return;}
 if(cmd==='fix'){if(id==='pre'||id==='exam')openStep(id==='pre'?0:3);else openStep(2,+id);return;}
 if(cmd==='answer'&&pick===null){
   pick=order[+id];evaluate(pick===0,question(current).name);
 }else if(cmd==='retry'){pick=null;order=shuffle([0,1]);}
 else if(cmd==='demo')demo=+id;
 else if(cmd==='reveal'){
   draft=$('reason').value.trim();
   detail=$('detail').value.trim();
   if(!validPair(draft,detail)){
     $('notice').textContent='请为每栏分别写出至少 8 个文字或数字，两栏不能重复。';return;
   }
   shown=true;
 }else if(cmd==='edit'){shown=false;checked=[];}
 else if(cmd==='assess'){
   if(![0,1,2].every(i=>checked[i])){
     $('notice').textContent='请按实际情况逐项核对，未满足可点击“再修改”。';return;
   }
   evaluate(true,levels[level]);

   if(completed(current)){openStep(3);return;}
   openStep(2,pending(current));return;
 }
 render();
 if(cmd==='answer')$('workspace').querySelector('[role=status]')?.scrollIntoView({block:'nearest'});
 if(cmd==='reveal')$('workspace').querySelector('.feedback')?.scrollIntoView({block:'nearest'});
 if(cmd==='edit')$('reason').focus();
});
$('query').addEventListener('input',library);
$('missed').addEventListener('change',library);
$('browse').onclick=()=>toggleLibrary(!$('library').classList.contains('open'));
$('workspace').addEventListener('change',e=>{if(e.target.hasAttribute('data-lab'))updateLab(current.n);if(e.target.hasAttribute('data-check'))checked[+e.target.dataset.check]=e.target.checked;});
window.addEventListener('hashchange',loadLesson);
loadLesson();
