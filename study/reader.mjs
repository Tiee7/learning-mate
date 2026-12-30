import {point,dueAfterCorrection} from './learning.mjs'
import {selected} from './position.mjs'
import {storage,remember,trialSpace,status} from './state.mjs'
import {validate} from './contract.mjs'
const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search),frame=$('lesson')
let hint=''
const trial=params.get('from')==='review'
const store=storage(()=>trial?trialSpace(sessionStorage):localStorage,msg=>{hint=msg})
const filters=new URLSearchParams(params.get('filters')||'')
$('back').href=(params.get('from')==='review'?'review.html':'./')+(filters.size?'?'+filters:'')
if(params.get('from')==='student'){
  $('back').href='student.html?'+filters
  $('back').textContent='← 学习计划'
}
if(trial){
  $('back').textContent='← 独立核查'
  $('raw').hidden=true
  frame.setAttribute('sandbox','allow-scripts allow-same-origin')
  $('title').before(Object.assign(document.createElement('small'),{textContent:'教师试做 · 仅本标签页'}))
}
async function start(){
  const subject=params.get('s')
  if(!/^[a-z]+$/.test(subject))throw Error('学科不存在')
  const s=await (await fetch('./data/'+subject+'.json',{cache:'no-cache'})).json()
  validate(s)
  const id=params.get('id'),x=[...s.lessons,...s.groups].find(l=>l.id===id)
  const q=s.tasks.find(t=>t.owner===id&&t.key===params.get('q'))
  if(!x||x.kind==='draft'||s.id!==subject||!s.storage)throw Error('该课尚未接入')
  const unit=id.startsWith('@'),anchor=unit?s.lessons.find(l=>l.unit===x.id):x
  const exam=q?.kind==='exam',level=q?.level||0
  let route=x.route
  if(subject==='biology'&&q)route+='/'+(exam?q.key.split('-')[1]:level?'L'+level:'diagnose')
  if(subject==='biology'&&!q&&!unit&&['practice','points','lab'].includes(params.get('view')))route+='/'+params.get('view')
  if(subject==='physics'&&q&&q.track!=='scenario')route+='/'+(exam?'exam':unit?(level?'unit':'notes'):'practice')
  if(subject==='geography'&&level&&!unit)route='practice/'+id
  if(subject==='english'&&unit&&q){
    const lessons=s.lessons.filter(l=>l.unit===x.id)
    if(q.track==='typed')route=lessons[1].id
    else if(q.track==='workshop')route=lessons[level>3?2:3].id
    else route+=exam?'-3':level?'-2':''
  }
  const seminar=subject==='civics'&&q?.track==='seminar'
  const url=subject==='history'?'history.html#'+route:'../'+s.id+'/'+(seminar?'seminar.html':'')+'#'+route
  if(!trial){$('raw').href=url;$('raw').hidden=false}
  if(subject==='history')$('raw').textContent='审校页 ↗'
  $('title').textContent=document.title=s.name+' · '+x.title
  if(anchor)remember(store,s,anchor.id,'visit')
  function locate(id,key,view){
    if(trial)return
    point(store,s,id,key,view)
    const here=new URL(location.href)
    here.searchParams.set('id',id)
    for(const [k,v] of [['q',key],['view',view]])v?here.searchParams.set(k,v):here.searchParams.delete(k)
    if(here.href!==location.href)history.replaceState(null,'',here)
  }
  if(!trial){
    locate(id,q?.key,subject==='biology'?params.get('view'):null)
    let prior=status(store,s)
    window.addEventListener('storage',event=>{
      if(!event.key?.startsWith(s.storage))return
      const now=status(store,s)
      dueAfterCorrection(store,s,prior,now)
      prior=now
    })
  }
  const info=q?'定位至所在课或题组，依原页顺序解锁。':''
  const warn=()=>{$('warning').textContent=[x.hold||anchor?.hold||anchor?.note,info,hint].filter(Boolean).join('　')}
  warn()
  const bind=()=>{
    const d=frame.contentDocument
    if(!d?.body){hint='无法读取教材，请返回目录。';warn();return}
    const click=sel=>d.querySelector(sel)?.click()
    if(subject==='english'&&q){
      if(q.track==='typed')click('[data-act=drill-to][data-value="'+(level-1)+'"]')
      if(q.track==='workshop')click('[data-lab=to][data-index="'+(level-1)+'"]')
      if(q.track==='oral')click('[data-oral=level][data-index="'+(level-1)+'"]')
      if(q.track)d.querySelector(q.track==='typed'?'#drill':q.track==='oral'?'english-rehearsal':'english-workshop')?.scrollIntoView()
    }
    if(subject==='geography'&&q&&level&&!unit)click('[data-level="'+level+'"]')
    if(subject==='chinese'&&q?.track==='reading'){
      click('#evidence')
    }else if(subject==='chinese'&&q?.track==='writing'){
      click('[data-do=step][data-val="3"]')
    }else if(subject==='chinese'){
      click('[data-do=step][data-val="'+(unit?(exam?4:0):2)+'"]')
      if(!unit){
        click('[data-do=lesson][data-val="'+Number(id.slice(3))+'"]')
        if(q?.track==='decision'){
          const i=Number(id.slice(3))-1
          click('.case-entry [data-do=scenario]')
          click('[data-do=scenario][data-val="'+i+'-0"]')
          click('[data-do=scenario][data-val="'+i+'-'+(Number(q.key.slice(-1))-1)+'"]')
        }
        if(level)click('[data-do=jump][data-val="'+id+'-'+level+'"]')
      }
    }
    if(subject==='history'){
      if(id.startsWith('R')&&q){
        click('[data-caselevel="'+level+'"]')
        if(level)click('[data-casevariant="'+(q.track==='B'?1:0)+'"]')
      }else if(q?.track==='map'){
        d.querySelector('#atlasTask')?.scrollIntoView()
      }else if(q){
        click('[data-tab="'+(exam?3:2)+'"]')
        if(!exam)click('[data-level="'+level+'"]')
        if(q.track==='B')click('[data-variation="1"]')
      }
    }
    if(subject==='chemistry'&&q){
      if(unit){click('[data-hub]');click('[data-group="'+id.slice(1)+'"]');click('[data-quiz="'+q.key+'"]')}
      else {click('[data-tab="'+(level?2:0)+'"]');if(level)click('[data-level="'+level+'"]')}
    }
    if(subject==='mathematics'&&(unit||level)){
      // The math reader loads five text files after module evaluation.
      const ready=new MutationObserver(choose)
      function choose(){
        if(!d.querySelector('#question h2'))return
        ready.disconnect()
        click('[data-tab="'+(exam?'exit':unit?'train':'lesson')+'"]')
        if(level)click('#levels button:nth-child('+level+'):enabled')
      }
      ready.observe(d.querySelector('#question'),{subtree:true,childList:true})
      choose()
    }
    if(seminar){
      const choose=()=>{
        const target=d.querySelector('#levels [data-op=level][data-value="'+(level-1)+'"]')
        if(target){ready.disconnect();target.click()}
      }
      const ready=new MutationObserver(choose)
      ready.observe(d.body,{childList:true,subtree:true});choose()
    }else if(subject==='civics'&&q){
      click('[data-go="step-'+(exam?3:level?2:0)+'"]')
      if(level)click('[data-go="level-'+(level-1)+'"]')
    }
    // Follow native navigation without writing answers or forcing unlocked stages.
    let last=''
    function update(){
      const hash=frame.contentWindow.location.hash.slice(1)
      // The native biology reader changes its hash inside an iframe. Preserve the
      // stage and chapter on reload, without carrying a previous question into it.
      if(subject==='biology'){
        if(hash===last)return
        last=hash
        const [part,stage]=hash.split('/')
        const item=s.lessons.find(l=>l.route===part)||s.groups.find(g=>g.route===part)
        if(!trial)$('raw').href='../biology/#'+hash
        if(!item){
          $('title').textContent=document.title=s.name+' · 学科教材'
          $('warning').textContent=[anchor?.hold,hint].filter(Boolean).join('　')
          return
        }
        const lesson=item.kind==='lesson'?item:s.lessons.find(l=>l.unit===item.id)
        const target=stage==='diagnose'?'L0':stage
        const task=target&&s.tasks.find(t=>t.owner===item.id&&t.key===part+'-'+target)
        const next=new URL(location.href)
        next.searchParams.set('id',item.id)
        next.searchParams.delete('view')
        if(task)next.searchParams.set('q',task.key)
        else{
          next.searchParams.delete('q')
          if(['practice','points','lab'].includes(stage))next.searchParams.set('view',stage)
        }
        if(next.href!==location.href)history.replaceState(null,'',next)
        if(item===lesson)remember(store,s,lesson.id,'visit')
        locate(item.id,task?.key,next.searchParams.get('view'))
        $('title').textContent=document.title=s.name+' · '+item.title
        $('warning').textContent=[lesson?.hold||lesson?.note,task?info:'',hint].filter(Boolean).join('　')
        return
      }
      const active=subject==='chinese'?d.querySelector('[data-do="lesson"][aria-pressed=true]')?.dataset.val:''
      const cross=subject==='history'&&d.querySelector('#cross[open] [data-case][aria-current=true]')
      const key=active?'EPC'+active.padStart(3,'0'):cross?'R'+(Number(cross.dataset.case)+1):hash.replace(/^(?:lesson|practice)\//,'').split('/')[0]
      const current=s.lessons.find(l=>l.id===key)
      if(!current||id.startsWith('R')&&!cross&&key===x.route)return
      const task=selected(s,d,current)
      const token=key+'/'+(task?.key||hash)
      if(last===token)return
      const initial=!last
      last=token
      if(unit&&current.route===x.route&&!task)return
      if(initial&&current.id===id&&q&&!task)return
      remember(store,s,current.id,'visit')
      locate(task?.owner||key,task?.key)
      $('title').textContent=s.name+' · '+current.title
      $('warning').textContent=[current.hold||current.note,info,hint].filter(Boolean).join('　')
      if(!trial)$('raw').href=subject==='history'?'history.html#'+hash:'../'+s.id+'/#'+hash
    }
    const observer=new MutationObserver(update)
    observer.observe(d.body,{childList:true,subtree:true})
    frame.contentWindow.addEventListener('hashchange',update)
    if(subject==='biology')update()
    frame.contentWindow.addEventListener('pagehide',()=>observer.disconnect(),{once:true})
  }
  frame.onload=()=>{
    const d=frame.contentDocument
    if(trial&&d?.documentElement.dataset.trial!=='ready')d.addEventListener('trialready',bind,{once:true})
    else bind()
  }
  frame.src=trial?'trial.html?s='+(seminar?'seminar':subject)+'#'+route:url
}
start().catch(e=>{$('title').textContent='课程暂不可用';$('warning').textContent=e.message})
