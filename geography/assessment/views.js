function numberField(name){
  return '<input class="numeric" type="text" inputmode="decimal" maxlength="20" name="'+name+'" aria-label="按题干单位填写数字" autocomplete="off" placeholder="只填数字，可填小数">'
}
function progressOf(pack){return pack.variants.filter(k=>state.passed[k]).length}
function practicePage(pack){
  const {r,variants,chapter}=pack
  bookIndex=books.indexOf(r.book)
  const index=course.indexOf(r)
  const next=course[index+1]
  const firstOpen=()=>variants.findIndex(k=>!state.passed[k])
  root.innerHTML='<div class="compact"><div class="intro"><div><a class="eyebrow" href="#lesson/'+r.id+'">← '+r.id+'　/　返回知识卡</a><h1>'+r.title+'</h1></div><small>'+r.book+'</small></div><section class="card practice"><div id="progress"></div><div id="quiz"></div></section>'+
    '<div class="task-actions"><a class="text-link" href="#exam/'+chapter.id+'">本章独立测验 · '+chapter.questions.length+' 题 ↗</a>'+
    (next?'<a class="text-link" href="#lesson/'+next.id+'">下一课 · '+next.title+' →</a>':'')+'</div></div>'
  const progress=root.querySelector('#progress'), target=root.querySelector('#quiz')
  function stage(i){
    const locked=firstOpen()
    progress.innerHTML='<div class="row"><strong>五级变式</strong><small>通关 '+progressOf(pack)+' / 5</small></div><div class="path levels">'+
      variants.map((k,j)=>'<button data-level="'+(j+1)+'" '+(i===j?'aria-current="step" ':'')+
        (locked>=0&&j>locked?'disabled ':'')+'class="'+(state.passed[k]?'done':'')+'">'+labTitles[j+1]+(state.passed[k]?' ✓':'')+'</button>').join('')+'</div>'
    progress.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>stage(j))
    if(i===-1){
      const n=variants.filter(k=>state.errors[k]).length
      target.innerHTML='<div class="finish"><small class="eyebrow">5 / 5　完成</small><h2>本课五级已通关</h2>'+
        (n?'<p>还有 '+n+' 道变式需要独立重答。</p><a class="primary" href="#review">去回练 →</a>':'<p>可以重选任一级复习，或在章测中独立作答。</p>')+'</div>'
    }else quiz(target,variants[i],()=>stage(firstOpen()),i===4?'查看通关结果':'继续挑战')
  }
  stage(firstOpen())
}
function newExam(chapter,previous){
  const order={}
  for(const k of chapter.questions){
    const item=registry.get(k)
    if(item.options)order[k]=permute(item.options)
  }
  return {answers:{},order,submitted:false,best:previous?.best??null}
}
function restoreExam(chapter,raw){
  if(!raw||typeof raw!=='object')return null
  const exam=newExam(chapter)
  for(const k of chapter.questions){
    const opts=registry.get(k).options
    const value=raw.answers?.[k]
    if(opts){
      const order=raw.order?.[k]
      if(Array.isArray(order)&&order.length===opts.length&&opts.every(x=>order.includes(x)))exam.order[k]=order
      if(opts.includes(value))exam.answers[k]=value
    }else if(typeof value==='string'&&normalizeNumber(value)!==null)exam.answers[k]=normalizeNumber(value)
  }
  if(Number.isInteger(raw.best)&&raw.best>=0&&raw.best<=chapter.questions.length)exam.best=raw.best
  exam.submitted=raw.submitted===true&&chapter.questions.every(k=>exam.answers[k]!==undefined)
  return exam
}
function examScore(chapter,exam){
  return chapter.questions.filter(k=>exam.answers[k]===registry.get(k).correct).length
}
function examIndex(){
  let prev=''
  const body=Array.from(assessment.chapters.values(),chapter=>{
    const exam=state.exams[chapter.id], total=chapter.questions.length
    const header=prev===chapter.book?'':'<h2>'+chapter.book+'</h2>'
    prev=chapter.book
    const n=exam?Object.keys(exam.answers).length:0
    const result=exam?.submitted?'最近 '+examScore(chapter,exam)+' / '+total:n?'已答 '+n+' / '+total:total+' 题'
    const best=exam?.best!=null?' · 最高 '+exam.best+' / '+total:''
    return header+'<a class="entry" href="#exam/'+chapter.id+'"><div><strong>'+chapter.title+'</strong><small>'+result+best+'</small></div><span class="status">'+(exam?.submitted?'看解析':n?'继续':'开始')+' →</span></a>'
  }).join('')
  root.innerHTML='<div class="compact"><div class="intro"><div><small class="eyebrow">四册　/　'+assessment.chapters.size+' 章</small><h1>独立章测</h1></div><small>先完成整章，交卷后看解析。</small></div><div id="list">'+body+'</div></div>'
}
function examPage(chapter){
  const {id,questions}=chapter
  const exam=state.exams[id]??=newExam(chapter)
  const total=questions.length
  const intro='<div class="intro"><div><a class="eyebrow" href="#exams">← 全部章测　/　'+chapter.book+'</a><h1>'+chapter.title+'</h1></div></div>'
  if(exam.submitted){
    const score=examScore(chapter,exam)
    const details=questions.map((k,i)=>{
      const item=registry.get(k),ok=exam.answers[k]===item.correct
      return '<section class="card answer-card '+(ok?'right':'wrong')+'"><strong>'+(i+1)+'　'+(ok?'答对':'需回练')+'</strong><h3>'+item.prompt+'</h3>'+paperEvidence(k)+'<p>你的答案　'+exam.answers[k]+'</p>'+
        (ok?'':'<p><b>正确答案　'+item.correct+'</b></p>')+'<p>'+item.why+'。</p><a href="#'+item.topic+'" class="text-link">'+item.name.split(' · ')[0]+' ↗</a></section>'
    }).join('')
    const errors=questions.filter(k=>state.errors[k]).length
    root.innerHTML='<div class="compact">'+intro+'<section class="card result"><h2>本次答对 '+score+' / '+total+'</h2><p>本章最高 '+exam.best+' / '+total+'。'+(errors?'还有 '+errors+' 题待回练。':'')+'</p>'+
      '<div class="task-actions"><button class="primary" id="retake">重新测验</button>'+(errors?'<a class="text-link" href="#review">独立回练 →</a>':'')+'</div></section>'+details+'</div>'
    root.querySelector('#retake').onclick=()=>{state.exams[id]=newExam(chapter,exam);sync();examPage(chapter)}
    window.scrollTo(0,0)
    return
  }
  // Do not mount explanations, hints or answer classes until all answers are submitted.
  root.innerHTML='<div class="compact">'+intro+'<p>共 '+total+' 题。可修改答案，离开前自动保存到当前浏览器。交卷后显示解析。</p>'+
    questions.map((k,i)=>{
      const item=registry.get(k)
      return '<section class="card exam-item" role="group" aria-labelledby="'+k+'"><small>第 '+(i+1)+' 题　/　'+(item.options?'单选':'填数')+'</small><h3 id="'+k+'">'+item.prompt+'</h3>'+paperEvidence(k)+
        (item.options?'<div class="choices">'+options(item,exam.order[k])+'</div>':numberField(k))+'</section>'
    }).join('')+'<div class="submit-bar"><span id="completion" role="status"></span><button class="primary" id="submit-exam">交卷看解析</button></div></div>'
  const cards=root.querySelectorAll('.exam-item')
  const answered=()=>questions.filter(k=>exam.answers[k]!==undefined).length
  const status=root.querySelector('#completion')
  function update(i){
    cards[i]?.classList.remove('missing')
    status.textContent='已答 '+answered()+' / '+total
    sync()
  }
  cards.forEach((card,i)=>{
    const k=questions[i]
    const input=card.querySelector('input')
    if(input){
      input.value=exam.answers[k]??''
      input.oninput=()=>{
        const answer=normalizeNumber(input.value)
        if(answer===null)delete exam.answers[k]
        else exam.answers[k]=answer
        input.setAttribute('aria-invalid',String(answer===null&&input.value!==''))
        update(i)
      }
    }else{
      const buttons=card.querySelectorAll('button')
      const mark=()=>buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.querySelector('b').textContent===exam.answers[k])))
      buttons.forEach(b=>b.onclick=()=>{exam.answers[k]=b.querySelector('b').textContent;mark();update(i)})
      mark()
    }
  })
  update()
  root.querySelector('#submit-exam').onclick=()=>{
    if(exam.submitted)return
    const missing=questions.findIndex(k=>exam.answers[k]===undefined)
    if(missing!==-1){
      const card=cards[missing]
      status.textContent='请完成第 '+(missing+1)+' 题'
      card.classList.add('missing')
      card.querySelector('button,input').focus({preventScroll:true})
      card.scrollIntoView({block:'center'})
      return
    }
    exam.submitted=true
    exam.best=Math.max(exam.best??0,examScore(chapter,exam))
    for(const k of questions)if(exam.answers[k]!==registry.get(k).correct)state.errors[k]=(state.errors[k]||0)+1
    sync()
    examPage(chapter)
  }
}
