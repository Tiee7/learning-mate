'use strict';
const knowledge=Connections.create(Course,workshops);
const topicById=id=>knowledge.topics.find(t=>t.id===id);
const projectFor=t=>workshops.find(w=>w.pair.every(id=>t.items.includes(id)));
const nodeLabel=l=>l.name+' '+l.n+' · '+l.title+(l.book.code==='9B'?'（暂编）':'');
let topic=null,staged=false,solo=false,picked=false,trialStage='pick',trialTries=0;
function startScene(stop,write=true){
  resetAtlas();
  staged=true;tab=1;
  focus=stop||Scenes.find(s=>s.lessonId===lesson.id)||Scenes[0];
  $('network').open=false;$('cross').open=false;
  if(write&&location.hash!=='#'+focus.id)history.pushState({base:lesson.id},'','#'+focus.id);
  render();$('tabs').scrollIntoView({block:'start'});
}
function sceneDetail(s){
  const url=references[s.lessonId].find(u=>u.includes(s.match));
  return '<div class="quote" id="scene"><b>'+esc(s.date+' · '+s.role)+'</b>'+esc(s.notes)+
    '<p>'+link(url,s.source)+'</p></div>';
}
function timelineOf(l){return staged?Scenes:topic?knowledge.timeline(topic):l.book.timeline}
function atlasGroup(l){return staged?Scenes:topic?knowledge.timeline(topic):Course.unit(l)}
function topicOptions(chosen,all){
  return (all?knowledge.topics:knowledge.groups[lesson.id]).map(t=>
    '<option value="'+t.id+'" '+(t===chosen?'selected':'')+'>'+esc(t.title)+(progress.done[t.id]?' ✓':'')+'</option>').join('');
}
function routeWorkshop(w){
  const t=knowledge.topics.find(x=>w.pair.every(id=>x.items.includes(id)));
  return t?topicButton(t,'到地图比较这两课'):'';
}
function topicButton(t,text='打开专题地图'){
  return '<button data-topic="'+t.id+'">'+esc(text)+'</button>';
}
function caseButton(w){
  return '<button data-workshop="'+w.id+'">'+esc('研习 · '+w.title)+'</button>';
}
function drawNetwork(id,target){
  const t=topicById(id)||knowledge.groups[lesson.id][0];
  const others=t.items.filter(k=>k!==lesson.id).map(Course.get);
  const final=Course.get(target)||others.find(x=>x.book!==lesson.book)||others[0];
  const related=knowledge.links.get(lesson.id);
  const groupButton=(kind,l)=>'<div><small>'+esc(kind)+'</small>'+jump(l,nodeLabel(l),'node')+'</div>';
  const project=projectFor(t);
  $('connections').innerHTML='<label class="chooser">本课关联专题<select id="graphTopic">'+topicOptions(t,false)+'</select></label>'+
    '<p>'+esc(t.question)+'</p><div class="network-grid">'+
    '<div class="tree">'+(lesson.pre?groupButton('前置',Course.get(lesson.pre)):'<span>起点 · 辨识史料</span>')+
    '<div class="current-node">'+esc(nodeLabel(lesson))+'</div>'+
    related.filter(x=>x.label==='后续应用').map(x=>groupButton(x.label,Course.get(x.to))).join('')+'</div>'+
    '<div class="branches">'+others.map(x=>groupButton('同题比较 · '+x.date,x)).join('')+'</div></div>'+
    '<div class="actions">'+topicButton(t)+(project?caseButton(project):'')+'</div>'+
    '<h3>查找两课之间的关联</h3><label class="chooser">另一课<select id="graphTarget">'+Course.books.map(b=>'<optgroup label="'+b.name+'">'+b.items.filter(x=>x!==lesson).map(x=>'<option value="'+x.id+'" '+(final===x?'selected':'')+'>'+esc(nodeLabel(x))+'</option>').join('')+'</optgroup>').join('')+'</select></label>'+
    '<div id="lessonPath" aria-live="polite"></div><p class="small">连线说明先修、应用、专题比较或研习关系。阅读路径不代表事件顺序、直接因果或人员往来。</p>';
  drawPath(final.id);
}
function drawPath(target){
  const path=knowledge.path(lesson.id,target);
  $('lessonPath').innerHTML='<ol class="path-list">'+path.map(({to,label})=>{
    const l=Course.get(to);
    return '<li><span>'+esc(label)+'</span>'+(l===lesson?esc(nodeLabel(l)):jump(l,nodeLabel(l),'text'))+'</li>';
  }).join('')+'</ol>';
}
function resetAtlas(){
  topic=null;staged=false;solo=false;picked=false;trialStage='pick';trialTries=0;
}
function startTopic(t,write=true){
  if(!t)return;
  resetAtlas();topic=t;
  focus=t.items.includes(lesson.id)?lesson:knowledge.timeline(t)[0];
  tab=1;
  $('network').open=false;$('cross').open=false;
  if(write&&location.hash!=='#'+t.id)history.pushState({base:lesson.id},'','#'+t.id);
  render();$('tabs').scrollIntoView({block:'start'});
}
function atlasHeader(l){
  const project=topic&&projectFor(topic);
  return '<div class="atlas-controls"><label class="chooser">时间线范围<select id="timeScope">'+
    '<option value="">'+lesson.name+' · 本册时间线</option><option value="scenes" '+(staged?'selected':'')+'>七下 · 隋唐分段读图</option><optgroup label="跨册专题">'+topicOptions(topic,true)+'</optgroup></select></label>'+
    '<div class="line"><h2>'+(staged?'隋唐分段读图':topic?'对照地点与年代':'沿时间看地点')+'</h2><div class="actions">'+
    button('solo',solo?'显示比较点':'只看此点')+button('scale',globalMap?'聚焦区域':'查看全球')+'</div></div>'+
    (topic?'<p>'+esc(topic.question)+'</p><div class="actions">'+button('returnBook','回到本册')+(project?caseButton(project):'')+'</div>':'')+
    (staged?'<p>从开渠到立碑，同一地点在不同年代承担了什么角色？切换课签，读下方的证据说明。</p>'+button('returnBook','回到本册'):'')+
    (!staged&&(flagged(l)||topic?.items.some(k=>k.startsWith('9B')))?'<div class="note">九下目录暂编，正式版次和课名待核</div>':'')+
    '</div>';
}
// Link the comparison documents only after the student has located the first source.
// Resolve by URL fragment, since additional bibliographic entries may change array order.
const atlasSources={
  T28:[['8B08','4441902.html','全会公报'],['8B09','chnmuseum.cn','国博合同说明']],
  T29:[['9B11','15-abstract.htm','实物税决议节译'],['9B18','un.org/zh/','联合国会员国记录'],['9B18','mfa.gov.cn','外交部简史']]
};
function compareSources(t){
  const list=atlasSources[t.id];
  if(!list)return '';
  return '<p class="small" id="compareSources">对照查证　'+list.map(([id,match,name])=>
    link(references[id].find(url=>url.includes(match)),name)).join('　')+'</p>';
}
function atlasChallenge(t,l){
  const target=Course.get(t.target), done=progress.done[t.id];
  const choices=Connections.options(t,trialTries);
  const current=trialStage==='pick';
  return '<section id="atlasTask" class="card"><div class="kicker">'+esc(t.title)+'　/　专题取证'+(done?' · 已完成':'')+'</div>'+
    '<h2>'+(current?'第一步 · 找到材料所属的课签':'第二步 · 判断材料能支持什么')+'</h2>'+
    '<div class="quote"><b>材料转述</b>'+esc(target.material)+'</div>'+
    (current?'<p>在地图、地点列表或时间线上选择收录这则材料的课。注意区分史事地点与材料形成地。</p>'+
    '<p id="choiceLabel">'+(picked?'已选　'+esc(nodeLabel(l))+'<br>'+esc(l.date+' · '+placeLabel(l)):'尚未选择，请点按课签或切换时间点。')+'</p>'+
    '<div class="actions">'+button('findMarker','回到地图选点')+
    '<button data-action="confirmSpot" class="primary" '+(picked?'':'disabled')+'>核对课签</button></div>':
    '<div class="small">'+esc(nodeLabel(target))+' · '+esc(target.source)+'<br>'+esc(target.date+' · '+placeLabel(target))+'</div>'+
    '<h3>'+esc(t.prompt)+'</h3>'+compareSources(t)+'<div class="trail-choices">'+choices.map((s,i)=>'<button data-judgement="'+i+'">'+esc(s)+'</button>').join('')+'</div>')+
    '<div id="mapFeedback" class="feedback" role="status"></div></section>';
}
function taskFeedback(message,ok){
  const f=$('mapFeedback');
  f.classList.toggle('bad',!ok);f.innerHTML=message;
  f.scrollIntoView({block:'nearest'});
}
function changeChallenge(stage){
  trialStage=stage;
  $('atlasTask').outerHTML=atlasChallenge(topic,focus);
  $('atlasTask').scrollIntoView({block:'nearest'});
}
function topicMistake(reason){
  progress.wrong[topic.id]={type:'theme',id:topic.id,error:reason};
  delete progress.done[topic.id];save();
}
function judgeMap(d){
  if(!topic)return;
  const target=Course.get(topic.target);
  if(d.action==='confirmSpot'){
    if(!picked||trialStage!=='pick')return;
    if(focus===target)return changeChallenge('judge');
    topicMistake('材料与地点错配');
    taskFeedback('当前选中的是“'+esc(focus.source)+'”。请再核对材料的对象与年代，寻找“'+esc(Evidence[target.id].label)+'”对应的课签。',false);
  }else if(d.judgement!==undefined){
    const ok=Connections.options(topic,trialTries)[+d.judgement]===topic.answer;
    for(const b of $('atlasTask').querySelectorAll('[data-judgement]')){
      b.disabled=true;
      if(b.dataset.judgement===d.judgement){
        b.classList.add(ok?'right':'missed');
        b.textContent='已选 · '+b.textContent;
      }
    }
    if(ok){
      delete progress.wrong[topic.id];progress.done[topic.id]=true;save();
    }else topicMistake('证据推论越界');
    taskFeedback((ok?'判断正确。':'需订正。')+esc(topic.why)+'<p>'+esc(Evidence[target.id].more)+'</p>'+
      '<div class="actions">'+(ok?jump(target,'研读本课材料')+button('nextTopic','下一专题'):button('retryMap','再作判断','primary'))+'</div>',ok);
  }
}
function showMapPoint(l){
  const same=focus===l;
  focus=l;
  if(staged)history.replaceState({base:lesson.id},'','#'+l.id);
  if(topic){picked=true;if(!same)trialStage='pick'}
  atlas();
}
