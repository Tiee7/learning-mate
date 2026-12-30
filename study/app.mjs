import {indexFilms,movie,mediaSearch} from './film-index.mjs'
import {normalize,validate,inspect,entries,find,release} from './contract.mjs'
import {resume,readerURL,board,schedule} from './learning.mjs'
import {storage,status,remember} from './state.mjs'
const $=id=>document.getElementById(id)
const store=storage(()=>localStorage,msg=>{$('storage').hidden=false;$('storage').textContent=msg})
const escape=x=>String(x).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const tag=(x,warn=false)=>x?'<span class="tag'+(warn?' warn':'')+'">'+escape(x)+'</span>':''
const data=async file=>{
  const res=await fetch('./data/'+file+'.json',{cache:'no-cache'})
  if(!res.ok)throw Error('无法读取 '+file)
  return res.json()
}
let movies
const progress=new Map(), stats=new Map()
const params=new URLSearchParams(location.search)
let sub=params.get('s')||'',page=Math.max(1,Number.parseInt(params.get('page'))||1),all,rows
const size=16
function totals(group,k){return group.reduce((n,s)=>n+stats.get(s.id)[k],0)}
function pressed(flag){return 'aria-pressed="'+!!flag+'"'}
function path(s,x,q){
  if(x.kind==='draft')return 'https://github.com/Tiee7/mrcloud/blob/'+s.sha+'/'+x.route
  const url=new URL('reader.html',location.href)
  url.searchParams.set('s',s.id)
  url.searchParams.set('id',x.id)
  if(q)url.searchParams.set('q',q.key)
  if(location.search)url.searchParams.set('filters',location.search.slice(1))
  return url.href
}
function source(s){
  return 'https://github.com/Tiee7/'+(s.storage?'learning-mate':'mrcloud')+'/blob/'+s.sha+'/'+(s.storage?s.id+'/':'')+s.source
}
function renderShelf(){
  const real=all.filter(s=>stats.get(s.id).lessons)
  const total=totals(all,'lessons'),holds=totals(all,'holds')
  const pendingBio=stats.get('biology')?.holds||0
  const n=[...progress.values()].reduce((sum,p)=>sum+p.pending.size,0)
  $('summary').textContent=real.length+' 科已接入 · '+total+' 课时 · '+totals(all,'items')+' 道去重题 · '+n+' 道待订正'
  $('notice').textContent='版本与覆盖　'+(holds-pendingBio)+' 课九下待核或沿用旧版 · 生物 '+pendingBio+' 课节序暂配 · 教师待验收　查看明细'
  $('audit').innerHTML=all.map(s=>{
    const a=stats.get(s.id),issues=release(s)
    return '<tr><td><a target="_blank" rel="noopener" href="'+source(s)+'">'+s.name+' · '+s.sha.slice(0,8)+'</a></td>'+
      [a.lessons,a.items+' / '+a.raw,a.local+' / '+a.exclusive,a.shared,a.exams+' / '+a.units,a.examItems,issues.join(' · ')||'题组齐，待教研审核'].map(t=>'<td>'+escape(t)+'</td>').join('')+'</tr>'
  }).join('')
  $('media').innerHTML=all.map(s=>'<li><a target="_blank" rel="noopener" href="https://github.com/Tiee7/learning-mate/blob/'+s.sha+'/'+s.id+'/'+escape(s.media.path)+'">'+escape(s.name)+' ↗</a>　'+escape(s.media.status)+'</li>').join('')
  $('shelf').innerHTML=[null,...all].map(s=>{
    const key=s?.id||'',pool=s?[s]:real,number=totals(pool,'lessons'),done=pool.reduce((n,t)=>n+progress.get(t.id).count,0)
    const problems=pool.reduce((n,t)=>n+progress.get(t.id).pending.size,0)
    return '<button data-s="'+key+'" '+pressed(key===sub)+'><em>'+(number?number+' 课':'待接入')+'</em><strong>'+(s?.name||'全部学科')+
    '</strong><small>'+(number?'已学 '+done+' · 错题 '+problems:totals(pool,'drafts')+' 份旧审稿')+
    '</small><progress aria-label="已标记学习" value="'+done+'" max="'+(number||1)+'"></progress></button>'
  }).join('')
  const recent=all.filter(s=>!sub||s.id===sub).map(s=>({s,p:progress.get(s.id)})).sort((a,b)=>b.p.at-a.p.at)[0]
  const active=recent.s,plan=board(store,active,recent.p),last=plan.last
  const x=last&&[...active.lessons,...active.groups].find(x=>x.id===last.id)
  const filters=location.search.slice(1)
  $('resume').innerHTML=x?'上次打开　'+active.name+' · '+x.book+'<a id="continue" href="'+escape(readerURL(active,last,'',filters))+'">继续 '+escape(x.title)+(last.q?' · '+escape(last.q):'')+' →</a>':''
  const focus=$('book').value&&active.lessons.find(l=>l.book===$('book').value)
  const hint=plan.suggest(focus||plan.base)
  const url='student.html?s='+active.id+(focus?'&id='+focus.id:'')
  const count=plan.due.filter(l=>l.due<=plan.today).length
  $('daily').innerHTML='<div><strong>'+(x||sub?escape(active.name)+' · 今天的建议':'第一次学习')+'</strong><p>'+
    (x||sub?escape(hint.l.title)+'　'+escape(hint.reason):'先选下方学科，或打开学习计划挑一节课。')+
    '</p></div><div>'+(x||sub?'<a id="nextStep" href="'+escape(readerURL(active,hint.target,'',filters))+'">开始 →</a>':'')+
    '<a id="planner" href="'+escape(url)+'">学习计划'+(count?' · '+count+' 待复习':'')+'</a><a href="student.html?tab=backup">备份</a></div>'
}
function render(reset=false){
  if(reset)page=1
  const query=$('q').value,kind=$('kind').value,book=$('book').value,state=$('state').value
  const pool=state.startsWith('video-')?rows.filter(r=>!r.q&&r.video.state===state.slice(6)):rows
  const matches=find(pool,{subject:sub,book,state,kind:kind||(!query&&state!=='miss'?'course':''),query},progress)
  const pages=Math.max(1,Math.ceil(matches.length/size))
  page=Math.min(page,pages)
  const u=new URLSearchParams()
  for(const [k,v] of Object.entries({s:sub,q:query,kind,book,state,page:page>1?page:''}))if(v)u.set(k,v)
  history.replaceState(null,'',location.pathname+(u.size?'?'+u:''))
  renderShelf()
  $('review').href='review.html'+(sub?'?kind=matrix&subject='+sub:'')
  const s=all.find(s=>s.id===sub)
  $('results').textContent=!sub&&!kind&&!query&&!state&&!book?totals(all,'lessons')+' 课时 · '+totals(all,'exams')+' 组章测':(s?.name||'全部学科')+' · '+matches.length+' 项'
  $('scope').hidden=!s
  if(s){
    const a=stats.get(sub)
    $('scope').textContent=a.lessons?'去重题 '+a.items+' / '+a.raw+'　逐课五级 '+a.local+' / '+a.lessons+'（其中至少一套无重合 '+a.exclusive+' 课）　共享五级 '+a.shared+' 组　章测通关 '+progress.get(sub).passed+' / '+a.exams+' 组　'+(a.holds?a.holds+' 课版本待核。':'')+(s.id==='geography'?'七下、八年级旧稿音禁止重配。':'')+(s.id==='biology'?'教材节次暂配，既有稿音禁止重配。':s.id==='civics'?'第 4、5 级含自评，另有 10 组案例研讨。':s.id==='english'?'口语五步逐课练，末步自评。单元另有选择、键入和读说各一组。':s.id==='geography'?'章测按历史满分计。':s.id==='history'?'历史 A、B 两套合计 '+a.localSets+' 组。':''):'仅供查阅旧稿，暂缺可验证的数字教材。'
  }
  $('list').innerHTML=matches.slice((page-1)*size,page*size).map(({s,x,q,label,parent,local,shared})=>{
    const p=progress.get(s.id),state=p.results.get(x.id),draft=x.kind==='draft',warning=x.hold||x.note
    const key=x.id.startsWith('@')?'':(x.id.startsWith('EPC')?s.id+'/':'')+x.id+'　'
    const meta=tag(s.name)+key+escape(x.book)+' · '+escape(parent?.title||label)
    const error=q?p.pending.has(q.key):state.wrong.length>0
    const first=meta+'　'+(q?tag(label):draft?'':tag(local?'本课五级':shared?'共享五级':'单课练习'))+tag(warning,true)+tag(error?'待订正':'',true)+tag((state.passed||p.results.get(x.unit)?.passed)?'章测已过':'')
    const video=q?null:movie(movies,s,x),film=video?.f
    const archive=video?.refs?tag(video.text)+'<a class="cross-reference" href="review.html?kind=films&amp;subject=geography&amp;query='+encodeURIComponent('='+x.id)+'">查人教片 '+video.refs.length+' 部 ↗</a>':film?'<a class="film" href="review.html?kind=films&amp;subject='+s.id+'&amp;query='+encodeURIComponent('='+ (film.alias||film.id))+'">'+escape(video.text+' · '+film.version)+' ↗</a>':tag(video?.text)
    const link='href="'+escape(path(s,x,q))+'"'+(draft?' target="_blank" rel="noopener"':'')
    const track={oral:'本课口语',seminar:'案例研讨',decision:'读句辨意',writing:'双稿自评',map:'地图取证',typed:'单元键入',workshop:'单元读说',reading:'证据定位',B:'B 套',order:'排序挑战',applied:'拓展计算'}[q?.track]
    const desc=q?x.title+' · '+(track?track+' · ':'')+q.key+(q.context?' · '+q.context:''):x.hook||x.context
    return '<article class="row" data-sub="'+s.id+'" data-id="'+x.id+'"><div><p class="meta">'+first+archive+'</p><a class="title" '+link+'>'+escape(q?.prompt||x.title)+'</a><p class="hint">'+escape(desc)+'</p></div>'+
      '<div class="actions">'+(!q&&!draft?'<button data-action="review" '+pressed(state.review)+'>'+(state.review?'已列复习':'待复习')+'</button><button data-action="mark" '+pressed(state.marked)+'>'+(state.marked?'✓ 已学':'标记已学')+'</button>':'')+
      '<a class="primary" '+link+'>'+(draft?'原稿 ↗':q?'去练习 →':'进入 →')+'</a></div></article>'
  }).join('')||'<p class="row">暂无匹配项，可修改关键词、切换册次或重置筛选。</p>'
  $('page').textContent=page+' / '+pages
  $('prev').disabled=page===1
  $('next').disabled=page===pages
}
function refresh(){
  for(const s of all)progress.set(s.id,status(store,s))
  render()
}
async function start(){
  const index=await data('index')
  all=await Promise.all(index.map(async item=>{
    const s=await data(item.id)
    validate(s)
    const a=inspect(s)
    if(s.sha!==item.sha||s.id!==item.id||Object.keys(a).some(k=>a[k]!==item[k]))throw Error('数据版本不一致，请重新载入')
    stats.set(s.id,a)
    return s
  }))
  movies=indexFilms(await data('films'),all)
  if(!stats.has(sub))sub=''
  rows=all.flatMap(entries).sort((a,b)=>Number(!!a.q)-Number(!!b.q))
  for(const r of rows)if(!r.q){
    r.video=movie(movies,r.s,r.x)
    r.search+=normalize(mediaSearch(r.video)+' '+r.s.id+'/'+r.x.id)
  }
  for(const id of ['q','book','kind','state']){
    const node=$(id)
    node.value=params.get(id)||''
    if(node.selectedIndex===-1)node.selectedIndex=0
    node.oninput=()=>{
      if(id==='state'&&node.value.startsWith('video-'))$('kind').value='course'
      if(id==='kind'&&node.value&&node.value!=='course'&&$('state').value.startsWith('video-'))$('state').value=''
      render(true)
    }
  }
  $('shelf').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    sub=b.dataset.s;render(true)
    $('shelf').querySelector('[aria-pressed=true]').focus({preventScroll:true})
  }
  $('list').onclick=e=>{
    const action=e.target.dataset.action
    if(!action)return
    const {sub:key,id}=e.target.closest('article').dataset
    const subject=all.find(s=>s.id===key)
    if(action==='review')schedule(store,subject,id,progress.get(key).results.get(id).review?null:0)
    else remember(store,subject,id,action)
    refresh()
    $('list').querySelector('[data-sub="'+key+'"][data-id="'+id+'"] [data-action="'+action+'"]')?.focus({preventScroll:true})
  }
  for(const [id,delta] of [['prev',-1],['next',1]])$(id).onclick=()=>{page+=delta;render();$('catalog').scrollIntoView()}
  $('clear').onclick=()=>{sub='';for(const k of ['q','book','kind','state'])$(k).value='';render(true)}
  window.addEventListener('storage',e=>{if(!e.key?.startsWith('learning-mate.review.'))refresh()})
  window.addEventListener('pageshow',refresh)
  $('catalog').hidden=false
  refresh()
}
start().catch(e=>{$('summary').textContent='课程没有载入，请从静态服务打开。'+e.message;console.error(e)})
