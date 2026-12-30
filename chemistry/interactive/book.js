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
      errors:Array.from({length:6},(_,i)=>Number.isInteger(r.errors?.[i])?r.errors[i]:0)
    }
  }
  const save = () => {
    state.last=lesson.id
    state[lesson.id]=record
    try { localStorage.setItem(key,JSON.stringify(state)) } catch { volatileMode() }
    $('#counter').textContent=lessons.filter(l=>isDone(l.id)).length+' / 45 已通关'
    $('#mistakes').textContent='错题本 '+lessons.reduce((n,l)=>n+recordFor(l.id).errors.filter(Boolean).length,0)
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
  function mistakes(){
    const items=lessons.flatMap(l=>recordFor(l.id).errors.map((n,i)=>n?`
      <button data-review="${l.id}" data-idx="${i}"><small>CH${l.id} · ${i?'第 '+i+' 级':'诊断'}　/　答错 ${n} 次</small>${l.qs[i][0]}</button>`:''))
    $('#entries').innerHTML=items.join('')||'<p>还没有错题。完成诊断或练习后，答错的题会留在这里供重练。</p>'
    $('#review').showModal()
  }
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
