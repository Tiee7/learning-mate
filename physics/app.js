import {reportFor,practical} from './practical.js';
import {mountChallenge,mountScenario} from './workshop.js';
import {chapterProblems} from './applied.js';
import {scenarios} from './transfer.js';
import {mark,extraErrors} from './training.js';
import {books, chapters, code, lessons} from './course.js';
import {levelNames,exercises} from './assessments.js';
import {editions, editionIds, authority} from './sources.js';
import {drills,lessonProgress,exams,questions,storageKey,readState,record,chapterProgress,mistakes,parseRoute,link} from './training.js';
import {mountLab} from './labs.js';
import {mountInvestigation} from './investigations.js';
import {mountOptics} from './optics.js';
import {mountDensity} from './density.js';
import {mountMechanics} from './mechanics.js';
import {mountElectricity} from './electricity.js';
import {mountThermal} from './thermal.js';

const $ = s=>document.querySelector(s);
const main=$('#main'), library=$('#library'), find=$('#find');
const modes={lab:'动手探索',notes:'讲解例题',practice:'五级变式',exam:'单元通关'};
const plain = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const align = n=>String(n).padStart(2,'0');
const narrow=matchMedia('(max-width: 880px)');
let stored=null, persistent=true, dispose, drawer=false;
try {stored=localStorage.getItem(storageKey);} catch { persistent=false; }
const state = readState(stored);
let current,mode,chapter,ci;

function save(){
  try {localStorage.setItem(storageKey,JSON.stringify(state));}
  catch {persistent=false;}
}
function toggleLibrary(open){
  const wasOpen=drawer;
  drawer=open&&narrow.matches;
  library.classList.toggle('open',drawer);
  document.body.classList.toggle('locked',drawer);
  $('#scrim').hidden=!drawer;
  $('#browse').setAttribute('aria-expanded',String(drawer));
  main.inert=drawer;
  $('.mast').inert=drawer;
  if(drawer) $('#close').focus();
  else if(wasOpen&&narrow.matches) $('#browse').focus();
}
$('#browse').onclick=()=>toggleLibrary(true);
$('#close').onclick=$('#scrim').onclick=()=>toggleLibrary(false);
narrow.addEventListener('change',()=>toggleLibrary(false));
document.addEventListener('keydown',e=>{
  if(drawer&&e.key==='Escape') toggleLibrary(false);
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();
    if(narrow.matches) toggleLibrary(true);
    find.focus();
  }
});
function bookMenu(){
  const html=books.map((name,k)=>`<a href="${link(lessons.find(l=>l.book===k).id)}" ${k===current.book?'aria-current="true"':''}>${name}</a>`).join('');
  document.querySelectorAll('.books').forEach(el=>el.innerHTML=html);
}
const pending=()=>mistakes(state).length+extraErrors(state).length;
function progress(){
  const passed=chapters.filter((_,i)=>chapterProgress(state,i).passed).length;
  $('#counter').textContent=passed+' / 23 单元';
  $('#progress').value=passed;
  $('#errors').href=link(current.id,'mistakes');
  $('#errors').textContent='错题本 '+pending();
  document.querySelectorAll('[data-lesson]').forEach(el=>{
    const done=lessonProgress(state,Number(el.dataset.lesson));
    el.textContent=done===5?'✓':done?done+'/5':'';
  });
  const ct=$('#unit-count');
  if(ct){
    const p=chapterProgress(state,ci);
    ct.textContent=p.passed?'已通关':'综合 '+p.levels+'/5 · 通关 '+p.exam+'/'+chapter.lessons.length;
    ct.classList.toggle('passed',p.passed);
  }
  document.querySelectorAll('[data-chapter]').forEach(el=>{
    const i=Number(el.dataset.chapter);
    el.textContent=chapterProgress(state,i).passed?'✓':chapters[i].lessons.length+' 课';
  });
}
function catalog(scroll=false){
  const q=find.value.trim().toLowerCase();
  const matches=lessons.filter(l=>q?
    [l.code,l.title,l.question,l.locator,l.lesson,l.materials,l.standard].some(v=>v.toLowerCase().includes(q))
      :l.book===current.book);
  $('#catalog').innerHTML=chapters.map((c,i)=>{
    const subset=matches.filter(l=>l.chapter===c.number);
    if(!subset.length) return '';
    return `<details ${q||i===ci?'open':''}><summary>
      <span class="num">${c.book===3?'＋':align(c.number)}</span>
      <span>${c.title}</span><span class="cc" data-chapter="${i}"></span></summary>
      ${subset.map(l=>`<a class="lesson-link" href="${link(l.id)}" ${l.id===current.id?'aria-current="page"':''}>
        <span>${q?books[l.book]+' ':''}${c.book===3?'S':c.number}.${l.section}</span>${l.title}<small data-lesson="${l.id}"></small></a>`).join('')}</details>`;
  }).join('') || '<p class="none">没有匹配的课。可以试试“浮力”或“EPP042”。</p>';
  progress();
  if(scroll){
    const selected=$('#catalog [aria-current]');
    if(selected) $('#catalog').scrollTop=Math.max(0,selected.offsetTop-100);
  }
}
find.addEventListener('input',()=>catalog());
find.addEventListener('keydown',e=>{
  if(e.key==='Enter' && !e.isComposing) {
    e.preventDefault();
    $('#catalog a')?.click();
  }
});
library.addEventListener('click',e=>{
  if(e.target.closest('a')){
    find.value='';
    if(drawer) toggleLibrary(false);
    if(e.target.closest('a').hash===location.hash) catalog(true);
  }
});
$('.skip').onclick=e=>{e.preventDefault();main.focus();};
const toLesson=(id,label)=>`<a href="${link(id)}">${label??lessons[id-1].title}</a>`;
function topic(){
  return `<div class="topic">
    <div class="line"><span>${current.locator}</span><span class="sep">/</span><span>${current.code}</span>
      <span id="unit-count"></span></div>
    <h1>${current.question}</h1>
    <nav class="modes" aria-label="学习环节">${Object.entries(modes).map(([k,v])=>
      `<a href="${link(current.id,k)}" ${(mode==='unit'?'practice':mode)===k?'aria-current="page"':''}>${v}</a>`).join('')}</nav>
  </div>`;
}
function nextLesson(){
  const next=lessons[current.id];
  return `<nav class="turn" aria-label="相邻课程">
  ${current.id>1?toLesson(current.id-1,'← 上一课'):''}
  ${next?toLesson(next.id,'<span>下一课　'+next.code+' →</span><b>'+next.question+'</b>'):
    `<a href="${link(current.id,'mistakes')}"><span>全程复盘 →</span><b>再做错题，复核数据与结论</b></a>`}</nav>`;
}
function references(){
  return `<details class="source"><summary>教材与课标依据</summary>
    ${editionIds(current.book).map(k=>`<p><a href="${editions[k].source}">${editions[k].label}</a> · <a href="${editions[k].verify}">目录对照</a>。${editions[k].note}</p>`).join('')}
    <p>课标对应 <a href="${authority.standard}">2022 年版</a> ${current.standard}。题目、数据和模拟均为原创。<a href="${location.protocol==='file:'?'https://github.com/Tiee7/learning-mate/blob/edu/20261231-physics/physics/EVIDENCE.md':'EVIDENCE.md'}">核验范围</a></p></details>`;
}
function questionCard(q,kind){
  const answers=Math.random()<.5?[q.right,q.wrong]:[q.wrong,q.right];
  const saved=state.answers[q.key];
  return `<section class="quiz" data-task="${q.key}">
    <div class="q-tag">${kind}<span class="result-tag">${saved?.correct?'已答对':saved?'待订正':''}</span></div>
    <h3>${plain(q.question)}</h3>
    <div class="options">${answers.map((answer,i)=>`<button data-ans><span>${i===0?'A':'B'}</span><b>${plain(answer)}</b></button>`).join('')}</div>
    <div class="explain" role="status"></div></section>`;
}
function connections(){
  const forward=lessons.filter(l=>l.prereqs.includes(current.id));
  const related=id=>toLesson(id,'<span>'+code(id)+'</span>'+lessons[id-1].title);
  return `<section class="paper mini path">
    <h2>知识关联</h2>
    <p>先修课</p>
    ${current.prereqs.length?current.prereqs.map(related).join(''):'小数运算、单位换算'}
    ${forward.length?`<details><summary>用到本课的后续任务 · ${forward.length}</summary>
      ${forward.map(l=>related(l.id)).join('')}</details>`:''}
  </section>`;
}
function diagnosis(){
  return `<aside class="side">
    <details class="paper mini preflight" ${matchMedia('(min-width:1151px)').matches?'open':''}>
      <summary>课前一问 · ${chapter.title}</summary>
      ${questionCard(exercises[ci][0],'前置诊断')}
    </details>
    <div class="mini learn"><h2>本课要点</h2><p>${current.lesson}</p>
    <a href="${link(current.id,'notes')}">查看例题与易错点 →</a></div>
    ${connections()}
    </aside>`;
}
function evidenceCheck(){
  return reportFor(current).map(tag=>{
    const [name,raw,probe,argument]=practical[tag];
    return `<div class="work-evidence">
      <p class="kicker">实验记录 · 2022 年版 ${tag}</p><h2>${name}</h2>
      <p>${raw}</p>
      <h3>${probe}</h3><details class="worked"><summary>对照解释</summary><p>${argument}</p></details>
      <small>本页只供仿真预习。实物操作、原始数据与误差说明由教师现场验收。</small>
    </div>`;
  }).join('');
}
function notes(){
  return `<section class="paper notes">
    <p class="kicker">从观察到解释</p><h2>${current.title}</h2><p>${current.lesson}</p>
    <div class="condition"><b>留意条件</b><p>${current.boundary}</p></div>
    <h2>用一道题验证</h2><p>${current.example}</p>
    <details class="worked"><summary>展开解法</summary><p>${current.solution}</p></details>
    <p class="kicker">观察证据</p><p>${current.materials}。</p>${evidenceCheck()}
    <div class="actions">${toLesson(current.id,'返回实验')}<a class="solid" href="${link(current.id,'practice')}">开始五级变式 →</a></div></section>`;
}
function checklist(){
  const practice=mode!=='exam',local=mode==='practice';
  const items=local?drills[current.id-1]:practice?exercises[ci].slice(1):exams[ci];
  return `<div class="paper assessment">
    ${practice?`<nav class="scope" aria-label="变式范围">
      <a href="${link(current.id,'practice')}" ${local?'aria-current="page"':''}>本课五级</a>
      <a href="${link(current.id,'unit')}" ${!local?'aria-current="page"':''}>单元综合</a></nav>`:''}
    <h2>${local?current.title:chapter.title} · ${practice?'五级变式':'单元通关'}</h2>
    <p>${practice?'从基础辨认到新情境。每题可多次尝试，错题会进入错题本。':'每节一道独立判断题。答对单元综合五题和所有通关题后即可通关。本课五级可独立练习。'}</p>
    ${items.map((q,i)=>questionCard(q,practice?'第 '+(i+1)+' 级 · '+levelNames[q.level]:'第 '+(i+1)+' 题 · '+lessons[q.source-1].title)).join('')}
    <div class="completion" role="status"></div>
  </div>${mode==='exam'?'<section class="paper work-chapter"><h2>计算章测</h2><p>本题独立记录，不影响基础通关。题设数值用于模型计算，先选单位，最后一步按提示四舍五入。保留位数是答题约定。</p><div id="applied"></div><a href="#EPP077/heat">挑战九年级综合实验 →</a></section>':''}`;
}
function finish(){
  const node=$('.completion');
  if(!node) return;
  if(mode==='mistakes'){
    if(!pending()) node.innerHTML='<b>当前没有待订正的题目。</b>'+toLesson(current.id,'返回本课 →');
    else node.textContent='待订正 '+pending()+' 题';
    return;
  }
  if(mode==='practice'){
    const done=lessonProgress(state,current.id);
    node.innerHTML='<b>'+(done===5?'本课五级已通过':'本课 '+done+'/5')+'</b>'+
      '<a href="'+link(current.id,'unit')+'">单元综合 →</a>';
    return;
  }
  const p=chapterProgress(state,ci),next=chapters[ci+1];
  node.innerHTML=p.passed?'<b>本单元已通关</b>'+(next?toLesson(next.lessons[0].id,'进入'+next.title+' →'):'<a href="'+link(current.id,'mistakes')+'">回顾错题 →</a>'):
    '<span>综合 '+p.levels+'/5 · 通关题 '+p.exam+'/'+chapter.lessons.length+'</span>'+
    (mode==='exam'?'<a href="'+link(current.id,'unit')+'">回到综合 →</a>':'<a href="'+link(current.id,'exam')+'">去通关 →</a>');
}
function mistakePage(){
  const items=mistakes(state);
  return `<h1>错题本</h1><div class="paper assessment">
    <p>本次保留你的作答与解析。已订正的题目下次打开不再显示。</p>
    ${extraErrors(state).map(q=>{
      const project=scenarios.find(s=>s.key===q.scenario);
      const target=project?link(project.source,project.key):link(q.source,'exam');
      return '<a class="work-review" href="'+target+'" data-redo="'+q.key+'"><b>'+(project?project.name+' · 第 '+q.level+' 级':'计算章测 · '+q.key)+'</b>　'+q.question+' →</a>';
    }).join('')}
    ${items.map(q=>questionCard(q,code(q.source)+' · '+lessons[q.source-1].title+' · 错过 '+state.answers[q.key].errors+' 次')).join('')}
    <div class="completion" role="status"></div></div>`;
}
let retryKey;
main.addEventListener('click',e=>{
  if(e.target.closest('[data-redo]')) retryKey=e.target.closest('[data-redo]').dataset.redo;
  const button=e.target.closest('[data-ans]');
  if(!button) return;
  const task=button.closest('[data-task]');
  const q=questions.get(task.dataset.task);
  const success=record(state,q.key,button.querySelector('b').textContent);
  for(const item of task.querySelectorAll('button')) {
    item.className=item===button?(success?'yes':'no'):'';
    item.setAttribute('aria-pressed',String(item===button));
  }
  task.querySelector('.result-tag').textContent=success?'已答对':'待订正';
  const response=task.querySelector('.explain');
  response.className='explain '+(success?'good':'retry');
  response.innerHTML='<b>'+(success?'回答正确。':'检查一下。')+'</b>'+plain(q.reason)+
    (success?'':'<div>'+toLesson(q.source,'回看 '+code(q.source)+' 实验 →')+'</div>');
  save();progress();finish();
});
function mount(host,id){
  if(id<=6) return mountLab(host,id);
  if(id<=14||id===93) return mountInvestigation(host,id);
  if(id<=24) return mountOptics(host,id);
  if(id<=28||id===94) return mountDensity(host,id);
  if(id<=52) return mountMechanics(host,id);
  if(id<=59||id===95) return mountThermal(host,id);
  return mountElectricity(host,id);
}
const wide=matchMedia('(min-width:1151px)');
wide.addEventListener('change',()=>{ if($('.preflight')) $('.preflight').open=wide.matches; });
function checked(q,ok){
  mark(state,q.key,ok);
  save();progress();
}
function render(){
  dispose?.();dispose=null;
  ({current,mode}=parseRoute(location.hash,state.last));
  const project=scenarios.find(s=>s.key===mode);
  if(project) current=lessons[project.source-1];
  state.last=current.id;
  save();
  ci=current.chapter-1;
  chapter=chapters[ci];
  document.title=(mode==='mistakes'?'错题本':project?.name??current.title)+' · 物理实验室';
  const lab=mode==='lab';
  const primary=lab?'<section id="model" class="paper" aria-label="本课模拟"></section>':mode==='notes'?notes():checklist();
  main.innerHTML=(project?'<div id="project"></div>':mode==='mistakes'?mistakePage():topic()+
    `<div class="columns"><div class="primary">${primary}${nextLesson()}${references()}</div>${diagnosis()}</div>`)+
    `<footer>${persistent?'答题记录只保存在当前浏览器，实验参数在切换时重置。':'当前无法写入本地存储，答题记录仅在本次打开期间保留。'}模拟实验不能替代实物操作。</footer>`;
  if(project) dispose=mountScenario($('#project'),project,state,checked);
  if(mode==='exam') mountChallenge($('#applied'),chapterProblems[ci],state,checked);
  if(lab) dispose=mount($('#model'),current.id);
  find.value='';bookMenu();catalog(true);finish();
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
  if(retryKey) main.querySelector('[data-work="'+retryKey+'"]')?.focus();
  retryKey=null;
}
window.addEventListener('hashchange',render);
render();
