import {modelFor} from './models.mjs'
import {readDrills,isRight,explainMiss,blindSet} from './progression.mjs'
import {parseCourse,books,sources,oldLabs,numberInput,correctNumber} from './course.mjs'
import {config,draw,walkDiagram} from './labs.mjs'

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
let frame=0, mode='top'
function stopWalk(){
  cancelAnimationFrame(frame)
  frame=0
  if(el('play'))el('play').textContent='播放'
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWalk()})
const trainKey=(c,i)=>'L'+c.id+'-'+i
const exitKey=c=>'X'+c.id
const nextLevel=c=>c.levels.findIndex((_,i)=>!saved.ok[trainKey(c,i)])
const passed=c=>!!saved.ok[exitKey(c)] && nextLevel(c)<0
const progressKey=(i)=>tab==='lesson'?current.drills[i].id:trainKey(chapter,i)
const missingStep=()=>tab==='lesson'?current.drills.findIndex(q=>!saved.ok[q.id]):nextLevel(chapter)
const itemKey=()=>tab==='learn'?current.id:tab==='lesson'?progressKey(level):tab==='train'?trainKey(chapter,level):exitKey(chapter)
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
  stopWalk()
  mode='top'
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
    const count=i.drills.filter(q=>saved.ok[q.id]).length
    const btn=action('第'+(j+1)+'课'+(count?' '+count+'/5':saved.ok[i.id]?' ✓':''),()=>jump(i.n),i===current?'active':'')
    btn.title=i.title; btn.setAttribute('aria-label',btn.textContent+' '+i.title)
    return btn
  }))
  for(const name of ['chapters','lessons']){
    const nav=el(name), selected=nav.querySelector('.active')
    if(nav.scrollWidth>nav.clientWidth) nav.scrollLeft+=selected.getBoundingClientRect().left-nav.getBoundingClientRect().left-8
  }
}
function renderLab(){
  stopWalk()
  const model=modelFor(current.n)
  const walking=current.n===122 && mode==='walk'
  const [name,...settings]=walking ? ['动点与面积图象',{name:'时间（秒）',min:0,max:20,start:0,step:.1}] : config(chapter.id,current.n)
  const modes=el('modes')
  modes.replaceChildren()
  if(current.n===122){
    for(const [key,text] of [['top','只走上边'],['walk','沿三边走']]){
      modes.append(action(text,()=>{mode=key;renderLab()},key===mode?'active':''))
    }
    if(walking){
      const play=action('播放',()=>{
        if(frame){stopWalk();return}
        const input=sliders[0].querySelector('input')
        const offset=input.valueAsNumber===20?0:input.valueAsNumber
        const start=performance.now()
        play.textContent='暂停'
        const tick=time=>{
          const value=Math.min(20,offset+Math.max(0,time-start)/1000)
          const was=input.value
          input.value=value
          if(input.value!==was)update()
          if(value===20)stopWalk()
          else frame=requestAnimationFrame(tick)
        }
        frame=requestAnimationFrame(tick)
      })
      play.id='play'
      modes.append(play)
    }
  }
  const svg=el('scene')
  el('labName').textContent=name
  const sliders=settings.map((s,i)=>{
    const row=document.createElement('label')
    row.innerHTML='<div class="row">'+s.name+'<output></output></div><input type="range">'
    const input=row.querySelector('input')
    input.setAttribute('aria-label',s.name)
    Object.assign(input,{min:s.min,max:s.max,step:s.step,value:s.start})
    input.oninput=()=>{
      stopWalk()
      if(!model && i===0 && [23,26,27].includes(chapter.id) && input.valueAsNumber===0){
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
    const [image,result,description]=walking?walkDiagram(values[0]):draw(chapter.id,values,current.n)
    svg.innerHTML=image
    svg.setAttribute('aria-label',name+'，'+result+'，'+description)
    el('numbers').replaceChildren(...[result,description].map((s,i)=>{
      const node=document.createElement(i?'p':'strong');node.textContent=s;return node
    }))
  }
  el('controls').replaceChildren(...sliders)
  const draggable=model?!!model.drag:[1,15,21,22,23,26,27].includes(chapter.id) && current.n>2
  svg.classList.toggle('drag',draggable)
  svg.classList.toggle('plane',!!model?.drag && [72,73,74,75,117,118,119,120,121,129,164,167,168,169,173,177,180].includes(current.n))
  svg.onpointerdown=svg.onpointermove=svg.onpointerup=null
  if(draggable){
    const drag=e=>{
      const {x:px,y:py}=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
      if(model?.drag){
        const moved=model.drag(px,py,sliders.map(row=>row.querySelector('input').valueAsNumber))
        moved.forEach((newVal,i)=>{if(Number.isFinite(newVal))sliders[i].querySelector('input').value=newVal})
        update()
        return
      }
      const ctrl=sliders.at(-1).querySelector('input')
      stopWalk()
      ctrl.value=walking?(px-250)/8:chapter.id===21?(px-65)/31:(px-220)/(chapter.id>=22?22:40)
      update()
    }
    svg.onpointerdown=e=>{e.preventDefault();svg.setPointerCapture(e.pointerId);drag(e)}
    svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))drag(e)}
    svg.onpointerup=e=>{if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId)}
  }
  update()
}
function choose(t,i){
  tab=t
  level=i??(missingStep()<0?4:missingStep())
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
    box.innerHTML='<h2>先完成本章的五级变式</h2><p>本课五级单独记录。完成五级章练，再答对本章独立通关题，章进度才会增加。</p>'
    box.append(action('去第 '+(nextLevel(chapter)+1)+' 级',()=>choose('train'),'cta'))
    return
  }
  const item=diagnosis?current:tab==='lesson'?current.drills[level]:tab==='train'?chapter.levels[level]:chapter.exit
  if(tab==='train'||tab==='lesson'){
    const nav=document.createElement('div')
    nav.id='levels'
    const group=tab==='lesson'?current.drills:chapter.levels
    group.forEach((_,i)=>{
      const done=saved.ok[progressKey(i)]
      const btn=action((i+1)+(done?' ✓':''),()=>choose(tab,i),i===level?'active':'')
      btn.disabled=i>missingStep() && missingStep()>=0 && !done
      btn.setAttribute('aria-label','第'+(i+1)+'级')
      nav.append(btn)
    })
    box.append(nav)
  }
  const prompt=document.createElement('div')
  prompt.innerHTML='<small>'+(diagnosis?'本课诊断 · 单选':tab==='lesson'?'本课递进 · 第 '+(level+1)+' 级':tab==='train'?'本章变式 · 第 '+(level+1)+' 级':'本章通关 · 独立作答')+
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
  }else if(item.binary && !attempt){
    for(const pick of ['是','否'])box.append(action(pick,()=>mark(isRight(item,pick),pick),'choice'))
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
  if(!diagnosis && !attempt.ok){
    const hint=explainMiss(item,attempt.answer,current)
    if(item.binary)lines.pop()
    if(tab==='lesson' || !hint.startsWith('回到本课'))lines.push(hint)
  }
  if(diagnosis){
    const feedbackByChoice={
      1:['先看约定的正方向。水面在参考线下，符号应取负。','水面与警戒线重合时才记零。'],
      2:['−7/14 可约成 −1/2，绝对值小于 1，不能取整。','0/7 是零，符合整数条件，但不属于负数。'],
      3:['若每小格表示 1 才能得到 −3。再看 0 到 1 分成几份。','刻度长度算对了。这里要从零向左走。'],
      4:['你填的是 a 本身，试把它关于原点对称。','相反数之和才是零，此处只取相反数。'],
      5:['还有原点另一侧的镜像点。','原点到自身距离为零，不能也算进来。'],
      6:['−7/4 在 −1 左侧。负数越靠左越小。','把 −1 写成 −4/4，比较分子。'],
      12:['−3² 的底数为 3，平方后外面的负号仍在。','（−3）² 为正，和前一项恰好抵消。'],
      59:['两边同除 −3 时翻转不等号。','12 除以 −3 结果是 −4。'],
      122:['矩形的面积要除以 2 才是题中三角形面积。','拖动点 P，观察它到下边的垂直距离。'],
      153:['方程有重根时，两次求得的点重合。','x＝3 时 y 刚好等于零。'],
      198:['4/9 对应每次抽完放回的情形。','2/3 是首次红球的概率，还要考虑第二次。']
    }
    if(!attempt.ok && feedbackByChoice[item.n]){
      lines.push('检查这一步　'+feedbackByChoice[item.n][attempt.answer===item.wrong1?0:1])
    }
    lines.push('留意　'+item.trap)
  }
  feedback.replaceChildren(...lines.map((s,i)=>{
    const node=document.createElement(i?'p':'strong')
    node.textContent=s
    return node
  }))
  box.append(feedback)
  if(!attempt.ok) {
    box.append(action('重新作答',()=>choose(tab,level),'cta'))
    const prerequisite=diagnosis?chapter.items[chapter.items.indexOf(current)-1]:tab==='lesson'?current:null
    if(prerequisite)box.append(action('回看 '+prerequisite.id+' · '+prerequisite.title,()=>jump(prerequisite.n),'note'))
  }
  else if(diagnosis)box.append(action('开始本课五级',()=>choose('lesson'),'cta'))
  else if(tab==='lesson'){
    const n=missingStep()
    box.append(action(n<0?'本课完成 · 去章练':'继续第 '+(n+1)+' 级',()=>choose(n<0?'train':'lesson'),'cta'))
    if(n<0 && lessons[current.n])box.append(action('下一课　'+lessons[current.n].title,()=>jump(current.n+1),'note'))
  }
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
    const task=entry.tab==='learn'?i:entry.tab==='lesson'?i.drills[entry.level]:entry.tab==='train'?c.levels[entry.level]:c.exit
    const btn=action('',()=>{el('review').close();jump(entry.n,entry.tab,entry.level);el('tabs').scrollIntoView({block:'nearest'})})
    btn.innerHTML='<small>'+c.name+' · '+entry.count+' 次答错</small>'+task.question
    return btn
  }))
  if(!entries.length)el('list').textContent='还没有待重做的题。'
  el('review').showModal()
}
function startExam(){
  stopWalk()
  const paper=el('paper'),sheet=el('sheet'),graded=el('graded')
  sheet.replaceChildren();graded.replaceChildren()
  saved.blind??={}
  const scope=el('scope').value
  const tests=blindSet(chapters,chapter.book,saved.blind,Math.random,scope,current.n)
  el('examTitle').textContent=books[chapter.book]+' · 五题盲测'
  el('examNotice').textContent=(scope==='single'?current.id+' 五题乱序作答。':'优先抽取盲测未见题。')+'数值题可填分数，判断题选择是或否。全部交卷后讲解。盲测不修改练习进度。'
  tests.forEach((task,i)=>{
    const label=document.createElement('label')
    label.textContent=(i+1)+'．'+task.question
    const field=document.createElement(task.binary?'select':'input')
    if(task.binary){
      field.append(new Option('请选择',''),new Option('是','是'),new Option('否','否'))
    }else field.maxLength=32
    field.required=true; field.autocomplete='off'
    field.oninput=()=>field.setCustomValidity('')
    label.append(field);sheet.append(label)
  })
  const finish=document.createElement('button')
  finish.className='cta'; finish.textContent='交卷并查看解析';sheet.append(finish)
  sheet.onsubmit=e=>{
    e.preventDefault()
    const values=Array.from(sheet.querySelectorAll('input, select'))
    for(const field of values){
      if(field.tagName==='INPUT' && !Number.isFinite(numberInput(field.value))){
        field.setCustomValidity('请填有效数值或分数，分母不能为零。');field.reportValidity();return
      }
    }
    let score=0
    tests.forEach((q,i)=>{
      const given=values[i].value,correct=isRight(q,given)
      if(correct)score++
      const result=document.createElement('div')
      result.className='feedback '+(correct?'good':'bad')
      result.textContent=(i+1)+'．'+q.question+'　作答 '+given+'，答案 '+q.answer+'。'+q.explain
      saved.blind[q.key]=(saved.blind[q.key]||0)+1
      graded.append(result)
    })
    sheet.replaceChildren()
    el('examNotice').textContent='本次答对 '+score+' / 5。结果单独计分。'
    graded.append(action('再测一组',startExam,'cta'))
    save();paper.scrollTop=0
  }
  if(!paper.open)paper.showModal()
  paper.scrollTop=0
}
function bind(){
  el('scope').onchange=startExam
  el('blind').onclick=startExam
  el('endExam').onclick=()=>el('paper').close()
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
  const [content,practice,exits,drills]=await Promise.all(['lessons','practice','exit','drills'].map(read))
  ;({chapters,lessons}=parseCourse(content,practice))
  exits.trim().split(/\r?\n/).forEach((row,index)=>{
    const [question,answer,explain]=row.split('|')
    chapters[index].exit={question,answer,explain}
  })
  readDrills(drills,lessons)
  bind();openRoute()
} catch(error){
  el('question').textContent='未能载入数学课程。请用 HTTP 服务打开，检查课程文件。'
  console.error(error)
}
