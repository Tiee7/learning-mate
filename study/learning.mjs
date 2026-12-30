// Local calendar dates avoid changes to due dates at midnight UTC or daylight saving boundaries.
export const markKey=s=>'learning-mate.study.v1.'+s.id
export const planKey=s=>'learning-mate.study.plan.v2.'+s.id
export const views=['practice','lab','points']
export function day(offset=0,now=new Date()){
  const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset,12)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function validDay(v){
  return typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
}
export function validPoint(s,p){
  if(!p||![...s.lessons,...s.groups].some(x=>x.id===p.id))return false
  if(p.view!==undefined)return !p.q&&s.id==='biology'&&views.includes(p.view)&&s.lessons.some(x=>x.id===p.id)
  return p.q===undefined||s.tasks.some(q=>q.owner===p.id&&q.key===p.q)
}
export function point(store,s,id,key,view){
  const p={id,...(key?{q:key}:view?{view}:{})}
  if(!validPoint(s,p))return
  const d=store.get(planKey(s))
  d.point=p;d.at=Date.now()
  store.set(planKey(s),d)
}
export function schedule(store,s,id,days,now=new Date()){
  if(!s.lessons.some(x=>x.id===id)||![null,0,1,3,7].includes(days))throw Error('请选择课程与复习时间')
  const d=store.get(planKey(s)),calendar={...d.calendar},marks=store.get(markKey(s))
  if(days===null)delete calendar[id]
  else calendar[id]=day(days,now)
  if(marks[id]?.review===true){
    marks[id]={...marks[id],review:false}
    store.set(markKey(s),marks)
  }
  store.set(planKey(s),{...d,calendar})
}
export function resume(store,s,p){
  const d=store.get(planKey(s))
  if(validPoint(s,d.point)&&(d.at>=p.at||d.point.id===p.last?.id))return {...d.point,at:d.at}
  return p.last?{id:p.last.id,at:p.at}:null
}
export function lessonFor(s,owner){
  return s.lessons.find(x=>x.id===owner)||s.lessons.find(x=>x.unit===owner)
}
export function taskOf(s,key){
  const t=s.tasks.find(q=>q.key===key)
  if(t)return t
  if(s.id==='civics'&&key.endsWith('-exam')){
    const unit=s.lessons.find(l=>l.id===key.slice(0,-5))?.unit
    return s.tasks.find(q=>q.kind==='exam'&&q.owner===unit)
  }
}
export function startOf(s,l){
  const first=id=>s.tasks.find(t=>t.owner===id&&t.kind==='diagnostic')
  const q=first(l.id)||first(l.unit)
  return q?{id:q.owner,q:q.key}:{id:l.id}
}
export function board(store,s,p,today=day()){
  const d=store.get(planKey(s))
  const byId=new Map(s.lessons.map(l=>[l.id,l]))
  const byTask=new Map(s.tasks.map(q=>[q.key,q]))
  const misses=[...p.pending].map(k=>byTask.get(k)||taskOf(s,k)).filter(Boolean)
  const stages=new Map()
  for(const l of s.lessons){
    const r=p.results.get(l.id)
    const due=validDay(d.calendar?.[l.id])?d.calendar[l.id]:r.review?today:''
    stages.set(l.id,{l,marked:r.marked,opened:r.opened,due:validDay(due)?due:'',wrong:r.wrong,levels:new Map()})
  }
  for(const q of s.tasks){
    const t=stages.get(q.owner)
    if(!t||!q.level)continue
    const prior=t.levels.get(q.level)
    const measured=p.measured.has(q.key),self=p.self.has(q.key)
    // A/B tracks count once per level. Anonymous oral rehearsal has no persisted score.
    if(!prior||measured||!prior.measured&&(self||!q.track&&!prior.self))t.levels.set(q.level,{q,measured,self})
  }
  const list=[...stages.values()]
  for(const t of list){
    const levels=[...t.levels.values()].sort((a,b)=>a.q.level-b.q.level)
    t.right=levels.filter(k=>k.measured).length
    t.self=levels.filter(k=>k.self).length
    t.next=levels.find(k=>!k.measured&&!k.self)?.q
    t.finished=t.right+t.self===5&&!t.wrong.length
    t.groupPassed=p.results.get(t.l.unit)?.passed===true
  }
  const due=list.filter(r=>r.due).sort((a,b)=>a.due.localeCompare(b.due))
  const last=resume(store,s,p)
  const anchor=last&&lessonFor(s,last.id)
  const base=anchor||list.find(x=>x.wrong.length)?.l||list.find(x=>!x.marked&&!x.finished)?.l||list[0]?.l
  const previous=l=>l.requires.map(id=>stages.get(id)).filter(Boolean)
  function suggest(l=base){
    const t=stages.get(l.id),pre=previous(l)
    const blocked=pre.find(x=>x.wrong.length)
    const course=s.lessons[s.lessons.indexOf(l)+1]
    const own=t.wrong.map(k=>taskOf(s,k)).find(Boolean)
    const recommendation=(x,reason,q)=>({l:x,reason,target:q?{id:q.owner,q:q.key}:startOf(s,x)})
    if(blocked)return recommendation(blocked.l,'先修课还有错题，先回到这道题。',taskOf(s,blocked.wrong[0]))
    if(own)return recommendation(l,'这节课有未订正的题。',own)
    const need=pre.find(x=>!x.finished&&!x.marked&&!x.opened&&!x.right&&!x.self)
    if(need&&!t.finished&&!t.marked&&!t.right&&!t.self)return recommendation(need.l,'知识地图把这节列为前置课，本机还没有学习记录。')
    if(t.finished||t.marked){
      if(!course)return recommendation(l,'已到本学科最后一课，回看本组章测。',s.tasks.find(q=>q.owner===l.unit&&q.kind==='exam'))
      const missing=previous(course).find(x=>x.l!==l&&(!x.marked&&!x.finished&&!x.opened||x.wrong.length))
      if(missing)return recommendation(missing.l,'下一课还用到这节前置知识。',taskOf(s,missing.wrong[0]||''))
      return recommendation(course,t.finished?'本课五级已记录，按目录进入下一课。':'你已手动标记学完。可先试下一课，掌握度仍以作答为准。')
    }
    if(t.right+t.self&&t.next)return recommendation(l,'接着练第 '+t.next.level+' 级。已完成的级别可在掌握复查中查看。',t.next)
    return recommendation(l,t.opened?'从本课或所在组的起始任务继续。':'从本课或所在组的前置诊断开始。')
  }
  function transfer(l){
    const next=s.lessons.find(x=>x.unit!==l.unit&&x.requires.includes(l.id))
    const back=previous(l).find(x=>x.l.unit!==l.unit)?.l
    const boundary=s.lessons.find((x,i)=>i>s.lessons.indexOf(l)&&x.unit!==l.unit)
    const other=next||back||boundary||[...s.lessons].reverse().find(x=>x.unit!==l.unit)
    if(!other)return null
    return {l:other,mode:next?'这节课明确用到当前知识。':back?'回到另一章的前置知识。':'相邻章节对照练习，目录未标注直接先修关系。',target:startOf(s,other)}
  }
  return {s,p,last,base,stages,list,misses,due,today,suggest,previous,transfer,byId}
}

export function readerURL(s,target,from='',filters=''){
  const p=new URLSearchParams({s:s.id,id:target.id})
  for(const k of ['q','view'])if(target[k])p.set(k,target[k])
  if(from)p.set('from',from)
  if(filters)p.set('filters',filters)
  return 'reader.html?'+p
}
export function dueAfterCorrection(store,s,previous,current,now=new Date()){
  const did=new Set()
  for(const key of previous.pending){
    if(current.pending.has(key))continue
    const task=taskOf(s,key)
    if(!task)continue
    const l=lessonFor(s,task.owner)
    if(l&&(current.measured.has(key)||current.results.get(task.owner)?.passed))did.add(l.id)
  }
  if(!did.size)return
  const plan=store.get(planKey(s)),calendar={...plan.calendar}
  for(const id of did)if(!validDay(calendar[id])||calendar[id]>day(1,now))calendar[id]=day(1,now)
  store.set(planKey(s),{...plan,calendar})
}
