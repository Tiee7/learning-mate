import {validate,normalize,signature} from './contract.mjs'
import {baseline,categories,editions,paperCheck,cautions,risks,links} from './criteria.mjs'
export const labels={gap:'优先复核',pair:'重复题位',edition:'印本核对',risk:'重点抽查',matrix:'课程矩阵'}
export const marks={todo:'待核查',query:'需补证',revise:'建议修订',ready:'待教师复核'}
export const storeKey='learning-mate.review.v1.'+baseline
export const mark=(d,key)=>Object.hasOwn(marks,d[key])?d[key]:'todo'
export const source=(s,path)=>'https://github.com/Tiee7/learning-mate/blob/'+s.sha+'/'+s.id+'/'+path
const assert=(v,msg)=>{if(!v)throw Error(msg)}
const label=flag=>flag?'同':'异'
const unique=xs=>[...new Set(xs.filter(Boolean))]
const counts=(qs,kind)=>qs.filter(q=>q.kind===kind).length
const track=q=>q.track||'base'
const name=t=>({base:'主组',B:'B 组',oral:'口语',seminar:'研讨'})[t]||t
const docs={
  english:['oral.js#L143-L172','course.js'],
  history:['exercises.js#L20-L69','README.md#L23'],
  civics:['interactive/app.js#L113-L121','README.md#L44']
}
function caution(s,l){
  if(s.id==='physics'&&!l.note.includes('印次'))return ''
  return cautions[s.id]||''
}
function held(s,l,group){
  if(!l.hold)return ''
  if(s.id==='history'&&l.id==='9B18')return '逐字比对“与奋起”和“和奋起”，同时复查跨册一级训练。'
  if(s.id==='history'&&['9B08','9B09','9B10','9B11'].includes(l.id))return '核试教中前后四课的顺序及标题是否沿用。'
  if(s.id==='english'&&/^@B4[89]$/.test(group?.id))return '核选学戏剧所属位置和选学标志，不默认必修。'
  if(s.id==='biology')return '逐一勾对 KB 的全部检索位置，记录是否跨学习分册。'
  return '核对 '+group.title+' 内本课定位与相邻课衔接。'
}
function checkOverlay(s,audit){
  assert(s.sha===audit.pins[s.id],'核查清单已过期 '+s.id)
  const within=list=>list.filter(row=>row.subject===s.id)
  const found=new Map(),pairs=[],tracks=new Map(),sets=[],gaps=[]
  for(const q of s.tasks){
    const sig=signature(q)
    if(!found.has(sig))found.set(sig,[])
    found.get(sig).push(q)
    if(q.level){
      const key=q.owner+'/'+track(q)
      if(!tracks.has(key))tracks.set(key,[])
      tracks.get(key).push(q)
    }
  }
  for(const [first,...rest] of found.values())for(const task of rest)pairs.push([first.key,task.key])
  for(const [key,qs] of tracks){
    const hits=qs.filter(q=>found.get(signature(q)).length>1).map(q=>q.key)
    if(hits.length)sets.push({subject:s.id,key,hits})
  }
  const clean=new Set([...tracks.keys()].filter(key=>!sets.some(x=>x.key===key)).map(k=>k.split('/')[0]))
  for(const l of s.lessons)if(!clean.has(l.id))gaps.push(s.id+'/'+l.id)
  const match=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  assert(match(pairs,within(audit.pairs).map(p=>[p.left,p.right]))&&match(sets,within(audit.sets))&&
    match(gaps,audit.gaps.filter(k=>k.startsWith(s.id+'/'))),'题位清单不一致 '+s.id)
  for(const p of within(audit.pairs)){
    assert(Object.hasOwn(categories,p.category)&&[p.options,p.answer,p.feedback].every(x=>typeof x==='boolean'),'核查分类缺失')
    if(p.category==='prior')assert(p.pre&&p.options&&p.answer&&p.feedback,'共用诊断证据不足')
  }
}
export function review(sources,audit){
  assert(audit.v===1&&sources.length===9&&new Set(sources.map(s=>s.id)).size===9,'学科快照缺失')
  const rows=[],nodes=new Map(),ids=new Set(),subjects=new Map()
  const add=(kind,s,l,item)=>{
    const key=[kind,s.id,item.code].join('/')
    assert(!ids.has(key),'核查号重复 '+key)
    ids.add(key)
    const path=item.path||[s.source]
    const row={kind,key,s,l,books:[l.book],hold:l.hold||'',path,public:[],...item}
    row.search=normalize([s.name,s.id,l.id,l.title,l.context,l.hook,row.hold,row.code,row.title,row.detail,row.reason,row.action,
      ...(row.targets||[]).flatMap(t=>[t.key,t.owner,t.prompt]),row.extra].join(' '))
    rows.push(row)
    return row
  }
  for(const s of sources){
    validate(s)
    checkOverlay(s,audit)
    const all=new Map([...s.lessons,...s.groups].map(x=>[x.id,x]))
    const by=new Map([...all.keys()].map(id=>[id,[]])),tasks=new Map()
    for(const q of s.tasks){by.get(q.owner).push(q);tasks.set(q.key,q)}
    subjects.set(s.id,{s,all,tasks})
    for(const l of s.lessons){
      const code=s.id+'/'+l.id,group=all.get(l.unit)
      const qs=by.get(l.id),unit=by.get(l.unit)||[]
      const focus=audit.focus[code]
      assert(focus,'缺少学科定位 '+code)
      const local=unique(qs.filter(q=>q.level).map(track))
      const shared=unique(unit.filter(q=>q.level).map(track))
      const levelSummary=local.map(t=>{
        const hit=audit.sets.find(x=>x.subject===s.id&&x.key===l.id+'/'+t)?.hits||[]
        return (t==='base'&&s.id==='history'?'A 组':name(t))+' '+(hit.length?'重合 '+hit.join('、'):'五级无重合')
      }).join(' · ')
      const summary=['本课诊断 '+counts(qs,'diagnostic'),'本课五级 '+local.length,'所在组诊断 '+counts(unit,'diagnostic'),'所在组共享五级 '+shared.length,'组测 '+counts(unit,'exam')+' 题'].join(' · ')
      const detail=[group?.title,l.context,focus].filter(Boolean).join(' / ')
      const node=add('matrix',s,l,{code:l.id,title:l.title,detail,reason:l.hook,focus,group,qs,unit,summary,levelSummary,
        action:[levelSummary,caution(s,l)].filter(Boolean).join('。'),extra:[summary,l.requires.join(' '),...qs.map(q=>q.key+' '+q.prompt)].join(' '),links:[]})
      nodes.set(code,node)
      if(l.hold){
        const [title,reason,step,...urls]=editions[s.id]
        add('edition',s,l,{code:l.id,title,detail,reason,public:urls,path:[s.id==='history'?'README.md#L38':s.source],
          action:held(s,l,group)+step+paperCheck})
      }
      if(audit.gaps.includes(code)){
        const hits=audit.sets.filter(x=>x.subject===s.id&&x.key.startsWith(l.id+'/')).flatMap(x=>x.hits)
        const categoriesInvolved=unique(audit.pairs.filter(p=>p.subject===s.id&&[p.left,p.right].some(k=>hits.includes(k))).map(p=>p.category))
        add('gap',s,l,{code:l.id,title:l.title,detail:levelSummary,reason:'每套都有重合题位。五题整套重复 0 套。',
          action:categoriesInvolved.map(k=>categories[k][1]).join(''),targets:hits.map(k=>tasks.get(k)),path:docs[s.id]})
      }
    }
  }
  for(const [a,b,text] of links){
    const x=nodes.get(a),y=nodes.get(b)
    assert(x&&y&&x.s.id!==y.s.id,'跨科指向缺失')
    for(const [from,to] of [[x,y],[y,x]]){
      from.links.push({subject:to.s.id,id:to.l.id,title:to.s.name+' · '+to.l.title,text})
      from.search+=normalize(text+' '+to.s.name+' '+to.l.id)
    }
  }
  for(const p of audit.pairs){
    const {s,tasks,all}=subjects.get(p.subject)
    const a=tasks.get(p.left),b=tasks.get(p.right)
    assert(a&&b&&a!==b&&signature(a)===signature(b),'重合题位不匹配')
    const x=all.get(a.owner),y=all.get(b.owner)
    const [title,action]=categories[p.category]
    const pre=p.pre&&all.get(p.pre)
    if(p.pre)assert(pre&&x.requires?.includes(p.pre)&&y.requires?.includes(p.pre),'先修证据与原课不符')
    const reason=['无序选项'+label(p.options),'答案文字'+label(p.answer),'反馈'+label(p.feedback),pre?'共同前置 '+pre.id+' '+pre.title:''].filter(Boolean).join(' · ')
    add('pair',s,y,{code:b.key,title,action,detail:a.key+' ↔ '+b.key+'　'+b.prompt,reason,
      hold:unique([x.hold,y.hold]).join(' / '),books:unique([x.book,y.book]),category:p.category,pre,targets:[a,b],path:docs[s.id],extra:x.title+' '+x.context})
  }
  for(const [id,key,title,action,path] of risks){
    const {s,all,tasks}=subjects.get(id),q=tasks.get(key)
    assert(q,'抽查题号不存在 '+key)
    const l=all.get(q.owner)
    add('risk',s,l,{code:key,title,action,path:[path],detail:l.title+' · '+q.prompt,reason:'待学科教师独立核验，未判定题目有误。',targets:[q]})
  }
  return rows
}
export function filter(rows,{kind='',subject='',book='',category='',query='',stage=''},draft={},progress=new Map()){
  const words=query.trim().split(/\s+/).map(normalize)
  return rows.filter(r=>{
    if(kind&&kind!==r.kind||subject&&subject!==r.s.id||book&&!r.books.includes(book)||category&&category!==r.category)return false
    if(r.kind==='matrix'){
      if(stage==='hold'&&!r.hold||stage==='link'&&!r.links.length||stage==='miss'&&!pending(r,progress).length)return false
    }else if(stage&&stage!==mark(draft,r.key))return false
    return words.every(w=>w.startsWith('=')?
      [r.code,r.l.id,...(r.targets||[]).map(t=>t.key)].some(v=>normalize(v)===w.slice(1)):
      r.search.includes(w))
  })
}
export function pending(row,progress){
  const p=progress.get(row.s.id)
  return p?row.qs.filter(q=>p.pending.has(q.key)):[]
}
function cell(x){
  let v=String(x??'').replace(/[\r\n\t]+/g,' ')
  if(/^[\s\uFEFF]*[=+@\-＝＋＠－]/u.test(v))v="'"+v
  return '"'+v.replaceAll('"','""')+'"'
}
export function csv(rows,draft={}){
  const head=['核查号','分类','学科','课程或组','册次','课程或组名','项目','定位与题面','证据或首问','处理与验收条件','本课与组测','前置','跨科建议','版本限制','关联题号','原课或组','学科提交','源文件','公开依据','本地草记','放行','核验日期','依据或版本定位','实际差异','责任学科复核记录','复测结果']
  const items=rows.map(r=>[r.key,labels[r.kind],r.s.name,r.l.id,r.books.join('/'),r.l.title,r.title,r.detail,r.reason,r.action,r.summary,
    r.pre?.id||r.l.requires?.join(' '),r.links?.map(x=>x.subject+'/'+x.id+' '+x.text).join(' / '),
    r.hold,r.targets?.map(t=>t.key).join(' '),r.targets?.map(t=>t.owner).join(' '),r.s.sha,
    r.path.map(p=>source(r.s,p)).join(' '),r.public.join(' '),r.kind==='matrix'?'':marks[mark(draft,r.key)],'未放行','','','','',''])
  return '\uFEFF'+[head,...items].map(a=>a.map(cell).join(',')).join('\r\n')+'\r\n'
}
