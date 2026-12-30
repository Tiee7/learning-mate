'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const key='mrcloud.history.study.v1';
const names=['研读史料','时空地图','五级练习','单元通关'];
const bar=(items,selected,text,action)=>items.map((item,i)=>'<button data-'+action+'="'+i+'" aria-current="'+(i===selected)+'">'+esc(text(item,i))+'</button>').join('');
const link=(url,text)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+' ↗</a>';
const button=(act,txt,cls='')=>'<button class="'+cls+'" data-action="'+act+'">'+esc(txt)+'</button>';
const jump=(l,txt,cls='')=>'<button class="'+cls+'" data-jump="'+l.id+'">'+esc(txt)+'</button>';
const flagged=l=>l.book.code==='9B';
const emptyProgress=()=>({revision:2,priorR5:{},done:{},wrong:{},pass:{},pending:{},partial:{}});
let progress=emptyProgress(), writable=true;
try{
  const old=JSON.parse(localStorage.getItem(key));
  if(old?.done&&old?.wrong&&old?.pass){
    progress={...emptyProgress(),...old};
    // Archive credit for replaced questions without changing any other level or unit score.
    if(!old.priorR5){
      for(const id of ['8B03-2-B','8B05-2-B','8B08-2-B','9B18-1','9B18-1-B']){
        if(old.done[id])progress.priorR5[id]=old.done[id];
        delete progress.done[id];
      }
    }
    if(!old.revision){
      // Archive the former label-matching unit exam separately. Keep every practice record.
      progress.legacy={pass:old.pass,wrong:{}};
      progress.pass={};
      for(const id in old.wrong)if(id.endsWith('-6')){
        progress.legacy.wrong[id]=old.wrong[id];
        delete progress.wrong[id];
      }
    }
  }
}catch{writable=false}
let lesson=Course.get(location.hash.slice(1))||Course.get(progress.last)||Course.get('7B01');
const passedThisRun=new Set(), firstMistakes=new Map();
let variation=0;
const slot=(l,idx,variant=variation)=>l.id+'-'+idx+(variant&&idx>0&&idx<6?'-B':'');
const placeLabel=l=>(l.role||inquiries[l.id].role)+' · '+l.place;
let tab=0, step=0, attempt=0, testIndex=0, focus=lesson, globalMap=false;
function status(){
  const b=lesson.book;
  const done=b.items.filter(x=>complete(x)).length;
  $('progress').textContent=done+' / '+b.items.length+' 课';
  document.querySelector('progress').value=100*done/b.items.length;
  $('wrong').textContent='错题本 · '+Object.keys(progress.wrong).length;
  $('storage').textContent=writable?'学习记录仅存本机浏览器':'本次学习记录仅在当前页面有效';
}
function save(){
  try{progress.last=lesson.id;localStorage.setItem(key,JSON.stringify(progress));writable=true}catch{writable=false}
  status();
}
const complete=l=>[1,2,3,4,5].every(i=>progress.done[slot(l,i,0)]||progress.done[slot(l,i,1)]);
const unitKey=()=>lesson.book.code+'-'+lesson.u;
function toc(){
  const q=$('search').value.trim().toLowerCase();
  const pool=q?Course.lessons.filter(x=>[x.id,x.title,x.name,x.date,x.place,x.notes,x.source,x.event,Evidence[x.id].label,Evidence[x.id].more].join(' ').toLowerCase().includes(q)):lesson.book.items;
  let prev='';
  $('toc').innerHTML=pool.map(x=>{
    const group=x.name+' · '+x.u+'  '+x.unitTitle;
    const score=progress.pass[x.book.code+'-'+x.u];
    const record=score?' · 已通关 '+score.first+'/'+score.total:'';
    const header=group===prev?'':'<div class="unit">'+esc(group+record)+'</div>';
    prev=group;
    return header+'<button data-jump="'+x.id+'" aria-current="'+(lesson===x)+'"><span class="ordinal">'+(complete(x)?'✓':String(x.n).padStart(2,'0'))+'</span>'+esc(x.title)+'</button>';
  }).join('')||'<p class="small">没有找到匹配内容，试试其他关键词。</p>';
}
function route(l,write=true){
  resetAtlas();$('network').open=false;
  lesson=focus=l;
  passedThisRun.clear();firstMistakes.clear();
  tab=step=testIndex=variation=0;
  $('search').value='';
  $('cross').open=false;
  $('sidebar').classList.remove('open');
  $('drawer').textContent='展开目录与搜索';
  $('drawer').setAttribute('aria-expanded','false');
  if(write&&location.hash!=='#'+l.id)history.pushState(null,'','#'+l.id);
  $('books').innerHTML=bar(Course.books,Course.books.indexOf(l.book),x=>x.name,'book');
  $('bookName').textContent=l.name+' · '+(l.name.startsWith('九')?'世界历史':'中国历史');
  const pre=Course.get(l.pre), next=Course.next(l);
  const sourceLinks=urls=>[...new Set(urls)].map((url,i)=>link(url,(i+1)+' · '+new URL(url).hostname)).join('　');
  const related=Course.lessons.filter(x=>x.pre===l.id);
  $('after').innerHTML='<details class="reference"><summary>知识关联 · '+(pre?'前置回顾':'起点')+'与后续应用</summary>'+
    (pre?jump(pre,'前置 · '+pre.name+' '+pre.title+'　'+pre.question,'preview'):'<p>先分清遗物、文献和后世想象。</p>')+
    '<div class="quote">本课 · '+esc(l.title)+'<br>'+esc(l.claim)+'</div>'+
    (related.length?related.map(x=>jump(x,'应用 · '+x.name+' '+x.title+'　'+x.question,'preview')).join(''):'<p>暂无直接关联的后续课，可继续下一课或跨册研习。</p>')+'</details>'+
    '<details class="reference"><summary>版本与材料出处 · '+l.standard.label+'</summary>'+esc(l.book.version)+'<br>课标按主题对应，章节归类为教学建议。'+link(l.standard.url,'义教历史课标 2022')+'<br>材料线索 · '+esc(l.source)+'（教学转述）<br>'+
    sourceLinks(references[l.id])+'<br>教材目录与范围核对<br>'+sourceLinks(l.book.urls)+'</details>'+
    (next?jump(next,'下一课 → '+Course.preview(l),'preview'):'<div class="preview">'+Course.preview(l)+' '+button('cross','开始研习')+'</div>');
  toc();save();render();
  const active=$('toc').querySelector('[aria-current=true]');
  if(active)$('sidebar').scrollTop=Math.max(0,active.offsetTop-$('sidebar').clientHeight*.5);
  window.scrollTo(0,0);
}
function pageHeading(l){
  // Keep the originating lesson for navigation, not as the topic's title or next-lesson preview.
  $('network').hidden=$('after').hidden=!!topic;
  if(topic){
    document.title=topic.title+' · 跨册取证 | 云先生历史';
    $('intro').innerHTML='<div class="eyebrow">跨册取证　/　'+topic.id+
      (topic.items.some(k=>k.startsWith('9B'))?' · 九下目录暂编':'')+'</div><h1>'+esc(topic.title)+
      '</h1><p>从 '+topic.items.length+' 张课签中选出材料对应的史事，再判断证据能说明什么。</p>';
    $('path').innerHTML=jump(l,'← 返回课程 · '+nodeLabel(l));
    return;
  }
  document.title=l.name+' · '+l.title+' | 云先生历史';
  $('intro').innerHTML='<div class="eyebrow">'+l.name+'　/　第 '+l.u+' 单元　/　第 '+l.n+' 课'+(flagged(l)?' · 目录暂编':'')+'</div><h1>'+esc(l.title)+'</h1><p>'+esc(l.question)+'</p>';
  const pre=Course.get(l.pre);
  $('path').innerHTML=(pre?jump(pre,'← 前置 · '+pre.name+' '+pre.title):'起点 · 认识证据')+'<span>本课 · '+esc(l.event)+'</span>'+
    (l.video?link(l.video,'七上旧片 '+l.video.slice(-2)):'')+(l.name==='七上'?link(Course.archive+'13','材料题方法课'):'');
}
function render(){
  pageHeading(lesson);
  $('main').classList.toggle('testing',tab===3);
  $('main').classList.toggle('drilling',tab===2);
  $('tabs').innerHTML=bar(names,tab,x=>x,'tab');
  if(tab===0)study();
  if(tab===1)atlas();
  if(tab>=2)practice();
}
function study(){
  const l=lesson, evidence=Evidence[l.id];
  $('panel').innerHTML='<section class="card"><div class="line"><div><div class="kicker">'+esc(l.date)+'　·　'+esc(placeLabel(l))+'</div><h2>'+esc(l.event)+'</h2></div>'+'<div class="actions">'+button('map','在地图上看 →')+(l.batch==='H01'?button('scene','隋唐分段读图'):'')+'</div>'+'</div><p>'+esc(l.notes)+'</p></section>'+
  '<div class="split"><section class="card"><div class="kicker">材料转述　/　'+esc(evidence.label)+'</div><h2>'+esc(l.source)+'</h2><p class="quote">'+esc(l.material)+'</p><details id="method"><summary>还需查什么证据？</summary><p>'+esc(evidence.more)+'</p><p class="small">'+esc(evidence.method)+'</p></details></section>'+
  '<section class="card"><div class="kicker">例题　/　判断证据边界</div><h3>同学写下这句话，材料足以支持吗？</h3><p class="exhibit">'+esc(l.trap)+'</p>'+
  '<details id="example"><summary>展开分析与改写</summary><p class="note">这项推断缺乏材料支持。</p><p>'+esc(l.material)+'据此可写为“'+esc(l.claim)+'”。</p></details></section></div>'+
  '<div class="actions">'+button('practice','先做诊断，再练五级','primary')+button('exam','挑战单元测验')+button('graph','查跨章关联')+button('cross','跨册研习')+'</div>';
}
// Natural Earth land coordinates, equirectangular projection. No historical boundaries or invented routes.
const coast=land.map(r=>'M'+r.map(([x,y])=>x+','+(-y)).join(' ')+'Z').join('');
function atlas(){
  const l=focus, timeline=timelineOf(l), idx=timeline.indexOf(l);
  const group=atlasGroup(l);
  const minX=Math.min(...group.map(x=>x.lon)), maxX=Math.max(...group.map(x=>x.lon));
  const minY=Math.min(...group.map(x=>x.lat)), maxY=Math.max(...group.map(x=>x.lat));
  const w=globalMap?360:Math.min(360,Math.max(l.name?.startsWith('九')?56:35,(maxX-minX)*1.38,(maxY-minY)*2.5));
  const h=globalMap?180:Math.min(180,Math.max(w*.5,(maxY-minY)*1.48));
  const west=globalMap?-180:Math.max(-180,Math.min(180-w,(minX+maxX-w)*.5));
  const top=globalMap?90:Math.min(90,Math.max(-90+h,(minY+maxY+h)*.5));
  const pin=p=>'<button class="pin '+(l===p?'active':'')+'" style="left:'+100*(p.lon-west)/w+'%;top:'+100*(top-p.lat)/h+'%" title="'+esc(p.date+' · '+placeLabel(p))+'" aria-pressed="'+(p===l)+'" aria-label="'+esc(p.date+' · '+placeLabel(p)+' · '+p.event)+'" data-focus="'+p.id+'"></button>';
  const spots=[];
  const width=Math.max(220,$('panel').clientWidth-50);
  for(const x of solo?[]:group){
    // Do not offset overlapping coordinates. The lesson buttons always remain available.
    if([l,...spots].every(y=>Math.hypot((x.lon-y.lon)/w,(x.lat-y.lat)/w)*width>36))spots.push(x);
  }
  const coord=(x,a,b)=>Math.abs(x).toFixed(1)+'°'+(x<0?b:a);
  $('panel').innerHTML='<section class="card">'+atlasHeader(l)+''+
    '<div class="map-label"><strong>'+esc(l.date+' · '+l.event)+'</strong><span class="precision">'+Chronology.precision(l.date)+'</span></div>'+
    '<div class="small">'+esc(placeLabel(l))+'　'+coord(l.lat,'N','S')+' '+coord(l.lon,'E','W')+'</div>'+
    '<div class="map" style="aspect-ratio:'+w+'/'+h+'"><svg aria-hidden="true" viewBox="'+[west,-top,w,h].join(' ')+'" preserveAspectRatio="none"><path fill="#b3cfb6" stroke="#628d7d" stroke-width="'+w/1000+'" fill-rule="evenodd" d="'+coast+'"/></svg>'+spots.map(pin).join('')+pin(l)+'<span aria-hidden="true" class="place '+((top-l.lat)/h>.56?'upper ':'')+((l.lon-west)/w>.68?'align-right':(l.lon-west)/w<.32?'align-left':'')+'" style="left:'+100*(l.lon-west)/w+'%;top:'+100*(top-l.lat)/h+'%">'+esc(l.place.split('（')[0])+'</span></div>'+
    '<p class="small">赭色为当前史事的相关地点。'+(solo?'仅显示此点。':'绿色点供跨年代比较，不表示同时发生。')+'各点为约位，近点用课签切换。现代海岸线仅供定位，不表示当时疆域或交通路线。'+link('https://www.naturalearthdata.com/about/terms-of-use/','Natural Earth')+'</p>'+
    '<div class="legend">'+group.map(x=>'<button class="'+(l===x?'selected':'')+'" aria-pressed="'+(l===x)+'" data-focus="'+x.id+'">'+esc((topic?x.name+' '+x.n+' · ':'')+x.date+' · '+x.place)+'</button>').join('')+'</div>'+
    (topic?'<div class="actions">'+button('showChallenge','去核对材料','primary')+'</div>':'')+
    '<div class="line"><h3>'+(staged?'隋唐':topic?'跨册':l.name)+'时间线</h3><span class="small">按大致时段排列 · 间距不代表时长</span></div>'+
    '<div class="time-tools"><button '+(idx?'data-focus="'+timeline[idx-1].id+'"':'disabled')+' aria-label="前一个时间点">←</button><output id="moment" aria-live="polite">'+esc(l.date+' · '+l.event)+'</output><button '+(idx+1<timeline.length?'data-focus="'+timeline[idx+1].id+'"':'disabled')+' aria-label="后一个时间点">→</button></div>'+
    '<input aria-label="按年代浏览" type="range" min="0" max="'+(timeline.length-1)+'" value="'+idx+'" aria-valuetext="'+esc(l.date+' '+l.event)+'">'+
    '<div class="timeline">'+timeline.map(x=>'<button data-focus="'+x.id+'" aria-current="'+(x===l)+'"><strong>'+esc(x.date)+'</strong>'+esc(x.event)+'</button>').join('')+'</div>'+
    (staged?sceneDetail(l):topic?'<p class="small">'+esc(nodeLabel(l))+' · '+esc(l.source)+'</p>':'<p>'+esc(l.notes)+'</p>')+
    '<div class="actions">'+(staged?jump(Course.get(l.lessonId),'研读 · '+Course.get(l.lessonId).title,'primary'):l===lesson?button('practice','进入练习','primary'):jump(l,'进入'+l.name+'第 '+l.n+' 课','primary')+(topic?'':button('resetFocus','回到本课')))+'</div></section>'+
    (topic?atlasChallenge(topic,l):'');
  if(staged){
    // Keep the slider next to the map, even when twelve labels wrap on a phone.
    const cards=$('panel').querySelector('.legend');
    cards.classList.add('scene-cards');
    for(const [i,b] of [...cards.children].entries()){
      const point=Scenes[i];
      b.setAttribute('aria-label',point.date+' · '+point.place+' · '+point.event);
      b.textContent=point.date+' · '+point.place.split('（')[0];
    }
    $('scene').after(cards);
  }
  // Keep a long location name inside the crop. Never displace the geographic point.
  const place=$('panel').querySelector('.map .place');
  const area=place.parentNode.getBoundingClientRect(),box=place.getBoundingClientRect();
  const shift=(start,end,min,max)=>Math.max(0,min+3-start)-Math.max(0,end+3-max);
  place.style.translate=shift(box.left,box.right,area.left,area.right)+'px '+shift(box.top,box.bottom,area.top,area.bottom)+'px';
  if(!topic&&!staged)ordering(l,false);
  const selected=$('panel').querySelector('.timeline [aria-current=true]');
  selected.parentNode.scrollLeft=selected.offsetLeft-selected.parentNode.offsetLeft-selected.parentNode.clientWidth/2+80;
}
// Ordering is ungraded on the atlas. In the exam a fresh ordering is required after all
// lesson questions, even when the user previously completed the map version.
function ordering(l,exam){
  const section=document.createElement('section');
  section.className='card ordering';
  $('panel').append(section);
  const {cards,why}=Chronology.get(l);
  const marker=exam?'exam':'map';
  const selected=[];
  let trial=0,deck=Chronology.shuffled(l,attempt),verified=false;
  function draw(){
    section.innerHTML='<div class="kicker">'+esc(l.name+' · '+l.unitTitle)+(flagged(l)?' · 目录暂编':'')+'</div>'+
      '<h2>'+(exam?'最后一关 · ':'')+'按时间先后排一排</h2><p class="small">'+(l.book.code==='7A'&&l.u===1?'按课内代表性年代排序，不比较整个文化的存续期。':'')+'从最早到最晚依次点选三张卡。可撤回最后一步。</p>'+
      '<div class="order-cards">'+deck.map(id=>{
        const seq=selected.indexOf(id);
        return '<button data-order="'+id+'" aria-pressed="'+(seq>=0)+'" '+(verified?'disabled':'')+'><b>'+(seq>=0?seq+1:'·')+'</b><span>'+esc(cards[id].event)+'</span></button>';
      }).join('')+'</div><div class="actions">'+
      '<button data-order-op="undo" '+(!selected.length||verified?'disabled':'')+'>撤回</button>'+
      '<button class="primary" data-order-op="check" '+(selected.length!==3||verified?'disabled':'')+'>核对顺序</button></div>'+
      '<div class="feedback" role="status"></div>';
  }
  section.dataset.mode=marker;
  draw();
  section.onclick=e=>{
    const target=e.target.closest('button');
    if(!target||target.disabled)return;
    const {order,orderOp}=target.dataset;
    if(order!==undefined&&!verified){
      if(selected.includes(+order))return;
      selected.push(+order);draw();
      section.querySelector('[data-order="'+order+'"]').focus({preventScroll:true});
    }else if(orderOp==='undo'&&!verified){
      selected.pop();draw();
      section.querySelector('[data-order-op=undo]:enabled, [data-order]:not([aria-pressed=true])')?.focus({preventScroll:true});
    }else if(orderOp==='check'&&selected.length===3&&!verified){
      const ok=Chronology.correct(selected);
      verified=true;draw();
      const explanation=section.querySelector('.feedback');
      explanation.classList.toggle('bad',!ok);
      explanation.innerHTML='<strong>'+(ok?'顺序正确':'再核对时间')+'</strong><ol>'+
        cards.map(c=>'<li>'+esc(c.date+' · '+c.event)+'</li>').join('')+'</ol>'+esc(why);
      if(ok&&exam){
        const total=Course.unit(l).length+1;
        progress.pass[unitKey()]={first:total-firstMistakes.size,total};
        delete progress.pending[unitKey()];
        delete progress.partial[unitKey()];
        delete progress.wrong[slot(Course.unit(l)[0],7)];
        save();toc();
        explanation.innerHTML+='<div class="actions">'+button('results','查看通关结果','primary')+'</div>';
      }else{
        if(exam){
          firstMistakes.set('order','事件顺序');
          const first=Course.unit(l)[0];
          progress.wrong[slot(first,7)]={id:first.id,index:7,error:'事件顺序'};
          progress.pending[unitKey()]=[...firstMistakes];save();
        }
        explanation.innerHTML+='<div class="actions"><button data-order-op="retry">'+(ok?'再排一次':'换序重试')+'</button></div>';
      }
      explanation.scrollIntoView({block:'nearest'});
    }else if(orderOp==='retry'){
      deck=Chronology.shuffled(l,attempt+(++trial));selected.length=0;verified=false;draw();
      section.scrollIntoView({block:'nearest'});
    }
  };
}
function results(){
  const score=progress.pass[unitKey()],next=Course.next(Course.unit(lesson).at(-1));
  const recap=[...firstMistakes].map(([id,error])=>id==='order'?button('map','复习 · 事件顺序'):jump(Course.get(id),id+' · '+error));
  $('panel').innerHTML='<div class="card"><h2>单元通关</h2><p class="strong">本轮首次作答 '+score.first+' / '+score.total+' 正确</p>'+
    '<p>'+(score.total-1)+' 道史事与证据题和 1 道排序题均已答对，含订正。</p>'+
    (recap.length?'<h3>回看本轮易错点</h3><div class="actions">'+recap.join('')+'</div>':'')+
    '<div class="actions">'+button('restart','重新测验')+(next?jump(next,'下一单元 → '+next.title,'primary'):'')+'</div></div>';
}
function practice(){
  const exam=tab===3, rows=Course.unit(lesson), idx=exam?6:step;
  if(exam&&testIndex===rows.length){
    testIndex=rows.findIndex(r=>!passedThisRun.has(r.id));
    if(testIndex>=0)return practice();
    testIndex=rows.length;
    progress.pending[unitKey()]=[...firstMistakes];save();
    $('panel').innerHTML='';
    return ordering(lesson,true);
  }
  const l=exam?rows[testIndex]:lesson;
  const tasks=activities(l,Course,attempt,variation);
  const task=tasks[idx], id=slot(l,idx);
  const score=progress.pass[unitKey()];
  const nav=exam?'<div class="kicker">'+esc(l.name+' · '+l.unitTitle)+(flagged(l)?' · 目录暂编':'')+' · 第 '+(testIndex+1)+' / '+rows.length+' 题 · 另有排序挑战'+(score?' · 上次通关首答 '+score.first+'/'+score.total:'')+'</div>':
    '<div class="levels">'+bar(tasks.slice(0,6),step,(x,i)=>(progress.done[slot(l,i)]?'✓ ':'')+(i?i+' 级':'前置诊断'),'level')+'</div>'+
    (step?'<div class="levels forms">'+bar(['A · 基础','B · 变式'],variation,(v,i)=>v+(progress.done[slot(l,idx,i)]?' ✓':''),'variation')+'</div>':'');
  const changed=progress.priorR5[id]&&!progress.done[id]?'<p class="small">已保留原题通过记录。这道题已修订，请重新作答。</p>':'';
  $('panel').innerHTML=nav+changed+'<form id="quiz" class="card"><p class="kicker">'+task.name+(task.multi?'　/　多选':'　/　单选')+'</p>'+
    '<h2 id="prompt">'+esc(task.prompt)+'</h2>'+(task.material?'<div class="quote"><b>'+((!exam&&idx===2)||(!exam&&variation&&[3,5].includes(idx))?'作答线索':'材料转述')+'</b>'+esc(task.material)+'</div>':'')+
    '<div class="options" role="group" aria-labelledby="prompt">'+task.options.map((text,i)=>'<label><input type="'+(task.multi?'checkbox':'radio')+'" name="answer" value="'+i+'"><span>'+esc(text)+'</span></label>').join('')+
    '</div><div class="feedback" role="status"></div><div class="actions"><button type="submit" class="primary">核对答案</button></div></form>';
  const form=$('quiz');
  form.onsubmit=e=>{
    e.preventDefault();
    if(form.dataset.checked)return;
    const selected=new FormData(form).getAll('answer').map(i=>task.options[i]);
    const feedback=form.querySelector('.feedback');
    if(selected.length!==task.answers.length){feedback.textContent='请选 '+task.answers.length+' 项再核对。';return}
    form.dataset.checked="true";
    const ok=correct(task,selected);
    for(const opt of form.querySelectorAll('input')){
      opt.disabled=true;
      if(opt.checked&&!task.answers.includes(task.options[opt.value]))opt.parentNode.classList.add('bad');
    }
    if(ok){progress.done[id]=true;delete progress.wrong[id];if(exam){
      passedThisRun.add(l.id);
      if(passedThisRun.size===rows.length)progress.pending[unitKey()]=[...firstMistakes];
      $('panel').querySelector('.kicker').textContent=l.unitTitle+' · 已答对 '+passedThisRun.size+' / '+rows.length+' 题';
    }}
    else{
      delete progress.done[id];
      progress.wrong[id]={id:l.id,index:idx,error:task.error,variation};
      if(exam)firstMistakes.set(l.id,task.error);
    }
    if(exam&&passedThisRun.size<rows.length){
      progress.partial[unitKey()]={first:[...firstMistakes],passed:[...passedThisRun],resume:ok?rowsNextIndex():testIndex};
    }
    feedback.classList.toggle('bad',!ok);
    feedback.textContent=(ok?'判断正确。':'再想一想 · '+task.error+'。')+'\n'+task.why+'\n参考答案　'+task.answers.join('；');
    if(!ok&&(idx===6||idx===4||idx===5))feedback.textContent+='\n继续核查　'+Evidence[l.id].more;
    const proceed=exam?(passedThisRun.size===rows.length?'开始排序挑战':'下一道'):step===5?'进入单元通关':'继续练习';
    const goBack=idx===0?Course.get(l.pre):l;
    form.querySelector('.actions').innerHTML=ok?button('advance',proceed,'primary'):button('retry','换序再答','primary')+(goBack?jump(goBack,'回看相关材料'):'');
    save();toc();
    feedback.scrollIntoView({block:'nearest'});
  };
}
function review(){
  $('mistakes').innerHTML=Object.values(progress.wrong).map(x=>{
    if(x.type==='theme')return '<button data-review="'+x.id+'">'+esc(topicById(x.id).title+' · '+x.error)+'</button>';
    if(x.type==='workshop')return '<button data-review="'+x.id+'">'+esc(workshops.find(w=>x.id.startsWith(w.id)).title+' · '+x.id.slice(3)+' · '+x.error)+'</button>';
    const l=Course.get(x.id);
    return l?'<button data-review="'+slot(l,x.index,x.variation||0)+'">'+esc(l.name+' '+l.n+' · '+l.title+' / '+(x.index===7?'排序':x.index===6?'通关':x.index===0?'诊断':x.index+'级'+(x.variation?'B':'A'))+' · '+x.error)+'</button>':'';
  }).join('')||'<p>目前没有待订正的题目。答错后可在这里重新练习。</p>';
  $('review').showModal();
}
function rowsNextIndex(){
  const rows=Course.unit(lesson);
  const index=rows.findIndex(x=>!passedThisRun.has(x.id));
  return index===-1?rows.length:index;
}
function setTab(i){
  if(/^#([TM]\d{2}|R[123])$/.test(location.hash))history.replaceState(null,'','#'+lesson.id);
  resetAtlas();
  tab=i;focus=lesson;testIndex=0;passedThisRun.clear();firstMistakes.clear();step=variation=0;
  if(tab===3&&progress.pending[unitKey()]){
    const rows=Course.unit(lesson);
    for(const row of rows)passedThisRun.add(row.id);
    for(const [id,reason] of progress.pending[unitKey()])firstMistakes.set(id,reason);
    testIndex=rows.length;
  }else if(tab===3&&progress.partial[unitKey()]){
    const partial=progress.partial[unitKey()];
    for(const id of partial.passed)passedThisRun.add(id);
    for(const [id,reason] of partial.first)firstMistakes.set(id,reason);
    testIndex=partial.resume;
  }
  render();
  if($('tabs').getBoundingClientRect().top<0)$('tabs').scrollIntoView({block:'start'});
}
$('search').oninput=toc;
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if(d.book!==undefined)return route(Course.books[+d.book].items[0]);
  if(d.tab!==undefined)return tab===+d.tab?undefined:setTab(+d.tab);
  if(d.jump)return route(Course.get(d.jump));
  if(d.workshop)return openWorkshop(d.workshop);
  if(d.topic)return startTopic(topicById(d.topic));
  if(d.judgement!==undefined)return judgeMap(d);
  if(d.focus){
    const region=b.parentElement.classList;
    const area=['legend','timeline','map','time-tools'].find(c=>region.contains(c));
    const arrow=b.getAttribute('aria-label');
    showMapPoint(staged?Scenes.find(x=>x.id===d.focus):Course.get(d.focus));
    if(area&&e.detail===0){
      const query=area==='time-tools'?'[aria-label="'+arrow+'"]:enabled':'[data-focus="'+d.focus+'"]';
      ($('panel').querySelector('.'+area+' '+query)||$('panel').querySelector('input[type=range]')).focus({preventScroll:true});
    }
    return;
  }
  if(d.level!==undefined){if(step===+d.level)return;step=+d.level;return practice()}
  if(d.variation!==undefined){if(variation!==+d.variation){variation=+d.variation;practice()}return}
  if(d.review){
    $('review').close();
    if(d.review.startsWith('T'))return startTopic(topicById(d.review));
    if(d.review.startsWith('R'))return openWorkshop(d.review.slice(0,2),d.review);
    const [id,n,variant]=d.review.split('-');
    route(Course.get(id));
    if(+n===7){setTab(3);$('tabs').scrollIntoView();return}
    step=+n;tab=step===6?3:2;variation=variant==='B'?1:0;
    // Opening a specific wrong question restarts the full set but retains the first-try errors.
    if(tab===3)for(const [row,reason] of progress.partial[unitKey()]?.first||[])firstMistakes.set(row,reason);
    if(tab===3)for(const item of Course.unit(lesson)){
      const wrong=progress.wrong[slot(item,6)];
      if(wrong)firstMistakes.set(item.id,wrong.error);
    }
    if(tab===3)testIndex=Course.unit(lesson).indexOf(lesson);
    render();$('tabs').scrollIntoView();return;
  }
  if(!d.action)return;
  e.preventDefault();
  switch(d.action){
    case 'contents':{
      const open=$('sidebar').classList.toggle('open');
      b.textContent=open?'收起目录':'展开目录与搜索';b.setAttribute('aria-expanded',String(open));$('sidebar').scrollTop=0;if(open)$('sidebar').scrollIntoView({block:'start'});return;
    }
    case 'errors':return review();
    case 'cross':return openWorkshop('R1');
    case 'close':return $('review').close();
    case 'graph':$('network').open=true;$('network').scrollIntoView({block:'start'});return;
    case 'map':return setTab(1);
    case 'scene':return startScene();
    case 'returnBook':return setTab(1);
    case 'solo':solo=!solo;return atlas();
    case 'findMarker':$('panel').querySelector('.map-label').scrollIntoView({block:'start'});return;
    case 'showChallenge':$('atlasTask').scrollIntoView({block:'start'});return;
    case 'confirmSpot':return judgeMap(d);
    case 'retryMap':trialTries++;return changeChallenge('judge');
    case 'nextTopic':return startTopic(knowledge.topics[(knowledge.topics.indexOf(topic)+1)%knowledge.topics.length]);
    case 'scale':globalMap=!globalMap;return atlas();
    case 'resetFocus':focus=lesson;return atlas();
    case 'practice':return setTab(2);
    case 'exam':return setTab(3);
    case 'results':results();$('tabs').scrollIntoView({block:'nearest'});return;
    case 'restart':attempt++;return setTab(3);
    case 'advance':
      if(tab===3)testIndex=rowsNextIndex();
      else if(step<5)step++;
      else return setTab(3);
      break;
    case 'retry':attempt++;break;
    default:return;
  }
  practice();$('tabs').scrollIntoView({block:'nearest'});
});
$('panel').addEventListener('input',e=>{
  if(e.target.type==='range'){
    const current=timelineOf(focus)[+e.target.value];
    $('moment').textContent=current.date+' · '+current.event+' · '+placeLabel(current);
    e.target.setAttribute('aria-valuetext',$('moment').textContent);
  }
});
$('panel').addEventListener('change',e=>{
  if(e.target.id==='timeScope')return e.target.value==='scenes'?startScene():e.target.value?startTopic(topicById(e.target.value)):setTab(1);
  if(e.target.type==='range'){showMapPoint(timelineOf(focus)[+e.target.value]);$('panel').querySelector('input[type=range]').focus({preventScroll:true})}
});
$('network').addEventListener('toggle',()=>{if($('network').open)drawNetwork()});
$('connections').addEventListener('change',e=>{
  if(e.target.id==='graphTopic')drawNetwork(e.target.value);
  if(e.target.id==='graphTarget')drawPath(e.target.value);
});
const courseId=hash=>Course.get(hash.slice(1));
let activeCase=0,caseLevel=0,caseVariant=0,caseAttempt=0;
function openWorkshop(id,specific='',write=true){
  const index=workshops.findIndex(x=>x.id===id);
  if(index<0)return;
  if(tab>=2)setTab(0);
  activeCase=index;caseAttempt=0;
  const last=specific||progress.casePosition?.[id]||id+'-0';
  const [,level,variant]=last.split('-');
  caseLevel=Number(level)||0;caseVariant=variant==='B'?1:0;
  if(write&&location.hash!=='#'+id)history.pushState({base:lesson.id},'','#'+id);
  $('cross').open=true;
  workshop();
  $('cross').scrollIntoView({block:'start'});
}
function workshop(){
  const w=workshops[activeCase], count=x=>WorkshopTasks.count(x,progress.done);
  const done=k=>!!progress.done[k];
  const task=caseLevel?WorkshopTasks.get(w.id,caseLevel,caseVariant,caseAttempt):{
    id:w.id+'-0',prompt:w.task,answers:[w.choices[w.answer]],options:w.choices,why:w.why,error:'证据范围'
  };
  progress.casePosition??={};progress.casePosition[w.id]=task.id;save();
  const pairs=w.pair.map(Course.get);
  const label=(n,v)=>w.id+'-'+n+'-'+(v?'B':'A');
  $('cases').innerHTML='<div class="levels">'+bar(workshops,activeCase,x=>x.title+' '+count(x)+'/5','case')+'</div>'+
    '<h2>'+esc(w.question)+'</h2><div class="split">'+pairs.map(l=>
      '<div class="quote">'+jump(l,nodeLabel(l),'text')+'<b>'+esc(l.source)+'</b>'+esc(l.material)+
      '<div class="small">'+esc(l.date+' · '+placeLabel(l))+'</div>'+references[l.id].map((u,n)=>link(u,'出处 '+(n+1))).join('　')+'</div>'
    ).join('')+'</div><div class="actions">'+routeWorkshop(w)+'</div>'+
    '<div class="levels">'+bar(['诊断',...WorkshopTasks.levels],caseLevel,(x,n)=>(
      (n?done(label(n,0))||done(label(n,1)):done(w.id)||done(w.id+'-0'))?'✓ ':'')+(n?n+' · ':'')+x,'caselevel')+'</div>'+
    (caseLevel?'<div class="levels forms">'+bar(['A · 基础','B · 变式'],caseVariant,(x,v)=>x+(done(label(caseLevel,v))?' ✓':''),'casevariant')+'</div>':'')+
    '<form id="caseQuiz"><h3 id="casePrompt">'+esc(task.prompt)+'</h3>'+
    (caseLevel?'<div class="small">本题选 '+task.answers.length+' 项</div><div class="options" aria-labelledby="casePrompt" role="group">'+
      task.options.map((x,j)=>'<label><input type="'+(task.answers.length>1?'checkbox':'radio')+'" name="pick" value="'+j+'"><span>'+esc(x)+'</span></label>').join('')+
      '</div><button class="primary" type="submit">核对答案</button>':
    '<div class="actions">'+task.options.map((x,j)=>'<button type="submit" data-project="'+activeCase+'-'+j+'" value="'+j+'">'+esc(x)+'</button>').join('')+'</div>')+
    '<div class="feedback" role="status"></div></form>'+
    '<p class="small">每级 A、B 任一组通过可计一级。诊断单列，切换专题会保存当前位置。</p>';
  const form=$('caseQuiz');
  form.onsubmit=e=>{
    e.preventDefault();
    if(form.dataset.checked)return;
    const f=form.querySelector('.feedback');
    const values=caseLevel?new FormData(form).getAll('pick'):[e.submitter?.value];
    if(values.length!==task.answers.length||values.includes(undefined)){
      f.textContent='请选 '+task.answers.length+' 项。';return;
    }
    form.dataset.checked='true';
    const ok=correct(task,values.map(j=>task.options[j]));
    for(const x of form.querySelectorAll('button,input'))x.disabled=true;
    if(ok){
      progress.done[task.id]=true;delete progress.wrong[task.id];
      if(!caseLevel)progress.done[w.id]=true;
    }else{
      delete progress.done[task.id];if(!caseLevel)delete progress.done[w.id];
      progress.wrong[task.id]={id:task.id,type:'workshop',error:task.error};
    }
    save();
    const current=$('cases').querySelector('[data-case][aria-current=true]');
    current.textContent=w.title+' '+count(w)+'/5';
    const grade=$('cases').querySelector('[data-caselevel][aria-current=true]');
    const passed=caseLevel?done(label(caseLevel,0))||done(label(caseLevel,1)):ok;
    grade.textContent=(passed?'✓ ':'')+grade.textContent.replace('✓ ','');
    const selected=$('cases').querySelector('[data-casevariant][aria-current=true]');
    if(selected)selected.textContent=selected.textContent.replace(' ✓','')+(ok?' ✓':'');
    const next=workshops[activeCase+1];
    const missing=[1,2,3,4,5].find(n=>!done(label(n,0))&&!done(label(n,1)));
    const go=missing?'<button class="primary" data-caselevel="'+missing+'">继续第 '+missing+' 级</button>':
      (next?'<button data-case="'+(activeCase+1)+'">下一课 · '+esc(next.title)+'</button>':button('errors','回看错题'));
    f.classList.toggle('bad',!ok);
    f.innerHTML=(ok?'回答正确。':'需要订正 · '+esc(task.error)+'。')+esc(task.why)+
      '<p>参考答案　'+esc(task.answers.join('、'))+'</p>'+
      (ok&&!missing?'<strong>已通过五级研习</strong>':'')+
      '<div class="actions">'+(ok?go:'<button data-caseretry="1">重做本题</button>')+'</div>';
    f.scrollIntoView({block:'nearest'});
  };
}
$('cases').addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset;
  if(!d)return;
  if(d.case!==undefined)return openWorkshop(workshops[+d.case].id);
  if(d.caselevel!==undefined)caseLevel=+d.caselevel;
  else if(d.casevariant!==undefined)caseVariant=+d.casevariant;
  else if(d.caseretry)caseAttempt++;
  else return;
  workshop();
  $('caseQuiz').scrollIntoView({block:'nearest'});
});
$('cross').addEventListener('toggle',()=>{
  if($('cross').open&&!$('cases').children.length)openWorkshop('R1','',false);
});
function restore(){
  const tag=location.hash.slice(1);
  const event=Scenes.find(x=>x.id===tag);
  const t=topicById(tag),w=workshops.find(x=>x.id===tag);
  const base=Course.get(history.state?.base)||Course.get(event?.lessonId||t?.items[0]||w?.pair[0]);
  const start=courseId(location.hash)||base||Course.get(progress.last)||Course.get('7B01');
  route(start,false);
  if(event)startScene(event,false);
  else if(t)startTopic(t,false);
  else if(w)openWorkshop(w.id,'',false);
  else history.replaceState(null,'','#'+start.id);
}
window.addEventListener('popstate',restore);
restore();
