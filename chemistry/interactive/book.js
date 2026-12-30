(() => {
  const $ = selector => document.querySelector(selector)
  const key = 'learning-mate.chemistry.pep24.v1'
  const units = ['','走进化学世界','空气和氧气','物质构成的奥秘','自然界的水','化学反应的定量关系','碳和碳的氧化物','能源的合理利用与开发','金属和金属材料','溶液','常见的酸、碱、盐','化学与社会']
  const lessons = chemRows.map(([id,chapter,,needs,title,hook,points,risk,,q,a,d,f],i)=>({
    id,chapter,unit:Number(chapter.split('.')[0]),needs:needs==='-'?[]:needs.split(','),
    title,hook,points,risk,qs:[[q,a,d,f],...chemPractice[i].items],model:chemModels[i]
  }))
  const pad = n => String(n).padStart(2,'0')
  const byId = id => lessons.find(l=>l.id===id)
  let state={}
  function volatileMode(){ $('#warning').textContent='浏览器存储不可用，本次学习进度只在当前页面有效。' }
  try {
    const saved=JSON.parse(localStorage.getItem(key)||'{}')
    if(saved && typeof saved==='object' && !Array.isArray(saved)) state=saved
  } catch { volatileMode() }
  if(!state.review||typeof state.review!=='object'||Array.isArray(state.review))state.review={}
  const hashId = () => location.hash.match(/^#CH(\d{2})$/)?.[1]
  let transfer=false
  const currentModel = ()=>transfer?chemTransfers[lesson.id]:lesson.model
  let lesson, record, tab, level, feedback, settings, reviewMode
  const isDone = id => state[id]?.passed===true
  const recordFor = id => {
    const r=state[id]||{}
    return {
      passed:r.passed===true,diagnosed:r.diagnosed===true,explored:r.explored===true,
      solved:Array.from({length:6},(_,i)=>r.solved?.[i]===true),
      pending:Array.from({length:6},(_,i)=>r.pending?.[i]??(r.errors?.[i]>0&&!r.solved?.[i])),
      errors:Array.from({length:6},(_,i)=>Number.isInteger(r.errors?.[i])?r.errors[i]:0)
    }
  }
  const save = () => {
    state.last=lesson.id
    state[lesson.id]=record
    try { localStorage.setItem(key,JSON.stringify(state)) } catch { volatileMode() }
    $('#counter').textContent=lessons.filter(l=>isDone(l.id)).length+' / 45 已通关'
    $('#mistakes').textContent='错题本 '+wrongItems().filter(x=>x.pending).length
    const current=$('#tree [aria-current]')
    if(current) current.classList.toggle('passed',record.passed)
  }
  function catalog(){
    const q=$('#search').value.trim().toLowerCase()
    $('#tree').innerHTML=units.slice(1).map((name,i)=>{
      const group=lessons.filter(l=>l.unit===i+1 && [l.title,l.hook,l.points,l.risk,l.id,name,'CH'+l.id].join('').toLowerCase().includes(q))
      if(!group.length)return ''
      return `<details ${q||lesson.unit===i+1?'open':''}>
        <summary><span>${pad(i+1)}</span>${name}</summary>
        ${group.map(l=>`<button data-go="${l.id}" class="${isDone(l.id)?'passed':''}" ${l===lesson?'aria-current="page"':''}><small>${l.id}</small>${l.title}</button>`).join('')}
      </details>`
    }).join('')||'<p>没有找到相关课。可改用课号或关键词。</p>'
    if(!q){
      const link=$('#tree [aria-current]')
      if(link) $('#tree').scrollTop=link.offsetTop-80
    }
  }
  function drawer(open){
    $('#catalog').classList.toggle('open',open)
    $('.top .toc-toggle').setAttribute('aria-expanded',String(open))
  }
  function openLesson(id,redo){
    transfer=false
    lesson=byId(id)||lessons[0]
    record=recordFor(lesson.id)
    level=redo??Math.max(1,record.solved.findIndex((ok,i)=>i>0&&!ok))
    tab=redo!==undefined?(redo===0?0:2):record.passed?3:!record.diagnosed?0:!record.explored?1:2
    if(redo===undefined&&!record.passed&&record.solved.slice(1).every(Boolean)&&record.explored&&record.diagnosed) tab=3
    reviewMode=redo!==undefined
    feedback=null
    settings=lesson.model.controls.map(c=>c.start)
    if(location.hash!=='#CH'+lesson.id) history.pushState(null,'','#CH'+lesson.id)
    drawer(false)
    $('#search').value=''
    const {chapter,unit,title,hook,needs}=lesson
    document.title=title+' · 化学自习室'
    $('#lesson').innerHTML=`
      <div class="kicker">${unit<=7?'九上':'九下'}　/　${units[unit]}　/　课题 ${chapter.split('.')[1]}</div>
      <h1><span>${lesson.id}</span>${title}</h1>
      <div class="hook">${hook}</div>
      <div class="needs">${needs.length?'前置课 '+needs.map(id=>`<button data-go="${id}" title="${byId(id).title}">CH${id}</button>`).join(''):'起点课 · 无需前置'}</div>
      <div id="tabs"></div>`
    const next=lessons[Number(lesson.id)]
    $('#following').innerHTML=next?`<button data-go="${next.id}"><small>下一课　${next.id}　${next.title} →</small>${next.hook}</button>`:'<button data-action="mistakes">全册收束　回顾错题 →</button>'
    catalog()
    save()
    render()
    window.scrollTo(0,0)
  }
  function go(n){
    tab=n
    feedback=null
    reviewMode=false
    if(tab===2){
      const next=record.solved.findIndex((ok,i)=>i>0&&!ok)
      level=next>0?next:1
    }
    render()
    $('#stage').focus({preventScroll:true})
    if($('#tabs').getBoundingClientRect().top<0)$('#tabs').scrollIntoView({block:'start'})
  }
  function question(idx){
    const [q,a,d]=lesson.qs[idx]
    const order=Math.random()<.5?[a,d]:[d,a]
    return `<p class="question">${q}</p>
      ${d==='#'?`<form id="numeric"><input aria-label="填写数值" type="text" inputmode="decimal" required maxlength="15" autocomplete="off" placeholder="只填数值"><button class="primary">提交</button></form>`:
      `<div class="choices">${order.map((v,i)=>`<button data-choice="${v===a?1:0}"><b>${i?'B':'A'}</b>${v}</button>`).join('')}</div>`}
      <div id="feedback" role="status"></div>`
  }
  function respond(right,inputValue){
    if(feedback)return
    const idx=tab===0?0:level
    feedback={right,idx}
    record.diagnosed ||= idx===0
    record.pending[idx]=!right
    if(right)record.solved[idx]=true
    else record.errors[idx]++
    save()
    document.querySelectorAll('#stage .choices button, #numeric input, #numeric button').forEach(el=>el.disabled=true)
    const [,answer,wrong,why]=lesson.qs[idx]
    const hint=chemHints[lesson.id+'-'+idx+'-'+inputValue]
    const result=$('#feedback')
    result.className=right?'yes':'no'
    const next=record.solved.findIndex((ok,i)=>i>0&&!ok)
    const after=idx===0?'<button class="primary" data-tab="1">进入探究 →</button>':next===-1?'<button class="primary" data-tab="3">检查通关 →</button>':`<button class="primary" data-level="${next}">继续第 ${next} 级 →</button>`
    result.innerHTML=`<strong>${right?'回答正确':'再想一步 · 已记入错题本'}</strong>
      ${hint?`<p>可能的错因　${hint[0]} <button data-go="${hint[1]}">复习 CH${hint[1]}</button></p>`:''}
      <p>${wrong==='#'?'参考数值':'参考答案'}为 ${answer}。${why}</p>
      ${right?'':`<p class="tip">${lesson.risk}</p><button data-retry>重新作答</button>`}
      ${right||idx===0?after:'<button data-tab="1">回到探究</button>'}
      ${reviewMode?'<button data-action="mistakes">返回错题本</button>':''}`
    if(result.getBoundingClientRect().bottom>innerHeight)result.scrollIntoView({block:'nearest'})
    refreshTabs()
  }
  function lab(){
    const {points,risk}=lesson
    const model=currentModel()
    const switcher=chemTransfers[lesson.id]?`<fieldset class="switch"><legend>选择探究任务</legend>
      <button data-model="base" aria-pressed="${!transfer}">原理分析</button>
      <button data-model="more" aria-pressed="${transfer}">迁移配平</button></fieldset>`:''
    return `${switcher}<div class="row"><h2>${model.name}</h2><button data-reset>还原</button></div>
      <p>${points}</p><div class="lab">
      <div class="controls">${model.controls.map((c,i)=>`
      <div class="control">${c.labels?`<fieldset><legend>${c.title}</legend>${c.labels.map((label,k)=>`<button data-control="${i}" data-option="${k}" aria-pressed="${settings[i]===k}">${label}</button>`).join('')}</fieldset>`:
        `<label for="slider${i}">${c.title}<output id="out${i}">${settings[i]}</output></label><input type="range" id="slider${i}" data-slider="${i}" min="${c.min}" max="${c.max}" step="${c.interval}" value="${settings[i]}">`}</div>`).join('')}</div>
      <div id="result" aria-live="polite"></div></div>
      <p class="tip"><strong>易错提醒　</strong>${risk}</p>
      <button class="primary" data-explore>我已核对结果，开始练习 →</button>`
  }
  function result(){
    const m=currentModel().run(...settings)
    $('#result').innerHTML=`<small>${m.key}</small><strong>${m.value}</strong>
      ${m.table.map(([k,v])=>`<div class="row"><span>${k}</span><b>${v}</b></div>`).join('')}
      <p>${m.note}</p>`
  }
  function gate(){
    const n=record.solved.slice(1).filter(Boolean).length
    const ready=n===5&&record.explored&&record.diagnosed
    if(ready) { record.passed=true;save() }
    const next=lessons[Number(lesson.id)]
    return `<h2>${ready?'本课已通关':'还差几步'}</h2>
      <p>已通过 ${n} / 5 级变式。诊断只用于发现误区，答错后可随时回看。</p>
      <button class="unit-link" data-group="${lesson.unit}">本单元复习与通关 →</button>
      <div class="checklist">${[['完成诊断',record.diagnosed],['核对探究结果',record.explored],['五级全部答对',n===5]].map(([task,done],i)=>`<button data-tab="${i}">${done?'✓　':'去完成　'}${task}</button>`).join('')}</div>
      <p class="tip">${lesson.risk}</p>
      ${ready&&next?`<button class="primary" data-go="${next.id}">下一课　${next.title} →</button>`:'<button data-action="mistakes">查看错题本</button>'}`
  }
  function refreshTabs(){
    const done=[record.diagnosed,record.explored,record.solved.slice(1).every(Boolean),record.passed]
    $('#tabs').innerHTML=['诊断','探究','变式','通关'].map((s,i)=>`<button data-tab="${i}" aria-pressed="${tab===i}"><span>${done[i]?'✓':pad(i+1)}</span>${s}</button>`).join('')
  }
  function render(){
    let content
    if(tab===0)content='<h2>先判断，再验证</h2>'+question(0)
    if(tab===1)content=lab()
    if(tab===2)content=`<div class="row levels"><h2>第 ${level} 级</h2><div>${[1,2,3,4,5].map(i=>`<button data-level="${i}" aria-label="第${i}级${record.solved[i]?'已通过':''}" aria-pressed="${i===level}">${record.solved[i]?'✓':i}</button>`).join('')}</div></div>`+question(level)
    if(tab===3)content=gate()
    refreshTabs()
    $('#stage').innerHTML=content
    if(tab===1)result()
  }
  // 原练习与章节复习共用一份持久化状态，错题数和历史次数分别计算。
  const groupName = g => g<=11?'单元 '+pad(g)+'　'+units[g]:g===12?'迁移 A　组成、反应与守恒':'迁移 B　实验、资源与社会'
  const setFor = g => chemReview.filter(q=>q.group===g)
  const itemFor = id => chemReview.find(q=>q.id===id)
  const stat = id => {
    const value=state.review?.[id]
    return {solved:value?.solved===true,errors:Number.isSafeInteger(value?.errors)?value.errors:0}
  }
  function wrongItems(){
    const all=[]
    for(const l of lessons){
      const r=recordFor(l.id)
      r.errors.forEach((n,i)=>{
        if(n>0)all.push({key:l.id+'-'+i,pending:r.pending[i],count:n,
          caption:'CH'+l.id+' · '+(i?'第 '+i+' 级':'诊断'),text:l.qs[i][0],attrs:'data-review="'+l.id+'" data-idx="'+i+'"'})
      })
    }
    for(const q of chemReview){
      const s=stat(q.id)
      if(s.errors>0)all.push({key:q.id,pending:!s.solved,count:s.errors,caption:q.id+' · '+q.category,text:q.question,attrs:'data-retest="'+q.id+'"'})
    }
    return all
  }
  function displayModal(title,content){
    $('#review h2').textContent=title
    $('#entries').innerHTML=content
    if(!$('#review').open)$('#review').showModal()
    $('#review').scrollTop=0
    $('#review h2').focus({preventScroll:true})
  }
  function mistakes(mode='open'){
    const all=wrongItems()
    const waiting=all.filter(x=>x.pending)
    const list=mode==='all'?all:waiting
    const tabs=`<div class="subnav"><button data-wrong="open" aria-pressed="${mode==='open'}">待订正 ${waiting.length}</button>
      <button data-wrong="all" aria-pressed="${mode==='all'}">全部记录 ${all.length}</button></div>`
    displayModal('错题本',tabs+list.map(x=>`<button ${x.attrs}><small>${x.caption}　·　${x.pending?'待订正':'已订正'}　·　错 ${x.count} 次</small>${x.text}</button>`).join('')+
      (list.length?'':all.length?'<p>待订正题目已清空。可切换到全部记录再次练习。</p>':'<p>还没有错题。答错后可以在这里逐题重试。</p>')+
      '<button data-hub>单元测与跨单元迁移 →</button>')
  }
  function groupSummary(g){
    const qs=setFor(g),done=qs.filter(q=>stat(q.id).solved).length
    const todo=lessons.filter(l=>l.unit===g&&!isDone(l.id))
    return {qs,done,todo,passed:done===qs.length&&!todo.length}
  }
  function hub(){
    const cards=g=>{
      const {qs,done,todo,passed}=groupSummary(g)
      return `<button data-group="${g}"><small>${passed?'已通关':g<=11?'课内待通关 '+todo.length+' 课':'综合应用'}　·　答对 ${done} / ${qs.length}</small>
        ${groupName(g)}<progress max="${qs.length}" value="${done}" aria-label="答对题数"></progress></button>`
    }
    const summary=units.slice(1).filter((_,i)=>groupSummary(i+1).passed).length
    displayModal('复习与通关',`<p class="tip">已通过 ${summary} / 11 个单元。单元内每课通关、单元测全对，即可通过本单元。两组迁移测试独立计分。</p>
      <div class="subnav"><button data-wrong="open">待订正 ${wrongItems().filter(x=>x.pending).length}</button><button data-group="${lesson.unit}">当前单元</button></div>
      ${cards(12)}${cards(13)}<h3>按教材单元复习</h3>${units.slice(1).map((_,i)=>cards(i+1)).join('')}`)
  }
  function group(g){
    const {qs,done,todo,passed}=groupSummary(g)
    const next=qs.find(q=>!stat(q.id).solved)
    displayModal(groupName(g),`<button data-hub>← 复习总览</button>
      <h3>${passed?'已通关':next?'已答对 '+done+' / '+qs.length:'单元测全对，继续完成课内学习'}</h3>
      ${next?`<button class="primary" data-quiz="${next.id}">继续作答　${next.id} →</button>`:''}
      ${todo.length?`<p>课内待通关</p><div class="subnav">${todo.map(l=>`<button data-return="${l.id}">CH${l.id}</button>`).join('')}</div>`:''}
      ${qs.map((q,i)=>`<button data-quiz="${q.id}"><small>${q.id} · ${stat(q.id).solved?'已答对':stat(q.id).errors?'待订正':'未答'} · ${q.links.map(id=>'CH'+id).join(' ＋ ')}</small>${i+1}　${q.question}</button>`).join('')}`)
  }
  let activeQuiz=null
  function quiz(id,fromMistakes=false){
    const q=itemFor(id)
    activeQuiz={q,fromMistakes,answered:false}
    let field
    if(q.kind==='formula'||q.kind==='number'){
      const formula=q.kind==='formula'
      const help=formula?'区分大小写，可用普通数字或下标，省略系数 1':'只填数值，不加单位'
      field=`<form id="quiz-form"><label for="quiz-input">${help}</label><input id="quiz-input" maxlength="32" spellcheck="false" autocapitalize="off" inputmode="${formula?'text':'decimal'}" required autocomplete="off"><button class="primary">提交答案</button></form>`
    }else{
      const options=[q.answer,q.kind,q.extra]
      for(let i=options.length-1;i>0;i--){
        const k=Math.floor(Math.random()*(i+1))
        ;[options[i],options[k]]=[options[k],options[i]]
      }
      field=options.map((v,i)=>`<button data-response="${i}">${v}</button>`).join('')
    }
    displayModal(q.id+' · '+(q.group<12?'单元测':'迁移测试'),
      `<button data-group="${q.group}">← ${groupName(q.group)}</button>
      <p class="question">${q.question}</p>${field}<div id="quiz-answer" role="status"></div>`)
  }
  function gradeQuiz(value){
    if(!activeQuiz||activeQuiz.answered)return
    const {q,fromMistakes}=activeQuiz
    const output=$('#quiz-answer')
    const numeric=q.kind==='number',formula=q.kind==='formula'
    const normalized=numeric?value.normalize('NFKC').trim():formula?value.trim().replace(/[₀-₉]/g,c=>c.normalize('NFKC')).replace(/（/g,'(').replace(/）/g,')'):value
    if(numeric&&!/^\d+(?:\.\d+)?$/.test(normalized)){output.textContent='请填写非负数值，不加单位。';return}
    if(!normalized){output.textContent='请先填写答案。';return}
    activeQuiz.answered=true
    const correct=numeric?Number(normalized)===Number(q.answer):normalized===q.answer
    const prior=stat(q.id)
    state.review[q.id]={solved:correct,errors:prior.errors+Number(!correct)}
    save()
    document.querySelectorAll('#quiz-form input,#quiz-form button,[data-response]').forEach(el=>el.disabled=true)
    const sameCase=formula&&normalized.toLowerCase()===q.answer.toLowerCase()
    const detail=sameCase?'请检查元素符号的大小写。':numeric||formula?q.extra:'回到题干核对判断依据'
    const next=setFor(q.group).find(x=>!stat(x.id).solved&&x.id!==q.id)
    output.className=correct?'yes':'no'
    output.innerHTML=`<strong>${correct?'回答正确':'已记入错题本'} · ${q.category}</strong>
      ${correct?'':`<p>再检查　${detail}</p>`}
      <p>答案为 ${q.answer}。${q.why}</p>
      ${correct?'':`<button ${fromMistakes?'data-retest':'data-quiz'}="${q.id}">重新作答</button>`}
      ${fromMistakes?'<button data-wrong="open">返回待订正</button>':''}
      ${next?`<button class="primary" data-quiz="${next.id}">继续　${next.id} →</button>`:`<button class="primary" data-group="${q.group}">查看通关情况 →</button>`}
      <div class="subnav">${q.links.map(id=>`<button data-return="${id}">复习 CH${id}</button>`).join('')}</div>`
    output.scrollIntoView({block:'nearest'})
  }
  $('#entries').addEventListener('submit',e=>{
    if(e.target.id!=='quiz-form')return
    e.preventDefault()
    gradeQuiz($('#quiz-input').value)
  })
  $('#stage').addEventListener('submit',e=>{
    e.preventDefault()
    const input=e.target.querySelector('input')
    const value=input.value.normalize('NFKC').trim()
    if(!/^\d+(?:\.\d+)?$/.test(value)){$('#feedback').textContent='请填写非负数值，不加单位。';input.focus();return}
    respond(Number(value)===Number(lesson.qs[level][1]),Number(value))
  })
  $('#stage').addEventListener('input',e=>{
    const i=e.target.dataset.slider
    if(i===undefined)return
    settings[i]=Number(e.target.value)
    $('#out'+i).value=settings[i]
    result()
  })
  document.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(!button)return
    const d=button.dataset
    if('hub' in d)return hub()
    if('group' in d)return group(+d.group)
    if('wrong' in d)return mistakes(d.wrong)
    if('quiz' in d)return quiz(d.quiz)
    if('retest' in d)return quiz(d.retest,true)
    if('response' in d)return gradeQuiz(button.textContent)
    if('return' in d){$('#review').close();openLesson(d.return);return go(1)}
    if('go' in d)return openLesson(d.go)
    if('tab' in d)return go(+d.tab)
    if('level' in d){tab=2;level=+d.level;reviewMode=false;feedback=null;return render()}
    if('choice' in d)return respond(d.choice==='1')
    if('retry' in d){feedback=null;return render()}
    if('model' in d)transfer=d.model==='more'
    if('reset' in d||'model' in d){settings=currentModel().controls.map(c=>c.start);return render()}
    if('control' in d){
      settings[+d.control]=+d.option
      button.parentElement.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===button)))
      return result()
    }
    if('explore' in d){record.explored=true;save();return go(2)}
    if('review' in d){$('#review').close();return openLesson(d.review,+d.idx)}
    if(d.action==='mistakes'||button.id==='mistakes')return mistakes()
    if(button.id==='home')return openLesson('01')
    if(button.id==='clear'){$('#search').value='';catalog();$('#search').focus()}
    if(button.classList.contains('toc-toggle'))drawer(!$('#catalog').classList.contains('open'))
  })
  $('#search').addEventListener('input',catalog)
  document.addEventListener('keydown',e=>{if(e.key==='Escape')drawer(false)})
  window.addEventListener('hashchange',()=>openLesson(hashId()||'01'))
  openLesson(hashId()||state.last||'01')
})()
