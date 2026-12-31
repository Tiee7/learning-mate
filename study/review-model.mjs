import {related,indexFilms,movie,archiveLink,mediaSearch} from './film-index.mjs'
import {current,decisions,version} from './teacher.mjs'
import {validate,normalize,signature,matchesMediaHash} from './contract.mjs'
import {baseline,categories,editions,paperCheck,cautions,risks,links} from './criteria.mjs'
export const labels={gap:'优先复核',sets:'五级追踪',pair:'当前重合',edition:'印本核对',risk:'重点抽查',films:'成片索引',matrix:'课程矩阵'}
export const marks={todo:'待核查',query:'需补证',revise:'建议修订',ready:'待教师复核'}
export const storeKey='learning-mate.review.v2.'+baseline
export const mark=(d,key)=>Object.hasOwn(marks,d[key])?d[key]:'todo'
export const source=(s,path)=>'https://github.com/Tiee7/learning-mate/blob/'+s.sha+'/'+s.id+'/'+path
const assert=(v,msg)=>{if(!v)throw Error(msg)}
const label=flag=>flag?'同':'异'
const unique=xs=>[...new Set(xs.filter(Boolean))]
const counts=(qs,kind)=>qs.filter(q=>q.kind===kind).length
const track=q=>q.track||'base'
const name=t=>({base:'主组',B:'B 组',oral:'口语',seminar:'研讨'})[t]||t
const historyProof=['https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582345700037.pdf#page=44','https://main.un.org/securitycouncil/sites/default/files/89-92_08_6_zh.pdf#page=1','https://history.state.gov/milestones/1977-1980/panama-canal']
const docs={
  english:['oral.js#L143-L172','course.js'],
  history:['exercises.js#L20-L94','README.md#L23'],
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
  if(s.id==='english'&&/^@B4[89]$/.test(group?.id))return '人教社明确戏剧属选学。本组只作选学参考，题名和次序待查。'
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
export function review(sources,audit,films=[]){
  const movies=indexFilms(films,sources)
  assert(audit.v===1&&sources.length===9&&new Set(sources.map(s=>s.id)).size===9,'学科快照缺失')
  const rows=[],nodes=new Map(),ids=new Set(),subjects=new Map()
  const add=(kind,s,l,item)=>{
    const key=[kind,s.id,item.code].join('/')
    assert(!ids.has(key),'核查号重复 '+key)
    ids.add(key)
    const path=item.path||[s.source]
    const row={kind,key,s,l,books:[l.book],hold:l.hold||'',path,public:[],...item}
    row.search=normalize([s.name,s.id,s.id+'/'+l.id,l.id,l.title,l.context,l.hook,row.hold,row.code,row.title,row.detail,kind==='films'?row.video.text:row.reason,row.action,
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
      const video=movie(movies,s,l)
      const node=add('matrix',s,l,{code:l.id,...(s.id==='geography'?{path:[s.source,'REUSE.md',...(video.text.includes('R01')?['visual-r01/SOURCES.md']:[])]}:{}),title:l.title,detail,reason:l.hook,focus,group,qs,unit,summary,levelSummary,video,
        action:[levelSummary,caution(s,l),video.text].filter(Boolean).join('。'),extra:[summary,l.requires.join(' '),mediaSearch(video),...qs.map(q=>q.key+' '+q.prompt)].join(' '),links:[]})
      nodes.set(code,node)
      if(l.hold){
        const [title,reason,step,...urls]=editions[s.id]
        add('edition',s,l,{code:l.id,title,detail,reason:'2026-12-31 核证 · '+reason,public:[...urls,'https://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html',...(s.id==='history'?[historyProof[0]]:[])],path:[s.id==='history'?'README.md#L38':s.source],
          action:held(s,l,group)+step+paperCheck})
      }
    }
  }
  const comparison=(s,k)=>k==='9B19-1-B'||k==='9B19/B'?historyProof:['https://github.com/Tiee7/learning-mate/blob/'+baseline+'/study/data/'+s.id+'.json',
    'https://github.com/Tiee7/learning-mate/commit/'+(s.id==='history'?'674b1dec0170172bc0e16560e9a5755e17458fb4':'54052a7bea4ed1eb15c22bcf364675d269036916')]
  const proof=s=>s.id==='history'?['review/R5.md','exercises.js#L20-L94']:['practice/ORAL.md','tests/positions.py']
  const clues={
    '8A07-2-B':'两题同在北京签约。核战争背景、条约名与签约年代是否足以排除另一课。',
    '8B12-2-B':'以两届大会的时间和任务区分，核经济体制目标与基本路线的提法。',
    '8B19-2-B':'核大会时间与目标期限，避免把目标提出当作目标实现。',
    '8B23-2-B':'核报告提出的阶段任务与另一课基本路线的差异。',
    '8B20-2-B':'都写北京提出。核对提出者、场合、年份与表述对象。',
    '9B06-2-B':'都写伦敦议会。给出法案与年代背景，核政治权力和工厂管理的区别。'
  }
  for(const p of audit.follow){
    const {s,all,tasks}=subjects.get(p.subject),a=tasks.get(p.left),b=tasks.get(p.right)
    const x=all.get(a.owner),y=all.get(b.owner)
    assert(p.separated===(signature(a)!==signature(b)),'复核结论已过期')
    const fix=({ '9B19-1-B':'集成版改为万隆、纳米比亚独立与运河交接的时序。核签约与交接的差别。','EN036-R3':'改为宾格与主格辨析。核与单元搭配题的目标差异。',
      'EN187-R3':'改为连接词选择。核 or not 紧接连接词的条件。',
      '9B18-1':'改为苏联成立至解体的时间线，核对年份与易混节点。',
      '9B18-1-B':'改为跨国时序排列，核三件史实的时间和出处。' })[b.key]||'北京三场会议已加入文件线索，核各组是否仅有一项得到材料支持。'
    add('gap',s,y,{code:b.key,title:categories[p.category][0],category:p.category,targets:[a,b],path:proof(s),public:comparison(s,b.key),
      detail:a.key+' · '+a.prompt+' / '+b.key+' · '+b.prompt,books:unique([x.book,y.book]),hold:unique([x.hold,y.hold]).join(' / '),
      reason:p.separated?'原题已分离 · 变更 '+p.edits.join('、'):'共用图签，核过两侧答案不同且不在对方选项中。保留各自练习，文字统计只计一次。',separated:p.separated,
      action:p.separated?fix+' 需由教师分别盲答，确认选项唯一及反馈准确。':(clues[b.key]||'')+categories[p.category][1]})
  }
  for(const p of audit.priorSets){
    const {s,all,tasks}=subjects.get(p.subject),[owner,t]=p.key.split('/')
    const l=all.get(owner),targets=s.tasks.filter(q=>q.owner===owner&&q.level&&track(q)===t).sort((a,b)=>a.level-b.level)
    assert(targets.length===5&&targets.every((q,i)=>q.level===i+1)&&p.hits.every(k=>targets.includes(tasks.get(k))),'五级回放缺题')
    const separated=!p.current.length
    assert(targets.every(q=>q.owner===owner&&track(q)===t),'五级归属已变更')
    add('sets',s,l,{code:p.key,title:(owner.startsWith('@')?'共享':'本课')+' · '+(s.id==='history'&&t==='base'?'A 组':name(t)),
      targets,path:proof(s),public:comparison(s,p.key),separated,detail:'原重合 '+p.hits.join('、'),reason:separated?'本套五级现已无重合':'仍需复核 '+p.current.join('、'),
      action:'按原题入口复查 1–5 级次序、材料与唯一作答依据，另查错题重试。'})
  }
  for(const f of films){
    const {s,all}=subjects.get(f.subject)
    const linked=related(f,s)
    const cross=f.scope==='crosswalk'
    const l=cross?{id:'',title:'',book:'七下'}:linked[0]||{id:'',title:'',book:'九上'},alias=f.alias||f.id
    const title=cross?'人教七下 · '+f.title:f.scope==='intro'?'绪论 · 化学使世界变得更加绚丽多彩':
      f.scope==='activity'?'实验活动 1 · '+f.title:f.scope==='section'?'课题 '+f.id.split('-')[0]+' · '+(f.title||{A02:'物质的变化和性质',A03:'科学探究',A04:'化学实验基本操作',A05:'我们周围的空气'}[f.alias]):l.title
    const video=cross?{state:'reference',f,text:'人教原课 · 仅跨版关联'}:f.scope==='activity'?{state:'activity',f,text:'实验活动单列，无对应课号'}:f.scope==='intro'?{state:'intro',f,text:'已验文件 · 绪论单列，无对应课号'}:movie(movies,s,l)
    assert(video.f===f,'成片与课题定位不一致 '+alias)
    add('films',s,l,{code:alias,title,video,linked,path:[s.media.path],
      detail:f.version+' · '+({'prior-decode':'沿用完整解码记录',hash:'仅核文件字节与摘要',ledger:'仅核私有清单'})[f.verification]+' · '+(f.durationMs/1000).toFixed(3)+' 秒 · '+f.bytes+' 字节',
      reason:video.text+' · SHA-256 '+f.digest,extra:mediaSearch(video)+' '+linked.map(x=>x.id).join(' '),
      action:cross?'湘教 '+f.reference+'。仅供主题参照，非湘教数字 B03，不计逐课覆盖。':f.scope==='activity'?'A08 为第二单元实验活动 1，仅供 CH07 活动参照，不对应 CH08，不计逐课覆盖。':f.scope==='intro'?'原音 A01 为绪论，数字教材未设对应课号。不按编号套入 CH01，不计逐课覆盖。':f.scope==='section'?'A 号与 CH 号不同。按教材课题关联 '+linked.map(x=>x.id).join('、')+'，不作逐课成片计数。':
        s.id==='mathematics'&&['EPM011','EPM012','EPM015','EPM017','EPM020'].includes(f.id)?'已核修订成片文件与原科听审记录。只用修剪后成片，原音不得直接复用。':
        f.verification==='hash'?'本轮仅校验 MP4 字节数和 SHA-256，未重新解码。':f.file?'沿用先前双轨与完整解码记录。复听依据见原科记录。':'仅核合并清单和原科听审依据。媒体在私有库，本包不提供播放。'})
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
  {
    const {s,tasks,all}=subjects.get('history')
    const targets=['8B04-1','9B19-1'].map(k=>tasks.get(k))
    const [x,y]=targets.map(t=>all.get(t.owner))
    add('risk',s,y,{code:targets[1].key,title:'万隆会议 · A1 同义题对',path:['review/R5.md#L27','exercises.js'],
      detail:targets.map(q=>q.key+' '+q.prompt).join(' / '),reason:'原来只差召开与举行。九下集成审校改考纳米比亚独立年份，八下仍考万隆会议。',
      action:'分别复测新 A1 和跨洲排序 B1。保留原学科底本和独立成绩，教师待终审。',public:historyProof,
      targets,books:unique([x.book,y.book])})
  }
  for(const [id,key,title,action,path] of risks){
    const {s,all,tasks}=subjects.get(id),q=tasks.get(key)
    assert(q,'抽查题号不存在 '+key)
    const l=all.get(q.owner)
    add('risk',s,l,{code:key,title,action,path:[path],detail:l.title+' · '+q.prompt,reason:'待学科教师独立核验，未判定题目有误。',targets:[q]})
  }
  return rows
}
export function filter(rows,{kind='',subject='',book='',category='',query='',stage=''},draft={},progress=new Map(),notes={}){
  const words=query.trim().split(/\s+/).map(normalize)
  return rows.filter(r=>{
    if(kind&&kind!==r.kind||subject&&subject!==r.s.id||book&&!r.books.includes(book)||category&&category!==r.category)return false
    if(['legacy','missing','direct','section','intro','activity','repair','reference'].includes(stage)||stage==='ledger'&&r.kind==='matrix'){
      if(r.video?.state!==stage)return false
    }else if(r.kind==='matrix'){
      if(stage==='hold'&&!r.hold||stage==='link'&&!r.links.length||stage==='miss'&&!pending(r,progress).length)return false
    }else if(stage==='separated'||stage==='open'){
      if((stage==='separated')!==r.separated)return false
    }else if(stage==='bytes'||stage==='ledger'){
      if((stage==='bytes')!==!!r.video?.f?.file)return false
    }else if(stage==='noted'||stage==='unread'){
      if((stage==='noted')!==!!current(r,notes))return false
    }else if(stage&&stage!==mark(draft,r.key))return false
    return words.every(w=>w.startsWith('=')?
      [r.code,r.l.id,r.s.id+'/'+r.l.id,...(r.linked||[]).map(x=>x.id),...(r.targets||[]).map(t=>t.key)].some(v=>normalize(v)===w.slice(1)):
      r.search.includes(w)||matchesMediaHash(r.video,w))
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
export function csv(rows,draft={},notes={}){
  const head=['核查号','分类','学科','课程或组','册次','课程或组名','项目','定位与题面','证据或首问','处理与验收条件','本课与组测','前置','跨科建议','版本限制','关联题号','原课或组','学科提交','源文件','公开依据','本地草记','放行','核验日期','依据或版本定位','实际差异','责任学科复核记录','复测结果','成片清单','归档文件','听审依据','核查格式','独立核对声明','课程标识']
  const items=rows.map(r=>{const note=current(r,notes),f=r.video?.f;return [r.key,labels[r.kind],r.s.name,r.l.id,r.books.join('/'),r.l.title,r.title,r.detail,r.reason,r.action,r.summary,
    r.pre?.id||r.l.requires?.join(' '),r.links?.map(x=>x.subject+'/'+x.id+' '+x.text).join(' / '),
    r.hold,r.targets?.map(t=>t.key).join(' '),r.targets?.map(t=>t.owner).join(' '),r.s.sha,
    r.path.map(p=>source(r.s,p)).join(' '),r.public.join(' '),r.kind==='matrix'?'':marks[mark(draft,r.key)],'未放行',note?.date,note?.locator,note?.reason,note?.reviewer,decisions[note?.decision],
    f?archiveLink(f,f.source):'',f?.file?archiveLink(f,f.file):'',f?archiveLink(f,f.proof):'',version,note?'是':'',r.l.id?r.s.id+'/'+r.l.id:'']})
  return '\uFEFF'+[head,...items].map(a=>a.map(cell).join(',')).join('\r\n')+'\r\n'
}
