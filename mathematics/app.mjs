import {parseCourse,books,sources,oldLabs,numberInput,correctNumber} from './course.mjs'
import {config,draw} from './labs.mjs'

const el=id=>document.getElementById(id)
const read=async name=>{
  const response=await fetch(new URL(name+'.txt',import.meta.url))
  if(!response.ok) throw Error(name+' '+response.status)
  return response.text()
}
let chapters,lessons
const key='learning-mate.math.v1'
let saved={ok:{},errors:{},last:1,order:{}}
let persistent=true
try {
  const existing=JSON.parse(localStorage.getItem(key))
  if(existing?.ok && existing.errors && existing.order) saved=existing
} catch { persistent=false }
let current,chapter,tab,level,attempt
const trainKey=(c,i)=>'L'+c.id+'-'+i
const exitKey=c=>'X'+c.id
const nextLevel=c=>c.levels.findIndex((_,i)=>!saved.ok[trainKey(c,i)])
const passed=c=>!!saved.ok[exitKey(c)] && nextLevel(c)<0
const itemKey=()=>tab==='learn'?current.id:tab==='train'?trainKey(chapter,level):exitKey(chapter)
function save(){
  try { localStorage.setItem(key,JSON.stringify(saved)) } catch {persistent=false}
  const n=chapters.filter(passed).length
  el('count').textContent=n+' / 34 章通关'
  el('done').value=n
  el('errors').querySelector('b').textContent=Object.keys(saved.errors).length
  if(!persistent) el('status').textContent='无法写入本机，进度仅本次有效'
}
const action=(title,fn,cls='')=>{
  const btn=document.createElement('button')
  btn.type='button'
  btn.className=cls
  btn.textContent=title
  btn.onclick=fn
  return btn
}
function jump(n,t='learn',i){
  const target=lessons[n-1] || lessons[0]
  history.pushState(null,'','#'+target.id)
  show(target,t,i)
  el('intro').scrollIntoView({block:'nearest'})
}
function openRoute(){
  const target=lessons.find(i=>i.id===location.hash.slice(1)) || lessons[saved.last-1] || lessons[0]
  show(target,'learn')
}
function show(item,t,i){
  current=item
  chapter=chapters[item.chapter-1]
  saved.last=current.n
  save()
  el('intro').innerHTML='<small>'+books[chapter.book]+'　/　第 '+chapter.id+' 章　'+chapter.name+'　/　'+item.section+'　·　'+item.id+'</small><h1>'+item.title+'</h1><small>前置　'+chapter.prerequisites+'</small>'
  el('source').innerHTML='<a target="_blank" rel="noreferrer" href="'+sources[chapter.book]+'">人教修订版 · 目录 ↗</a>'+(chapter.book===5?'　九下目录待核':'')
  renderNav()
  el('preview').replaceChildren()
  if(item.n>1) el('preview').append(action('← 上一课',()=>jump(item.n-1)))
  const next=lessons[item.n]
  el('preview').append(next?action('下一课　'+next.title+' →',()=>jump(next.n)):action('回看错题 →',review))
  el('links').replaceChildren()
  for(const [title,url] of oldLabs[chapter.id]||[]){
    const link=document.createElement('a')
    link.href=url; link.target='_blank'; link.rel='noreferrer'
    link.textContent=title+' ↗'
    el('links').append(link)
  }
  renderLab()
  choose(t,i)
}
function renderNav(){
  el('books').replaceChildren(...books.map((b,i)=>action(b[0]+b[3],()=>jump(chapters[i*6].items[0].n),chapter.book===i?'active':'')))
  el('chapters').replaceChildren(...chapters.filter(c=>c.book===chapter.book).map(c=>{
    const btn=action('',()=>jump(c.items[0].n),c===chapter?'active':'')
    btn.innerHTML='<b>'+String(c.id).padStart(2,'0')+'</b>'+c.name+(passed(c)?' ✓':'')
    return btn
  }))
  el('lessons').replaceChildren(...chapter.items.map((i,j)=>{
    const btn=action('第'+(j+1)+'课'+(saved.ok[i.id]?' ✓':''),()=>jump(i.n),i===current?'active':'')
    btn.title=i.title; btn.setAttribute('aria-label',btn.textContent+' '+i.title)
    return btn
  }))
  for(const name of ['chapters','lessons']){
    const nav=el(name), selected=nav.querySelector('.active')
    if(nav.scrollWidth>nav.clientWidth) nav.scrollLeft+=selected.getBoundingClientRect().left-nav.getBoundingClientRect().left-8
  }
}
function renderLab(){
  const [name,...settings]=config(chapter.id,current.n)
  const svg=el('scene')
  el('labName').textContent=name
  const sliders=settings.map((s,i)=>{
    const row=document.createElement('label')
    row.innerHTML='<div class="row">'+s.name+'<output></output></div><input type="range">'
    const input=row.querySelector('input')
    input.setAttribute('aria-label',s.name)
    Object.assign(input,{min:s.min,max:s.max,step:s.step,value:s.start})
    input.oninput=()=>{
      if(i===0 && [23,26,27].includes(chapter.id) && input.valueAsNumber===0){
        input.value=Number(row.querySelector('output').value)>0?-1:1
      }
      update()
    }
    return row
  })
  function update(){
    const values=sliders.map(row=>{
      const val=row.querySelector('input').valueAsNumber
      row.querySelector('output').value=val
      return val
    })
    const [image,result,description]=draw(chapter.id,values,current.n)
    svg.innerHTML=image
    svg.setAttribute('aria-label',name+'，'+result+'，'+description)
    el('numbers').replaceChildren(...[result,description].map((s,i)=>{
      const node=document.createElement(i?'p':'strong');node.textContent=s;return node
    }))
  }
  el('controls').replaceChildren(...sliders)
  const draggable=[1,15,21,22,23,26,27].includes(chapter.id) && current.n>2
  svg.classList.toggle('drag',draggable)
  svg.onpointerdown=svg.onpointermove=svg.onpointerup=null
  if(draggable){
    const drag=e=>{
      const px=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x
      const ctrl=sliders.at(-1).querySelector('input')
      ctrl.value=chapter.id===21?(px-65)/31:(px-220)/(chapter.id>=22?22:40)
      update()
    }
    svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);drag(e)}
    svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))drag(e)}
    svg.onpointerup=e=>{if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId)}
  }
  update()
}
function choose(t,i){
  tab=t
  level=i??(nextLevel(chapter)<0?4:nextLevel(chapter))
  attempt=null
  for(const btn of el('tabs').children)btn.classList.toggle('active',btn.dataset.tab===tab)
  renderQuestion()
}
function mark(ok,answer){
  const id=itemKey()
  if(ok){
    saved.ok[id]=true
    delete saved.errors[id]
  } else {
    delete saved.ok[id]
    if(tab==='train')delete saved.ok[exitKey(chapter)]
    saved.errors[id]={n:current.n,tab,level,count:(saved.errors[id]?.count||0)+1}
  }
  attempt={ok,answer}
  save(); renderNav(); renderQuestion()
}
function renderQuestion(){
  const box=el('question'),diagnosis=tab==='learn'
  box.replaceChildren()
  if(tab==='exit' && nextLevel(chapter)>=0){
    box.innerHTML='<h2>先完成本章的五级变式</h2><p>通关时有一道独立新题。答对后，进度条才会增加。</p>'
    box.append(action('去第 '+(nextLevel(chapter)+1)+' 级',()=>choose('train'),'cta'))
    return
  }
  const item=diagnosis?current:tab==='train'?chapter.levels[level]:chapter.exit
  if(tab==='train'){
    const nav=document.createElement('div')
    nav.id='levels'
    chapter.levels.forEach((_,i)=>{
      const done=saved.ok[trainKey(chapter,i)]
      const btn=action((i+1)+(done?' ✓':''),()=>choose('train',i),i===level?'active':'')
      btn.disabled=i>nextLevel(chapter) && nextLevel(chapter)>=0 && !done
      btn.setAttribute('aria-label','第'+(i+1)+'级')
      nav.append(btn)
    })
    box.append(nav)
  }
  const prompt=document.createElement('div')
  prompt.innerHTML='<small>'+(diagnosis?'本课诊断 · 单选':tab==='train'?'本章变式 · 第 '+(level+1)+' 级':'本章通关 · 独立作答')+
    (saved.ok[itemKey()]?'　✓ 已答对':'')+'</small><h2>'+item.question+'</h2>'
  box.append(prompt)
  if(diagnosis){
    if(!saved.order[item.id]) {
      saved.order[item.id]=Math.floor(Math.random()*3)+1
      save()
    }
    const choices=[item.wrong1,item.wrong2]
    choices.splice(saved.order[item.id]-1,0,item.answer)
    choices.forEach((value,i)=>{
      const state=attempt?(value===item.answer?' good':value===attempt.answer?' bad':''):''
      const btn=action('',()=>mark(value===item.answer,value),'choice'+state)
      btn.innerHTML='<span>'+('ABC'[i])+'</span>'+value
      btn.disabled=!!attempt
      box.append(btn)
    })
  }else if(!attempt){
    const form=document.createElement('form')
    form.innerHTML='<input aria-label="数值答案" placeholder="只填数值，例如 −2 或 3/4" autocomplete="off" maxlength="32" required><p class="note">支持负数、小数和分数，省略单位。</p><button class="cta">检验答案</button>'
    const field=form.querySelector('input')
    field.oninput=()=>field.setCustomValidity('')
    form.onsubmit=e=>{
      e.preventDefault()
      if(!Number.isFinite(numberInput(field.value))){
        field.setCustomValidity('请输入有效数值，分母不能为零。')
        field.reportValidity()
      } else mark(correctNumber(field.value,item.answer),field.value)
    }
    box.append(form)
  }
  if(!attempt)return
  const feedback=document.createElement('div')
  feedback.className='feedback '+(attempt.ok?'good':'bad')
  const lines=[attempt.ok?(tab==='exit'?'本章已通关':'答对了'):'再试一次 · 已加入错题本',
    '你的答案　'+attempt.answer+'　正确答案　'+item.answer,item.explain]
  if(diagnosis)lines.push('留意　'+item.trap)
  feedback.replaceChildren(...lines.map((s,i)=>{
    const node=document.createElement(i?'p':'strong')
    node.textContent=s
    return node
  }))
  box.append(feedback)
  if(!attempt.ok) box.append(action('重新作答',()=>choose(tab,level),'cta'))
  else if(diagnosis)box.append(action('进入本章五级变式',()=>choose('train'),'cta'))
  else if(tab==='train')box.append(action(nextLevel(chapter)<0?'挑战通关题':'继续第 '+(nextLevel(chapter)+1)+' 级',()=>choose(nextLevel(chapter)<0?'exit':'train'),'cta'))
  else {
    const next=chapters[chapter.id]
    box.append(next?action('下一章 · '+next.name,()=>jump(next.items[0].n),'cta'):action('核对错题本',review,'cta'))
  }
}
function review(){
  const entries=Object.values(saved.errors)
  el('list').replaceChildren(...entries.map(entry=>{
    const i=lessons[entry.n-1],c=chapters[i.chapter-1]
    const task=entry.tab==='learn'?i:entry.tab==='train'?c.levels[entry.level]:c.exit
    const btn=action('',()=>{el('review').close();jump(entry.n,entry.tab,entry.level);el('tabs').scrollIntoView({block:'nearest'})})
    btn.innerHTML='<small>'+c.name+' · '+entry.count+' 次答错</small>'+task.question
    return btn
  }))
  if(!entries.length)el('list').textContent='还没有待重做的题。'
  el('review').showModal()
}
function bind(){
  el('search').oninput=e=>{
    const query=e.target.value.trim().toLowerCase(),panel=el('results')
    panel.hidden=!query
    if(!query)return
    const hits=lessons.filter(i=>[i.id,i.title,i.section,i.question,chapters[i.chapter-1].name,i.explain].join(' ').toLowerCase().includes(query))
    panel.replaceChildren(...hits.map(i=>action(i.id+'　'+i.title,()=>{
      e.target.value='';panel.hidden=true;jump(i.n)
    })))
    if(!hits.length)panel.textContent='没有找到相关课次，试试章节名。'
  }
  el('search').onfocus=()=>{if(el('search').value.trim())el('results').hidden=false}
  document.addEventListener('click',e=>{if(!e.target.closest('.search'))el('results').hidden=true})
  document.addEventListener('keydown',e=>{if(e.key==='Escape')el('results').hidden=true})
  el('errors').onclick=review
  el('close').onclick=()=>el('review').close()
  el('reset').onclick=renderLab
  for(const btn of el('tabs').children)btn.onclick=()=>choose(btn.dataset.tab)
  window.addEventListener('hashchange',openRoute)
}
try {
  const [content,practice,exits]=await Promise.all(['lessons','practice','exit'].map(read))
  ;({chapters,lessons}=parseCourse(content,practice))
  exits.trim().split(/\r?\n/).forEach((row,index)=>{
    const [question,answer,explain]=row.split('|')
    chapters[index].exit={question,answer,explain}
  })
  bind();openRoute()
} catch(error){
  el('question').textContent='未能载入数学课程。请用 HTTP 服务打开，检查三个题目文件。'
  console.error(error)
}
