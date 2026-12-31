import {planKey,validDay} from './learning.mjs'
// Per-device study marks are independent of grading, media approval and other students.
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{}
export function storage(access,report=()=>{}){
  const memory=new Map()
  return {
    get(key){
      if(memory.has(key))return memory.get(key)
      try{return object(JSON.parse(access().getItem(key)))}
      catch(err){report(err instanceof SyntaxError?'发现损坏的记录，已跳过。':'浏览器限制存储，本次进度可能无法保留。');return {}}
    },
    set(key,data){
      try{access().setItem(key,JSON.stringify(data));memory.delete(key)}
      catch{memory.set(key,data);report('浏览器限制存储，本次进度可能无法保留。')}
    }
  }
}
const prefix='learning-mate.study.v1.'
export function remember(store,s,id,action){
  const key=prefix+s.id,d=store.get(key)
  if(!s.lessons.some(x=>x.id===id)||!['visit','mark','review'].includes(action))throw Error('无效课号或操作')
  const entry={...object(d[id])}
  if(action==='visit'){d.last=id;d.at=Date.now();entry.opened=true}
  else entry[action]=entry[action]!==true
  d[id]=entry
  store.set(key,d)
}
// Keep prior publications in place. The integrated history reader archives the same replaced items.
export const replacedR5=['8B03-2-B','8B05-2-B','8B08-2-B','9B18-1','9B18-1-B']
export function historyGrades(saved,prior){
  const original=!Object.keys(saved).length
  const old=original?prior:saved
  if(!old||!Object.keys(old).length||original&&(!old.done||!old.wrong||!old.pass))return {}
  const entry={...old,wrong:{...old.wrong},done:{...old.done},pass:{...old.pass}}
  if(original)for(const k of ['9B19-1','9B19-1-B']){delete entry.wrong[k];delete entry.done[k]}
  if(!old.priorR5){
    entry.priorR5={}
    for(const k of replacedR5){
      if(entry.done[k]===true)entry.priorR5[k]=true
      delete entry.done[k]
      delete entry.wrong[k]
    }
  }
  if(!old.revision){
    entry.pass={}
    for(const k of Object.keys(entry.wrong))if(k.endsWith('-6'))delete entry.wrong[k]
  }
  return entry
}
export function status(store,s){
  const d=store.get(prefix+s.id),saved=s.storage?store.get(s.storage):{}
  const n=s.id==='history'?historyGrades(saved,Object.keys(saved).length?null:store.get('mrcloud.history.study.v1')):saved
  const calendar=store.get(planKey(s)).calendar
  const measured=new Set(),self=new Set()
  const byOwner=new Map(),groupState=new Map(),pending=new Set()
  const results=new Map(),groups=new Map(s.groups.map(g=>[g.id,g]))
  for(const item of [...s.lessons,...s.groups])byOwner.set(item.id,[])
  for(const q of s.tasks)byOwner.get(q.owner).push(q)
  for(const [index,g] of s.groups.entries()){
    const id=g.id.slice(1)
    if(s.id==='chinese')groupState.set(g.id,store.get(s.storage+id))
    if(s.id==='english')groupState.set(g.id,n.records?.[index]||{})
  }
  for(const x of [...s.lessons,...s.groups]){
    const unit=groups.has(x.id)?x.id:x.unit,group=groupState.get(unit)||{}
    const id=x.id.slice(1),tasks=byOwner.get(x.id)
    let passed=false
    const wrong=[]
    function fail(key){pending.add(key);wrong.push(key)}
    for(const q of tasks){
      const k=q.key
      switch(s.id){
        case 'chinese': {
          const t=k.split(':')[1]
          if(group.misses?.[t]>0&&group.passed?.[t]!==true)fail(k)
          break
        }
        case 'english': if(n.errors?.[k]?.fixed===false)fail(k); break
        case 'mathematics': if(n.errors?.[k]?.count>0)fail(k); break
        case 'physics': if(n.answers?.[k]?.correct===false)fail(k); break
        case 'chemistry': {
          const [l,i]=k.split('-')
          if(i==null?n.review?.[k]?.errors>0&&!n.review[k].solved:n[l]?.pending?.[i]===true)fail(k)
          break
        }
        case 'biology': if(n.answers?.[k]?.correct===false)fail(k);break
        case 'geography': if(n.errors?.[k]>0)fail(k); break
        case 'history': if(n.wrong?.[k]?.id)fail(k); break
        case 'civics': if(n.miss?.[k])fail(k); break
      }
    }
    for(const q of tasks){
      const k=q.key
      if(pending.has(k)||q.kind!=='level')continue
      let ok=false
      switch(s.id){
        case 'chinese':ok=group.passed?.[k.split(':')[1]]===true;break
        case 'mathematics':ok=n.ok?.[k]===true;break
        case 'english':ok=!q.track&&group.solved?.[q.level-1]===true;break
        case 'physics':case 'biology':ok=n.answers?.[k]?.correct===true;break
        case 'chemistry':ok=n[k.split('-')[0]]?.solved?.[q.level]===true;break
        case 'geography':ok=n.passed?.[k]===true;break
        case 'history':ok=n.done?.[k]===true;break
        case 'civics':
          if(q.track!=='seminar'&&n.passed?.[k]===true){
            if(q.level>3)self.add(k)
            else ok=true
          }
      }
      if(ok)measured.add(k)
    }
    if(s.id==='civics'&&n.miss?.[x.id+'-exam'])fail(x.id+'-exam')
    if(tasks.some(q=>q.kind==='exam')){
      switch(s.id){
        case 'chinese': passed=group.checkEdition===2&&group.passed?.exit===true;break
        case 'mathematics':passed=tasks.every(q=>n.ok?.[q.key]===true);break
        case 'english':passed=group.passed===true;break
        case 'physics':passed=tasks.filter(q=>q.kind!=='diagnostic'&&q.track!=='applied').every(q=>n.answers?.[q.key]?.correct===true);break
        case 'chemistry':passed=tasks.every(q=>n.review?.[q.key]?.solved===true)&&s.lessons.filter(l=>l.unit===x.id).every(l=>n[l.id.slice(2)]?.passed===true);break
        case 'history':{
          const score=n.pass?.[id],total=tasks.filter(q=>q.kind==='exam').length
          passed=n.revision===2&&score?.total===total&&Number.isInteger(score.first)&&score.first>=0&&score.first<=total
          break
        }
        case 'biology':passed=n.exams?.[id]===true;break
        case 'geography':passed=n.exams?.[id]?.best===tasks.filter(q=>q.kind==='exam').length;break
        case 'civics':passed=n.exams?.[id]===true;break
      }
    }
    const p=object(d[x.id])
    results.set(x.id,{marked:p.mark===true,review:p.review===true||validDay(calendar?.[x.id]),opened:p.opened===true,passed,wrong})
  }
  const values=[...results.values()]
  return {results,pending,measured,self,count:values.filter(x=>x.marked).length,passed:values.filter(x=>x.passed).length,
    last:s.lessons.find(l=>l.id===d.last),at:Number.isFinite(d.at)?d.at:0}
}

// Teacher trials use their own tab-local storage. Never fall back to a learner's store.
export function trialSpace(tab){
  const prefix='learning-mate.review.trial.v8.'
  return Object.freeze({
    getItem:k=>tab.getItem(prefix+k),
    setItem:(k,v)=>tab.setItem(prefix+k,v),
    removeItem:k=>tab.removeItem(prefix+k)
  })
}
