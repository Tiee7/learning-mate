// An allow-list of progress fields. Do not enumerate browser storage, serialize free text,
// replay arbitrary keys, or use imported text as a route, script or grade calculation.
import {historyGrades,replacedR5} from './state.mjs'
import {markKey,planKey,validDay,validPoint,day} from './learning.mjs'
export const limit=4*1024*1024
const format='learning-mate.student',version=2
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const valid=(ok,why)=>{if(!ok)throw Error(why)}
const count=(n,max=1000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0
const timestamp=n=>count(n,4102444799999)
const bools=(v,n)=>Array.from({length:n},(_,i)=>v?.[i]===true)
const nonempty=o=>Object.keys(o).length>0
const select=(keys,o,fn)=>Object.fromEntries(keys.flatMap(k=>{
  const v=fn(o?.[k],k)
  return v===undefined?[]:[[k,v]]
}))
const yes=v=>v===true?true:undefined
const positive=n=>count(n)||undefined
const flags=(keys,o)=>select(keys,o,yes)
const same=(a,b)=>{
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]))
}
function marks(s,v={}){
  const ids=s.lessons.map(x=>x.id)
  const out=select(ids,v,r=>{
    if(!object(r))return
    const flags=Object.fromEntries(['opened','mark','review'].filter(k=>typeof r[k]==='boolean').map(k=>[k,r[k]]))
    if(nonempty(flags))return flags
  })
  if(ids.includes(v.last)){out.last=v.last;out.at=timestamp(v.at)}
  return out
}
function plan(s,v={}){
  const calendar=select(s.lessons.map(l=>l.id),v.calendar,x=>validDay(x)?x:undefined)
  const out=nonempty(calendar)?{calendar}:{}
  const p=v.point
  if(validPoint(s,p)){
    out.point={id:p.id,...(p.q?{q:p.q}:p.view?{view:p.view}:{})}
    out.at=timestamp(v.at)
  }
  if(v.migrated===true)out.migrated=true
  return out
}
function native(s,v){
  if(!object(v)||!nonempty(v))return {}
  const tasks=new Map(s.tasks.map(q=>[q.key,q])),keys=[...tasks.keys()]
  const lessons=s.lessons.map(l=>l.id),groups=s.groups.map(g=>g.id.slice(1))
  const last=lessons.includes(v.last)?{last:v.last}:{}
  const pos=(n,max=lessons.length)=>count(n,max)||1
  const qty=unit=>s.tasks.filter(q=>q.kind==='exam'&&q.owner==='@'+unit).length
  switch(s.id){
    case 'chinese':return select(groups,v,(g,b)=>{
      if(!object(g)||!nonempty(g))return
      const known=keys.filter(k=>k.startsWith(b+':')&&/:(diagnostic|exit|EPC\d{3}-[1-5])$/.test(k)).map(k=>k.split(':')[1])
      const passed=flags(known,g.passed)
      if(g.checkEdition!==2)delete passed.exit
      return {passed,misses:select(known,g.misses,positive),seen:count(g.seen,3),checkEdition:2}
    })
    case 'mathematics':return {last:pos(v.last),ok:flags(keys,v.ok),order:{},
      errors:select(keys,v.errors,(r,k)=>{
        if(!positive(r?.count))return
        const q=tasks.get(k),group=q.owner.startsWith('@')
        const n=group?s.lessons.findIndex(l=>l.unit===q.owner)+1:lessons.indexOf(q.owner)+1
        return {n,tab:group?(q.level?'train':'exit'):(q.level?'lesson':'learn'),level:Math.max(0,q.level-1),count:r.count}
      })}
    case 'english':return {
      current:count(v.current,groups.length-1),
      records:groups.map((_,i)=>{
        const g=v.records?.[i]||{}
        const solved=[]
        while(solved.length<5&&g.solved?.[solved.length]===true)solved.push(true)
        const choice=v=>Number.isInteger(v)&&v>=0&&v<4
        const exam=[]
        if(solved.length===5)while(exam.length<qty(groups[i])&&choice(g.exam?.[exam.length]))exam.push(g.exam[exam.length])
        return {exam,...(choice(g.diag)?{diag:g.diag}:{}),phase:count(g.phase,3),lesson:count(g.lesson,4),level:count(g.level,4),read:bools(g.read,5),
          solved,passed:g.passed===true&&solved.length===5,...flags(['spoken','written','assembled'],g)}
      }),
      errors:select(keys.filter(k=>/^B\d+-(D|L\d+|T\d+)$/.test(k)),v.errors,e=>{
        if(Number.isInteger(e?.last)&&e.last>=0&&e.last<4)return {last:e.last,fixed:e.fixed===true}
      })}
    case 'physics':return {last:pos(v.last),answers:select(keys,v.answers,r=>typeof r?.correct==='boolean'?{correct:r.correct,errors:count(r.errors)}:undefined)}
    case 'biology':return {...last,read:flags(lessons,v.read),marked:flags(lessons,v.marked),exams:flags(groups,v.exams),
      answers:select(keys,v.answers,r=>typeof r?.correct==='boolean'?{correct:r.correct,miss:count(r.miss)}:undefined)}
    case 'chemistry':{
      const ids=lessons.map(k=>k.slice(2))
      return {...(ids.includes(v.last)?{last:v.last}:{}),...select(ids,v,r=>object(r)?{
        ...flags(['diagnosed','investigated','explored','passed'],r),solved:bools(r.solved,6),pending:bools(r.pending,6),
        errors:Array.from({length:6},(_,i)=>count(r.errors?.[i]))}:undefined),
        review:select(keys.filter(k=>/^R\d+$/.test(k)),v.review,r=>object(r)?{solved:r.solved===true,errors:count(r.errors)}:undefined)}
    }
    case 'geography':return {passed:flags(keys,v.passed),errors:select(keys,v.errors,positive),
      exams:select(groups,v.exams,(e,k)=>Number.isInteger(e?.best)&&count(e.best,qty(k))===e.best?{best:e.best}:undefined)}
    case 'history':return {...last,revision:2,priorR5:flags(replacedR5,v.priorR5),done:flags(keys,v.done),
      pass:select(groups,v.pass,(t,k)=>v.revision===2&&qty(k)>0&&t?.total===qty(k)&&count(t.first,t.total)===t.first?{first:t.first,total:t.total}:undefined),
      wrong:select(keys,v.wrong,(e,k)=>{
        if(!e?.id)return
        const error='请回原题复查'
        if(k.startsWith('R')||k.startsWith('T'))return {id:k,type:k.startsWith('R')?'workshop':'theme',error}
        const [id,i]=k.split('-')
        if(lessons.includes(id))return {id,index:Number(i),error,variation:k.endsWith('-B')?1:0}
      })}
    case 'civics':return {last:pos(v.last),passed:flags(keys,v.passed),exams:flags(groups,v.exams),
      miss:select([...keys,...lessons.map(l=>l+'-exam')],v.miss,e=>e?'请回原题复查':undefined)}
    default:throw Error('不支持的学科')
  }
}
function read(db,k){
  let raw
  try{raw=db.getItem(k)}catch{throw Error('浏览器已限制存储，不能备份或恢复')}
  if(raw===null)return {}
  try{const v=JSON.parse(raw);if(object(v))return v}catch{}
  throw Error('本地学习记录格式损坏，已停止操作')
}
// The native civics reader transfers only a valid position across its question revision.
function civicsPosition(db,s){
  if(s.id!=='civics'||db.getItem(s.storage)!==null)return
  const {last}=read(db,'learning-mate.civics.v1')
  if(Number.isInteger(last)&&s.lessons[last-1])return last
}
function readPractice(db,s){
  const last=civicsPosition(db,s)
  if(last)return {last}
  if(s.id==='chinese')return select(s.groups.map(g=>g.id.slice(1)),{},(_,k)=>{
    const g=read(db,s.storage+k)
    return nonempty(g)?g:undefined
  })
  const saved=read(db,s.storage)
  return s.id==='history'?historyGrades(saved,nonempty(saved)?null:read(db,'mrcloud.history.study.v1')):saved
}
export function snapshot(db,all){
  return {format,version,subjects:all.map(s=>({id:s.id,sha:s.sha,marks:marks(s,read(db,markKey(s))),plan:plan(s,read(db,planKey(s))),practice:native(s,readPractice(db,s))}))}
}
function decode(text){
  valid(typeof text==='string'&&text.length<=limit,'文件超过 4 MiB')
  try{return JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw Error('需要有效的 UTF-8 JSON 学习记录，不能使用教师 CSV')}
}
function changes(db){
  const patch=[],seen=new Set()
  function put(k,next){
    valid(!seen.has(k),'出现重复记录');seen.add(k)
    const before=db.getItem(k),after=JSON.stringify(next)
    if(before!==after)patch.push({k,before,after})
  }
  return {patch,put}
}
export function previewRestore(db,all,text){
  const file=decode(text)
  valid(file?.format===format&&file.version===version,'学生备份格式或版本不匹配。旧标记请走单独迁移入口')
  valid(Array.isArray(file.subjects)&&file.subjects.length===all.length,'学科数量不符')
  const clean={format,version,subjects:all.map((s,i)=>{
    const v=file.subjects[i]
    valid(v?.id===s.id&&v.sha===s.sha,'学科、顺序或教材快照不一致 · '+s.name)
    valid([v.marks,v.plan,v.practice].every(object),'记录结构错误')
    return {id:s.id,sha:s.sha,marks:marks(s,v.marks),plan:plan(s,v.plan),practice:native(s,v.practice)}
  })}
  valid(same(file,clean),'出现未知字段、非法题号或无效状态。教师记录不能导入')
  const action=changes(db),subjects=[]
  for(const [i,s] of all.entries()){
    const v=clean.subjects[i]
    if(![v.marks,v.plan,v.practice].some(nonempty))continue
    subjects.push(s.name)
    for(const [k,value] of [[markKey(s),v.marks],[planKey(s),v.plan]]){read(db,k);action.put(k,value)}
    if(!nonempty(v.practice))continue
    const local=readPractice(db,s)
    if(s.id==='chinese'){
      for(const [batch,g] of Object.entries(v.practice)){
        // Compositions stay on their original device and are never restored from a file.
        const prior=local[batch]||{}
        action.put(s.storage+batch,{...prior,...g})
      }
    }else{
      const next={...local,...v.practice}
      if(s.id==='history'){next.partial={};next.pending={};next.priorR5={...local.priorR5,...v.practice.priorR5}}
      if(s.id==='civics'&&![v.practice.passed,v.practice.exams,v.practice.miss].some(nonempty)){
        // A position-only legacy record cannot erase valid answers on the destination.
        for(const field of ['passed','exams','miss'])if(object(local[field]))next[field]=local[field]
      }
      if(s.id==='biology')next.draft={}
      if(s.id==='chemistry'){
        for(const l of s.lessons){const id=l.id.slice(2);if(!v.practice[id])delete next[id]}
      }
      action.put(s.storage,next)
    }
  }
  valid(subjects.length,'这份备份没有学习记录')
  return {patch:action.patch,subjects}
}
// R7 stored native gradebooks in place, and had no student export format.
// Migrate just its actual per-subject visit and review flags into the new planner.
export function previewLegacy(db,all){
  const action=changes(db),subjects=[]
  for(const s of all){
    const v=marks(s,read(db,markKey(s))),p=read(db,planKey(s))
    if(p.migrated)continue
    if(!v.last&&!p.point){
      const last=civicsPosition(db,s)
      if(last)v.last=s.lessons[last-1].id
    }
    if(!nonempty(v))continue
    const calendar={...p.calendar}
    for(const l of s.lessons)if(v[l.id]?.review&&!calendar[l.id])calendar[l.id]=day()
    const next={...p,migrated:true,calendar}
    if(v.last&&!p.point){next.point={id:v.last};next.at=v.at??0}
    action.put(planKey(s),next)
    subjects.push(s.name)
  }
  valid(subjects.length,'未找到可迁移的旧标记，或本机已经迁移')
  return {patch:action.patch,subjects}
}
// Compare all touched records before any write. Roll back completed writes on quota errors.
export function commit(db,op){
  const written=[]
  valid(op.patch.every(r=>db.getItem(r.k)===r.before),'另一页面已改变进度，请重新预览')
  function write(k,v){if(v===null)db.removeItem(k);else db.setItem(k,v)}
  try{
    for(const r of op.patch){write(r.k,r.after);written.push(r)}
  }catch{
    try{for(const r of written.reverse())write(r.k,r.before)}
    catch{throw Error('存储不可用，回滚未完成，请保留文件并检查本机记录')}
    throw Error('存储空间不足或已禁用，已回滚本次写入')
  }
  return {patch:written.map(({k,before,after})=>({k,before:after,after:before}))}
}
