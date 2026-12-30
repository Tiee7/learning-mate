const root=document.querySelector('#app')
const storageKey='learning-mate.geography.xj.v1'
const books=[...new Set(course.map(r=>r.book))]
const two=n=>String(n).padStart(2,'0')
const labTitles=['先诊断','识别','辨析','应用','推理','迁移']
const experimentsByCourse={
  legend:['EPG003'],map:['EPG002','EPG003','EPG013'],grid:['EPG004','EPG005','EPG009','EPG006','G32'],
  spin:['EPG007'],orbit:['EPG010','G23'],wind:['G01','G04','G17','G20'],
  climate:['G02','G03','G05','G06','G15','G16','G22','G38'],region:['G51','G52','G53','G54','G55','G66'],
  density:['G08','G12','G34','G36','G56']
}
const assessment=createAssessment(course,[bank7a,bank7b,bank8a,bank8b])
const registry=new Map(assessment.items)
for(const lab of labs)lab.items.forEach((item,i)=>registry.set(lab.key+i,{...item,name:lab.title+' · '+labTitles[i],topic:'lab/'+lab.key}))
function unavailable(){
  document.querySelector('#storage').textContent='当前浏览器无法保存进度，记录仅在本页有效。'
}
let state={passed:{},errors:{},last:'map',exams:{}}
try {
  const saved=JSON.parse(localStorage.getItem(storageKey))
  if(saved){
    if(labs.some(l=>l.key===saved.last)) state.last=saved.last
    for(const chapter of assessment.chapters.values()){
      const restored=restoreExam(chapter,saved.exams?.[chapter.id])
      if(restored)state.exams[chapter.id]=restored
    }
    for(const k of registry.keys()){
      if(saved.passed?.[k]===true)state.passed[k]=true
      if(Number.isSafeInteger(saved.errors?.[k])&&saved.errors[k]>0)state.errors[k]=saved.errors[k]
    }
  }
}catch{unavailable()}
function sync(){
  const n=Object.keys(state.errors).length
  document.querySelector('#nwrong').textContent=n||''
  document.querySelector('[data-nav="lab"]').href='#lab/'+state.last
  try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{unavailable()}
}
function permute(values){
  const shuffled=[...values]
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]
  }
  return shuffled
}
function options(item,order=permute(item.options)){
  return order.map((s,i)=>'<button class="choice"><span>'+String.fromCharCode(65+i)+'</span><b>'+s+'</b></button>').join('')
}
function quiz(target,k,onNext,label='下一题',review=false){
  const item=registry.get(k)
  const fields=item.options?'<div class="choices">'+options(item)+'</div>':
    '<form class="number-form">'+numberField('answer')+'<button class="primary" type="submit">核对答案</button></form>'
  target.innerHTML='<h3 tabindex="-1">'+item.prompt+'</h3>'+paperEvidence(k)+fields+'<div class="feedback" role="status"></div>'
  const feedback=target.querySelector('.feedback')
  const form=target.querySelector('form')
  if(form)form.onsubmit=event=>{
    event.preventDefault()
    const value=normalizeNumber(form.elements.answer.value)
    if(value===null){feedback.textContent='请按题干单位填写数字，可使用小数。';form.elements.answer.focus();return}
    if(!form.elements.answer.disabled)grade(value)
  }
  for(const b of target.querySelectorAll('.choice'))b.onclick=()=>grade(b.querySelector('b').textContent,b)
  function grade(value,b){
    const ok=value===item.correct
    for(const option of target.querySelectorAll('button,input'))option.disabled=true
    if(b)b.classList.add(ok?'correct':'incorrect')
    if(!ok)state.errors[k]=(state.errors[k]||0)+1
    else if(review)delete state.errors[k]
    else state.passed[k]=true
    sync()
    const message=ok?'回答正确':k.includes('-')?'再试一次 · 正确答案为 '+item.correct:'再想一想 · '+item.cause
    const help=!ok&&review?'<a class="text-link" href="#'+item.topic+'">回到相关内容 →</a>':''
    const extra=ok&&!review&&state.errors[k]?'<small>本题已记入错题，独立回练答对后移出。</small>':''
    feedback.innerHTML='<div class="'+(ok?'success':'retry')+'"><strong>'+message+'</strong><p>'+item.why.replace(/。$/,'')+'。</p>'+extra+help+'</div><button class="primary">'+(ok?label:'重新作答')+' →</button>'
    const btn=feedback.querySelector('button')
    btn.onclick=()=>{
      if(ok)onNext()
      else {
        quiz(target,k,onNext,label,review)
        target.querySelector('h3').focus({preventScroll:true})
      }
    }
    btn.focus({preventScroll:true})
  }
}
function count(lab){return lab.items.slice(1).filter((_,i)=>state.passed[lab.key+(i+1)]).length}
function laboratory(lab){
  state.last=lab.key
  sync()
  const n=labs.indexOf(lab)
  const lesson=course.find(r=>r.id===lab.link)
  const topics=labs.map((t,i)=>'<a href="#lab/'+t.key+'" '+(t===lab?'aria-current="page"':'')+'><small>'+two(i+1)+'</small> '+t.title+(count(t)===5?' ✓':'')+'</a>').join('')
  root.innerHTML='<div class="intro"><div><small class="eyebrow">互动实验　/　'+two(n+1)+' — '+two(labs.length)+'</small><h1>'+lab.title+'</h1></div><a class="text-link" href="#lesson/'+lab.link+'">'+lesson.book+' · '+lesson.section+' ↗</a></div><div class="topics">'+topics+'</div>'+
    '<div class="workspace"><section class="experiment card"><div class="guide"><h2>'+lab.question+'</h2><p>'+lab.instruction+'</p></div><div id="model"></div></section>'+
    '<section class="card practice" id="practice"><div id="progress"></div><div id="quiz"></div></section></div>'
  experiment(document.querySelector('#model'),lab.key)
  const exercise=document.querySelector('#quiz')
  const progress=document.querySelector('#progress')
  const resume=()=>lab.items.findIndex((_,i)=>!state.passed[lab.key+i])
  function stage(i){
    const passed=count(lab)
    const path=labTitles.map((s,j)=>'<button data-stage="'+j+'" '+(j===i?'aria-current="step" ':'')+(j>resume()&&resume()!==-1?'disabled':'')+' class="'+(state.passed[lab.key+j]?'done':'')+'">'+s+'</button>').join('')
    document.querySelector('.topics [aria-current]').innerHTML='<small>'+two(n+1)+'</small> '+lab.title+(passed===5?' ✓':'')
    progress.innerHTML='<div class="row"><strong>五级挑战</strong><small>通关 '+passed+' / 5</small></div><div class="path">'+path+'</div>'
    progress.querySelectorAll('button').forEach(b=>b.onclick=()=>stage(Number(b.dataset.stage)))
    if(i===-1){
      const next=labs[(n+1)%labs.length]
      const errors=Object.keys(state.errors).filter(k=>k.startsWith(lab.key)).length
      exercise.innerHTML='<div class="finish"><small class="eyebrow">5 / 5　完成</small><h2>'+lab.title+'已通关</h2><p>'+(errors?'还有 '+errors+' 题需要独立回练。':'五个层级均已答对。可在上方选择任一层重新练习。')+'</p>'+(errors?'<a class="primary" href="#review">去回练 →</a>':'')+'<a class="text-link" href="#lab/'+next.key+'">下一组 · '+next.title+' →</a></div>'
      return
    }
    quiz(exercise,lab.key+i,()=>stage(resume()),i===0?'开始挑战':i===5?'查看通关结果':'继续挑战')
  }
  stage(resume())
  const selected=root.querySelector('.topics [aria-current]')
  selected.parentElement.scrollLeft=Math.max(0,selected.offsetLeft-selected.parentElement.offsetLeft-24)
}
let bookIndex=0
function toc(){
  root.innerHTML='<div class="intro"><div><small class="eyebrow">湘教版　/　七至八年级</small><h1>四册目录</h1></div><small>已答对 '+course.filter(r=>state.passed[r.id]).length+' / '+course.length+' 道随堂题</small></div><div class="filters"><div class="buttons">'+books.map((b,i)=>'<button data-book="'+i+'">'+b+'</button>').join('')+'</div><input type="search" id="search" aria-label="检索四册" placeholder="搜索四册知识点或编号"></div><div id="list"></div>'
  const search=document.querySelector('#search')
  function draw(){
    const q=search.value.trim().toLowerCase()
    const rows=course.filter(r=>q?[r.id,r.book,r.chapter,r.section,r.title,r.question,...r.facts].join(' ').toLowerCase().includes(q):r.book===books[bookIndex])
    // Put the map supplement after the topography topic.
    const key=r=>r.toc.startsWith('SUPP')?8.5:Number(r.toc.slice(4))
    rows.sort((a,b)=>key(a)-key(b))
    document.querySelectorAll('[data-book]').forEach(b=>b.setAttribute('aria-pressed',String(!q&&Number(b.dataset.book)===bookIndex)))
    let group=''
    document.querySelector('#list').innerHTML=rows.map(r=>{
      const title=(q?r.book+' · ':'')+r.chapter
      const pack=assessment.packs.get(r.id)
      const heading=title!==group?'<h2 class="chapter-head">'+title+' <a class="text-link" href="#exam/'+pack.chapter.id+'">章测 '+pack.chapter.questions.length+' 题 ↗</a></h2>':''
      group=title
      return heading+'<a class="entry" href="#lesson/'+r.id+'"><span class="code">'+r.id+'</span><div><strong>'+r.title+'</strong><small>'+(r.toc.startsWith('SUPP')?'地图工具补充':r.section)+'</small></div><span class="status">'+(state.passed[r.id]?'已答对 ✓':state.errors[r.id]?'待回练':'随堂题 →')+'<small>变式 '+progressOf(pack)+' / 5</small>'+'</span></a>'
    }).join('')||'<p>没有匹配项，试试“季风”或“经度”。</p>'
  }
  root.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{bookIndex=Number(b.dataset.book);search.value='';draw()})
  search.oninput=draw
  draw()
}
function lessonPage(r){
  bookIndex=books.indexOf(r.book)
  const pack=assessment.packs.get(r.id)
  const related=labs.filter(l=>experimentsByCourse[l.key].includes(r.id))
  const next=course[course.indexOf(r)+1]
  const links=r.pre.map(id=>'<a class="chip" href="#lesson/'+id+'">'+course.find(x=>x.id===id).title+'</a>').join('')
  const ref=r.refs.map(([range,a,b])=>'<a href="'+archive+'/ALL-NARRATION.md#L'+a+'-L'+b+'" target="_blank" rel="noopener">'+r.toc+' P'+range+' ↗</a>').join('、')
  root.innerHTML='<div class="intro"><div><a class="eyebrow" href="#book">← '+r.book+'　/　'+r.id+'</a><h1>'+r.title+'</h1></div><small>'+r.chapter+(r.section===r.chapter?'':' · '+(r.id==='EPG013'?'地图工具补充':r.section))+'</small></div>'+
    '<div class="workspace reading"><article class="card"><h2>'+r.question+'</h2><ol>'+r.facts.map(f=>'<li>'+f+'。</li>').join('')+'</ol><p class="warning"><b>易错点</b>　'+r.trap+'。</p>'+
    related.map(l=>'<a class="primary" href="#lab/'+l.key+'">去实验 · '+l.title+' →</a>').join('')+
    (links?'<p class="pre">先修回顾</p>'+links:'')+
    '<details><summary>核对来源与旧片</summary><p>'+ref+'</p><p>湘教版目录已核。'+(r.start?'<a href="'+r.preview+'" target="_blank" rel="noopener">公开目录起页 '+r.start+' ↗</a>，具体知识点页码待核。':'正文页码待核。')+'</p>'+
    (r.movie?'<a href="'+archive+'/episodes/'+r.id+'/'+r.movie+'" target="_blank" rel="noopener">旧片 '+r.movie+' ↗</a> · 听审待核':'本课未接入音视频。')+'</details></article>'+
    '<section class="card practice"><strong>随堂诊断</strong><div id="quiz"></div><div class="task-actions"><a class="primary" href="#practice/'+r.id+'">五级变式 · '+progressOf(pack)+' / 5 →</a><a class="text-link" href="#exam/'+pack.chapter.id+'">本章独立测验 ↗</a></div></section></div>'+
    (next?'<a class="next" href="#lesson/'+next.id+'"><small>教学顺序 · 下一课 '+next.id+'</small>'+next.question+' →</a>':'<a class="next" href="#lesson/G69">完成四册后，用新的证据再审家乡方案 →</a>')
  quiz(document.querySelector('#quiz'),r.id,()=>{location.hash=next?'lesson/'+next.id:'book'},next?'进入下一课':'回到目录')
}
function review(){
  const entries=Object.keys(state.errors)
  root.innerHTML='<div class="intro"><div><small class="eyebrow">独立重答　/　'+entries.length+' 题</small><h1>错题回练</h1></div><small>当场重试后仍保留错题，在这里答对后移出。</small></div><div class="workspace"><div class="review-list"></div><section class="card practice" id="quiz"></section></div>'
  if(!entries.length){
    root.querySelector('.workspace').innerHTML='<div class="card finish"><h2>暂无待回练题目</h2><a class="text-link" href="#lab/'+state.last+'">继续互动实验 →</a></div>'
    return
  }
  const list=root.querySelector('.review-list')
  list.innerHTML=entries.map(k=>'<button data-key="'+k+'">'+registry.get(k).name+'<small>答错 '+state.errors[k]+' 次</small></button>').join('')
  list.querySelectorAll('button').forEach(b=>b.onclick=()=>{
    list.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',String(t===b)))
    quiz(document.querySelector('#quiz'),b.dataset.key,()=>{sync();review()},entries.length===1?'完成回练':'下一道回练',true)
  })
  list.querySelector('button').click()
}
function router(){
  const [page,id]=location.hash.slice(1).split('/')
  const r=course.find(row=>row.id===id)
  const nav=page==='book'||(page==='lesson'||page==='practice')&&r?'book':
    page==='review'?'review':page==='exam'||page==='exams'?'exams':'lab'
  document.querySelectorAll('[data-nav]').forEach(a=>a.dataset.nav===nav?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
  sync()
  if(nav==='book')page==='lesson'?lessonPage(r):page==='practice'?practicePage(assessment.packs.get(id)):toc()
  else if(nav==='exams')page==='exam'&&assessment.chapters.has(id)?examPage(assessment.chapters.get(id)):examIndex()
  else if(nav==='review')review()
  else laboratory(labs.find(l=>l.key===id)||labs.find(l=>l.key===state.last))
  window.scrollTo(0,0)
}
window.addEventListener('hashchange',router)
router()
