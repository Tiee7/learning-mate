// Retain signed numbers, units and mathematical operators. Do not use IDs or answers as evidence of distinctness.
export const stem=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[，、,。！？!?；;：:“”‘’「」"\s]/gu,'')
export const signature=q=>JSON.stringify([stem(q.prompt),stem(q.context)])
const scopeKey=q=>q.owner+'/'+(q.track||'base')
const types=new Set(['level','practice','exam','diagnostic'])
const valid=(value,why)=>{if(!value)throw Error(why)}
const filled=t=>typeof t==='string'&&!!t.trim()
export function validate(s){
  valid(s?.v===1&&/^[a-z]+$/.test(s.id)&&/^[0-9a-f]{40}$/.test(s.sha)&&filled(s.name),'版本或学科错误')
  const ids=new Set(),keys=new Set(),sets=new Map(),chapters=new Set()
  for(const g of s.groups){
    valid(/^@[a-zA-Z0-9-]+$/.test(g.id)&&!ids.has(g.id)&&filled(g.title)&&filled(g.book)&&filled(g.route),s.id+' 无效分组 '+g.id)
    valid(['topic','unit','project'].includes(g.kind),g.id+' 无效分组类型')
    if(g.kind!=='topic')chapters.add(g.id)
    ids.add(g.id)
  }
  for(const x of s.lessons){
    valid(/^[A-Z0-9]+$/.test(x.id)&&!ids.has(x.id)&&filled(x.title)&&filled(x.route)&&filled(x.book),s.id+' 无效课程 '+x.id)
    valid(['draft','lesson','project'].includes(x.kind)&&(!x.unit?x.kind!=='lesson':chapters.has(x.unit)),x.id+' 无此章或无效课型')
    valid(x.requires.every(k=>ids.has(k)&&!k.startsWith('@')),s.id+' '+x.id+' 前置缺失或顺序错误 '+x.requires)
    valid(x.kind==='draft'?!!x.hold:filled(x.hook),x.id+' 缺少首问或版本限制')
    ids.add(x.id)
  }
  for(const q of s.tasks){
    valid(ids.has(q.owner)&&types.has(q.kind)&&filled(q.key)&&!keys.has(q.key)&&filled(q.prompt),s.id+' 题目归属或重复 '+q.key)
    keys.add(q.key)
    if(q.kind==='level'){
      valid(Number.isInteger(q.level)&&q.level>=1&&q.level<=5&&(!q.track||/^[a-zA-Z0-9-]+$/.test(q.track)),q.key+' 层级标记无效')
      if(!sets.has(scopeKey(q)))sets.set(scopeKey(q),[])
      sets.get(scopeKey(q)).push(q)
    }else valid(q.level===0,q.key+' 题型与层级不符')
    if(q.kind==='exam')valid(chapters.has(q.owner),q.key+' 非章测')
  }
  for(const [k,qs] of sets){
    valid(qs.map(q=>q.level).sort().join('')==='12345',s.id+' '+k+' 五级残缺')
    valid(new Set(qs.map(signature)).size===5,s.id+' '+k+' 重复题干')
  }
  return true
}
export function inspect(s){
  const levels=new Set(s.tasks.filter(q=>q.kind==='level').map(q=>q.owner))
  const tested=new Set(s.tasks.filter(q=>q.kind==='exam').map(q=>q.owner))
  const count=(items,fn)=>items.filter(fn).length
  const sets=new Set(s.tasks.filter(q=>q.kind==='level').map(scopeKey))
  // A lesson may have more than one track. Audit whether any whole track has no repeated positions.
  const seen=new Set(),duplicates=new Set(),overlap=new Set(),exclusive=new Set()
  for(const q of s.tasks){
    const key=signature(q)
    if(seen.has(key))duplicates.add(key)
    seen.add(key)
  }
  for(const q of s.tasks)if(q.kind==='level'&&duplicates.has(signature(q)))overlap.add(scopeKey(q))
  for(const key of sets)if(!key.startsWith('@')&&!overlap.has(key))exclusive.add(key.split('/')[0])
  const unique=rows=>new Set(rows.map(signature)).size
  return {lessons:count(s.lessons,x=>x.kind!=='draft'),drafts:count(s.lessons,x=>x.kind==='draft'),
    projects:count(s.lessons,x=>x.kind==='project'),holds:count(s.lessons,x=>x.kind!=='draft'&&x.hold),
    exclusive:exclusive.size,local:count(s.lessons,x=>levels.has(x.id)),localSets:count([...sets],key=>!key.startsWith('@')),shared:count([...sets],key=>key.startsWith('@')),sharedOwners:count(s.groups,x=>levels.has(x.id)),
    units:count(s.groups,x=>x.kind!=='topic'),exams:tested.size,
    examItems:unique(s.tasks.filter(q=>q.kind==='exam')),raw:s.tasks.length,
    stems:new Set(s.tasks.map(q=>stem(q.prompt))).size,items:unique(s.tasks)}
}

export const typeName={level:'五级变式',exam:'章测',practice:'专项练习',diagnostic:'诊断'}
export const normalize=text=>String(text).normalize('NFKC').toLowerCase().replace(/\s+/gu,'')
export function entries(s){
  const byId=new Map([...s.lessons,...s.groups].map(x=>[x.id,x]))
  const unique=new Set(s.tasks.filter(q=>q.kind==='level').map(q=>q.owner))
  const map=new Map()
  for(const g of s.groups){
    const peers=s.lessons.filter(x=>x.unit===g.id)
    g.hold=g.hold||peers.find(x=>x.hold)?.hold||''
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
// Never match a short batch name such as B03 inside an unrelated hexadecimal digest.
export function matchesMediaHash(video,term){
  if(!video||!/^[0-9a-f]{8,64}$/.test(term))return false
  const files=video.refs||[video.f]
  return files.some(f=>f&&(f.digest.includes(term)||f.sha.includes(term)))
}
export function find(rows,{subject='',book='',kind='',query='',state=''},progress){
  const words=query.trim().split(/\s+/).map(normalize)
  const seen=new Set()
  return rows.filter(({s,x,q,search,local,video})=>{
    if(subject&&subject!==s.id||book&&!x.book.includes(book)||!words.every(w=>search.includes(w)||matchesMediaHash(video,w)))return false
    if(kind==='course'&&q||kind==='task'&&!q||kind==='exam'&&q?.kind!=='exam'||kind==='level'&&q?.kind!=='level')return false
    const p=progress.get(s.id),r=p.results.get(x.id)
    if(state==='hold'&&!x.hold)return false
    if(state==='gap')return !q&&!local&&x.kind!=='draft'
    if(state==='mark')return r.marked&&!q
    if(state==='review')return r.review&&!q
    if(state==='miss')return q?p.pending.has(q.key):r.wrong.length>0&&!s.tasks.some(t=>t.owner===x.id&&p.pending.has(t.key))
    if(q){
      // Preserve every original route in the model. Deduplicate after filtering so an exact key is always reachable.
      const key=s.id+'/'+signature(q)
      if(seen.has(key))return false
      seen.add(key)
    }
    return true
  })
}
export function release(s){
  const a=inspect(s), reasons=[]
  if(a.drafts)reasons.push('仅旧审稿，缺数字教材')
  if(a.holds)reasons.push(a.holds+' 课有版本限制')
  if(a.lessons>a.local)reasons.push((a.lessons-a.local)+' 课未配置独立五级')
  if(a.local>a.exclusive)reasons.push((a.local-a.exclusive)+' 课的每套五级至少一题与科内其他题位重合')
  if(a.raw>a.items)reasons.push((a.raw-a.items)+' 个重复题位待复核')
  if(a.exams<a.units)reasons.push((a.units-a.exams)+' 组未设独立章测')
  if(!a.lessons||!a.items||!a.units)reasons.push('无可验收题组')
  return reasons
}
