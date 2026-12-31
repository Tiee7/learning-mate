import {batch} from './transfer-ui.mjs'
import {record,current,decisions,today} from './teacher.mjs'
import {archiveLink} from './film-index.mjs'
import {storage,status,trialSpace} from './state.mjs'
import {review,labels,marks,mark,storeKey,source,filter,csv,pending} from './review-model.mjs'
import {categories} from './criteria.mjs'
const $=id=>document.getElementById(id)
const E=text=>String(text??'').replace(/[&<>"']/gu,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const trial=storage(()=>trialSpace(sessionStorage))
const storageBox=storage(()=>localStorage,msg=>{$('storage').hidden=false;$('storage').textContent=msg})
const options=map=>Object.entries(map).map(([v,t])=>'<option value="'+E(v)+'">'+E(t)+'</option>').join('')
const hints={
  gap:'跟踪上轮 14 对疑似重合题。7 对题面已分离，另 7 对为同地图签异事或异角度。先看两侧原题再记录意见，题面不同仍需教师判断。',
  sets:'复查上轮 22 套，10 套已无重合，12 套仍有局部重合。按题干与材料比对，1,189 个节点均有一套无重合五级。另查重点抽查的万隆 A1 同义题。',
  pair:'当前 57 组共 70 个额外题位。63 个为先修共用，7 个为历史同图签，答案各异。每项与组内首题比对。',
  films:'130 部中 64 部沿用解码记录，16 部仅核文件字节和摘要，50 部仅核私有清单。逐课对应 115 部。地理 5 部跨版参照，化学 8 部按课题关联，绪论和实验活动各 1 部单列。仅 AI 复听，教师终审未完成。链接需联网，本包不含视频。',
  edition:'共 126 课九下与 53 课生物有明确限制。公开书目、结构图和试教记录各有适用范围。其他课程也需核本校用书，物理、化学、地理等另见课程矩阵。',
  risk:'万隆 A1 同义题已改，需复测。九科样本含专业安全、法条、史料与旧媒体。按原记录复查风险，未重新听审或派发制作。无记录的课仍需教师验收。',
  matrix:'按项目学习节点展示。各科知识点粒度不同，不能据此认定课标全覆盖。标注的组测和共享任务归所在组。跨科建议不改变先修关系。待订正只显示当前标签页的教师试做。'
}
const params=new URLSearchParams(location.search),fields=['query','subject','book','stage','category']
const per=10
let notes={},editing=null
let transfer,editingNotes
let kind=Object.hasOwn(labels,params.get('kind'))?params.get('kind'):'gap'
let page=Math.max(1,parseInt(params.get('page'),10)||1),rows,list,draft,subjects
const progress=new Map()
function changeKind(){
  $('category').hidden=!['pair','gap'].includes(kind)
  $('category').value=''
  $('stage').innerHTML=options(kind==='matrix'?{'':'全部状态',hold:'印本限制',link:'跨科建议',miss:'试做待订正',missing:'未核到逐课成片',legacy:'旧素材待核',repair:'定点返修',direct:'逐课文件',ledger:'仅核清单',reference:'跨版参照',section:'仅课题关联'}:{'':'全部记录',...(['gap','sets'].includes(kind)?{open:'仍有重合',separated:'已无重合'}:{}),
    ...(kind==='films'?{bytes:'已验文件',ledger:'仅核清单',direct:'已验逐课文件',reference:'跨版参照',section:'仅课题关联',intro:'绪论单列',activity:'实验活动单列'}:{}),unread:'无教师记录',noted:'有教师记录',...marks})
  $('hint').textContent=hints[kind]
  $('help').textContent=kind==='matrix'?'出题和解锁沿用原页规则。导出不含学生作答。':'教师记录与草记只存本机。导出包含复核代号和依据，请妥善保管。'
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.kind===kind)
}
function jump(s,id,key,label){
  const p=new URLSearchParams({s,id,from:'review',filters:location.search.slice(1)})
  if(key)p.set('q',key)
  return '<a href="reader.html?'+E(p)+'">'+E(label)+'</a>'
}
function outside(url,text){return '<a target="_blank" rel="noopener noreferrer" href="'+E(url)+'">'+E(text)+' ↗</a>'}
function card(r){
  const {s,l}=r
  const targets=(r.targets||[]).map(t=>jump(s.id,t.owner,t.key,t.key))
  if(r.linked)for(const x of r.linked)targets.push(jump(s.id,x.id,'',x.id+' · '+x.title))
  if(!targets.length&&l.id)targets.push(jump(s.id,l.id,'','打开本课'))
  if(r.kind==='gap'&&!r.separated)for(const t of r.targets.slice(1)){
    const params=new URLSearchParams({kind:'pair',subject:s.id,query:'='+t.key})
    targets.push('<a href="review.html?'+E(params)+'">对照 '+E(t.key)+'</a>')
  }
  if(r.pre)targets.push(jump(s.id,r.pre.id,'','复习 '+r.pre.id))
  let more='',note=''
  if(r.kind==='matrix'){
    const missed=pending(r,progress)
    const byKind=(qs,kind)=>qs.find(q=>q.kind===kind)
    const first=byKind(r.qs,'diagnostic')||byKind(r.unit,'diagnostic')
    const exam=byKind(r.unit,'exam'),practice=byKind(r.qs,'level')
    const link=(t,label)=>t&&targets.push(jump(s.id,t.owner,t.key,label))
    link(first,first?.owner===l.id?'本课诊断':'所在组诊断')
    link(practice,'本课练习')
    link(exam,'所在组测')
    for(const t of missed)link(t,'订正 '+t.key)
    const requires=l.requires.map(id=>jump(s.id,id,'',id)).join('')
    if(requires)more+='<p class="related">前置 '+requires+'</p>'
    for(const t of r.links)more+='<p class="related">跨科建议 '+jump(t.subject,t.id,'',t.title)+E(t.text)+'</p>'
  }else{
    const key=E(r.key),state=mark(draft,r.key)
    note='<label>草记<select aria-label="'+E(r.code)+' 草记" data-mark="'+key+'">'+Object.entries(marks).map(([k,v])=>'<option value="'+k+'"'+(k===state?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'
  }
  const sources=[...r.path.map((p,i)=>outside(source(s,p),i?'依据 '+(i+1):'源记录')), ...r.public.map((url,i)=>outside(url,['gap','sets'].includes(r.kind)&&r.public.length===2?['上轮快照','修订提交'][i]:'公开证据 '+(i+1)))]
  for(const ref of r.video?.refs||[])sources.push(outside(archiveLink(ref,ref.proof),ref.id+' 人教参照'))
  const film=r.video?.f
  if(film){
    sources.push(outside(archiveLink(film,film.source),'归档清单'),outside(archiveLink(film,film.proof),'复听依据'))
    if(film.file)sources.push(outside(archiveLink(film,film.file),'成片文件'))
  }
  if(r.kind!=='matrix'){
    const saved=current(r,notes)
    if(saved)more+='<p class="reviewed">'+E([saved.date,saved.reviewer,decisions[saved.decision],saved.locator,saved.reason].join(' · '))+'</p>'
    note+='<button data-confirm="'+E(r.key)+'">'+(saved?'更新记录':'教师复核')+'</button>'
  }
  const info=r.kind==='matrix'||r.kind==='films'?'':' · '+l.title
  return '<article data-key="'+E(r.key)+'"><p class="meta"><span class="tag">'+E(s.name)+'</span><span class="code">'+E((r.code.startsWith('EPC')?s.id+'/':'')+r.code)+'</span>'+E(r.books.join(' / '))+
    (r.hold?'<span class="tag warn">'+E(r.hold)+'</span>':'')+'</p><h3>'+E(r.title+(r.title===l.title?'':info))+
    '</h3><p class="main">'+E(r.detail)+'</p><p class="reason">'+E(r.reason)+'</p>'+
    (r.summary?'<p>'+E(r.summary)+'</p>':'')+'<p class="task">'+E(r.action)+'</p><div class="targets">'+targets.join('')+
    '</div>'+more+'<div class="refs"><div class="sources">'+sources.join('')+'</div>'+note+'</div></article>'
}
function render(reset=false){
  if(reset)page=1
  const options={kind}
  for(const k of fields)if($(k).value)options[k]=$(k).value
  list=filter(rows,options,draft,progress,notes)
  const pages=Math.max(1,Math.ceil(list.length/per))
  page=Math.min(page,pages)
  if(page>1)options.page=page
  history.replaceState(null,'',location.pathname+'?'+new URLSearchParams(options))
  $('found').textContent=labels[kind]+' · '+list.length+' 项'
  $('export').disabled=!list.length
  $('cards').innerHTML=list.slice((page-1)*per,page*per).map(card).join('')||'<p id="empty">没有匹配项。试试重置筛选或改搜课号。</p>'
  $('page').textContent=page+' / '+pages
  $('prev').disabled=page===1
  $('next').disabled=page===pages
}
function refresh(){
  notes=transfer.load()
  draft=storageBox.get(storeKey)
  for(const s of subjects)progress.set(s.id,status(trial,s))
  render()
}
async function read(id){
  const res=await fetch('data/'+id+'.json',{cache:'no-cache'})
  if(!res.ok)throw Error('无法读取 '+id)
  return res.json()
}
async function start(){
  const [index,audit,films]=await Promise.all([read('index'),read('review'),read('films')])
  subjects=await Promise.all(index.map(({id})=>read(id)))
  rows=review(subjects,audit,films)
  transfer=batch(rows,storageBox,refresh)
  $('gate').textContent='教师核查 · 试做仅限本标签页，不读写学生进度'
  $('tabs').innerHTML=Object.entries(labels).map(([k,v])=>'<button data-kind="'+k+'">'+v+'<strong>'+rows.filter(r=>r.kind===k).length+'</strong></button>').join('')
  for(const s of subjects)$('subject').append(new Option(s.name,s.id))
  for(const b of ['七上','七下','八上','八下','九上','九下','九全','跨册'])$('book').append(new Option(b,b))
  for(const [c,[name]] of Object.entries(categories))$('category').append(new Option(name,c))
  changeKind()
  for(const id of fields){
    const n=$(id)
    if(!n.hidden)n.value=params.get(id)||''
    if(n.selectedIndex===-1)n.selectedIndex=0
    n.oninput=()=>render(true)
  }
  $('tabs').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    kind=b.dataset.kind;changeKind();render(true)
  }
  $('clear').onclick=()=>{for(const k of fields)$(k).value='';render(true)}
  $('decision').innerHTML=options({'':'请选择意见',...decisions})
  $('cards').onclick=e=>{
    const id=e.target.dataset.confirm
    if(!id)return
    editing=rows.find(r=>r.key===id)
    editingNotes=transfer.load()
    const last=current(editing,editingNotes)
    $('withdraw').hidden=!last
    $('which').textContent=[editing.s.name,editing.code,editing.title,editing.hold].filter(Boolean).join(' · ')
    $('when').max=today()
    $('when').value=last?.date||today()
    $('who').value=last?.reviewer||''
    $('where').value=last?.locator||''
    $('decision').value=last?.decision||''
    $('why').value=last?.reason||''
    $('own').checked=false
    $('invalid').textContent=''
    $('teacher').showModal()
  }
  $('cancel').onclick=()=>$('teacher').close()
  $('withdraw').onclick=()=>{
    try{
      transfer.change(editing.key,null,editingNotes)
      $('teacher').close()
      $('batchTools').open=true
    }catch(err){$('invalid').textContent=err.message}
  }
  $('confirm').onsubmit=e=>{
    e.preventDefault()
    try{
      const v=record(editing,{reviewer:$('who').value,date:$('when').value,locator:$('where').value,
        decision:$('decision').value,reason:$('why').value,confirm:$('own').checked})
      transfer.change(editing.key,v,editingNotes)
      $('teacher').close()
      render()
      $('cards').querySelector('[data-confirm="'+editing.key+'"]')?.focus({preventScroll:true})
    }catch(err){$('invalid').textContent=err.message}
  }
  $('cards').onchange=e=>{
    const k=e.target.dataset.mark
    if(!k||!Object.hasOwn(marks,e.target.value))return
    draft=storageBox.get(storeKey)
    draft[k]=e.target.value
    storageBox.set(storeKey,draft)
    if($('stage').value){render();$('found').focus({preventScroll:true})}
  }
  $('export').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([csv(list,draft,notes)],{type:'text/csv;charset=utf-8'}))
    a.download='study-'+kind+'-'+list.length+'.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{page+=d;render();$('found').focus();$('found').scrollIntoView()}
  window.addEventListener('storage',e=>{if(e.key?.startsWith('learning-mate.review.'))refresh()})
  window.addEventListener('pageshow',refresh)
  refresh()
  $('desk').hidden=false
}
start().catch(error=>{$('desk').hidden=true;$('gate').textContent='核查数据不可用。'+error.message})
