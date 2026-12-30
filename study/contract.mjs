const types=new Set(['level','practice','exam','diagnostic'])
const valid=(value,why)=>{if(!value)throw Error(why)}
const filled=t=>typeof t==='string'&&!!t.trim()
export function validate(s){
  valid(s?.v===1&&/^[a-z]+$/.test(s.id)&&/^[0-9a-f]{40}$/.test(s.sha)&&filled(s.name),'版本或学科错误')
  const ids=new Set(),keys=new Set(),sets=new Map()
  for(const g of s.groups){
    valid(/^@[a-zA-Z0-9-]+$/.test(g.id)&&!ids.has(g.id)&&filled(g.title)&&filled(g.book)&&filled(g.route),s.id+' 无效分组 '+g.id)
    ids.add(g.id)
  }
  for(const x of s.lessons){
    valid(/^[A-Z0-9]+$/.test(x.id)&&!ids.has(x.id)&&filled(x.title)&&filled(x.route)&&filled(x.book),s.id+' 无效课程 '+x.id)
    valid(!x.unit||ids.has(x.unit),x.id+' 无此章')
    valid(x.requires.every(k=>ids.has(k)&&!k.startsWith('@')),s.id+' '+x.id+' 前置缺失或顺序错误 '+x.requires)
    valid(x.kind==='draft'?!!x.hold:filled(x.hook),x.id+' 缺少首问或版本限制')
    ids.add(x.id)
  }
  for(const q of s.tasks){
    valid(ids.has(q.owner)&&types.has(q.kind)&&filled(q.key)&&!keys.has(q.key)&&filled(q.prompt),s.id+' 题目归属或重复 '+q.key)
    keys.add(q.key)
    if(q.kind==='level'){
      if(!sets.has(q.owner))sets.set(q.owner,[])
      sets.get(q.owner).push(q)
    }else valid(q.level===0,q.key+' 题型与层级不符')
    if(q.kind==='exam')valid(q.owner.startsWith('@'),q.key+' 非章测')
  }
  for(const [k,qs] of sets){
    valid(qs.map(q=>q.level).sort().join('')==='12345',s.id+' '+k+' 五级残缺')
    valid(new Set(qs.map(q=>q.prompt.trim())).size===5,s.id+' '+k+' 重复题干')
  }
  return true
}
export function inspect(s){
  const levels=new Set(s.tasks.filter(q=>q.kind==='level').map(q=>q.owner))
  const tested=new Set(s.tasks.filter(q=>q.kind==='exam').map(q=>q.owner))
  const count=(items,fn)=>items.filter(fn).length
  return {lessons:count(s.lessons,x=>x.kind!=='draft'),drafts:count(s.lessons,x=>x.kind==='draft'),
    projects:count(s.lessons,x=>x.kind==='project'),holds:count(s.lessons,x=>x.kind!=='draft'&&x.hold),
    local:count(s.lessons,x=>levels.has(x.id)),shared:count(s.groups,x=>levels.has(x.id)),
    units:count(s.groups,x=>x.kind!=='topic'),exams:tested.size,
    examItems:count(s.tasks,q=>q.kind==='exam'),items:s.tasks.length}
}

export const typeName={level:'五级变式',exam:'章测',practice:'专项练习',diagnostic:'诊断'}
export const normalize=text=>String(text).normalize('NFKC').toLowerCase().replace(/\s+/gu,'')
export function entries(s){
  const byId=new Map([...s.lessons,...s.groups].map(x=>[x.id,x]))
  const unique=new Set(s.tasks.filter(q=>q.kind==='level').map(q=>q.owner))
  const map=new Map()
  for(const g of s.groups){
    const peers=s.lessons.filter(x=>x.unit===g.id)
    g.hold=peers.find(x=>x.hold)?.hold||''
    g.note=peers.find(x=>x.note)?.note||''
    map.set(g.id,peers.map(x=>x.id).join(' '))
  }
  function entry(x,q){
    const parent=byId.get(x.unit)
    const label=q?typeName[q.kind]+(q.level?' '+q.level+' 级':''):x.kind==='draft'?'旧审稿':x.kind==='project'?'实践':'课程'
    const search=normalize([s.name,x.id,x.title,x.book,parent?.title,x.context,x.hook,x.hold,x.note,
      q?.key,q?.prompt,q?.context,map.get(x.id),label].join(' '))
    return {s,x,q,label,search,parent,local:unique.has(x.id),shared:unique.has(x.unit)}
  }
  return [...s.lessons.map(x=>entry(x)),...s.tasks.map(q=>entry(byId.get(q.owner),q))]
}
export function find(rows,{subject='',book='',kind='',query='',state=''},progress){
  const words=query.trim().split(/\s+/).map(normalize)
  return rows.filter(({s,x,q,search,local})=>{
    if(subject&&subject!==s.id||book&&!x.book.includes(book)||!words.every(w=>search.includes(w)))return false
    if(kind==='course'&&q||kind==='task'&&!q||kind==='exam'&&q?.kind!=='exam'||kind==='level'&&q?.kind!=='level')return false
    const p=progress.get(s.id),r=p.results.get(x.id)
    if(state==='hold')return !!x.hold
    if(state==='gap')return !q&&!local&&x.kind!=='draft'
    if(state==='mark')return r.marked&&!q
    if(state==='review')return r.review&&!q
    if(state==='miss')return q?p.pending.has(q.key):r.wrong.length>0&&!s.tasks.some(t=>t.owner===x.id&&p.pending.has(t.key))
    return true
  })
}
export function release(s){
  const a=inspect(s), reasons=[]
  if(a.drafts)reasons.push('仅旧审稿，缺数字教材')
  if(a.holds)reasons.push(a.holds+' 课有版本限制')
  if(a.lessons>a.local)reasons.push((a.lessons-a.local)+' 课未配置独立五级')
  if(a.exams<a.units)reasons.push((a.units-a.exams)+' 组未设独立章测')
  if(!a.lessons||!a.items||!a.units)reasons.push('无可验收题组')
  return reasons
}
