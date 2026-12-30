import {storage,status,remember} from './state.mjs'
import {validate} from './contract.mjs'
import {links} from './criteria.mjs'
import {board,day,readerURL,lessonFor,schedule,startOf} from './learning.mjs'
import {snapshot,previewRestore,previewLegacy,commit,limit} from './backup.mjs'
const $=id=>document.getElementById(id)
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const store=storage(()=>localStorage,msg=>{$('storage').hidden=false;$('storage').textContent=msg})
const params=new URLSearchParams(location.search)
const tabs={today:'今天',review:'复习计划',proof:'掌握复查',transfer:'跨章迁移',backup:'本机备份'}
let all,s,b,l,tab=Object.hasOwn(tabs,params.get('tab'))?params.get('tab'):'today'
let shown=10
const label=x=>x.id+' · '+x.title
function link(target,title,main=false,subject=s,id=''){
  const href=readerURL(subject,target,'student',location.search.slice(1))
  return '<a '+(id?'id="'+id+'" ':'')+'class="'+(main?'go':'jump')+'" href="'+E(href)+'">'+E(title)+' →</a>'
}
const btn=(action,text,id=l.id)=>'<button data-op="'+action+'" data-id="'+id+'">'+E(text)+'</button>'
const card=(tag,title,desc,actions='',special='')=>'<section class="card '+special+'"><p class="kicker">'+E(tag)+'</p><h2>'+E(title)+'</h2><p>'+E(desc)+'</p><div class="buttons">'+actions+'</div></section>'
function evidence(){
  const t=b.stages.get(l.id)
  const items=[...t.levels.values()].sort((a,b)=>a.q.level-b.q.level)
  const oral=s.id==='english'
  const levels=items.map(({q,self,measured})=>{
    const miss=t.wrong.some(k=>s.tasks.find(v=>v.key===k)?.level===q.level)
    const state=miss?'again':measured?'ok':self?'self':''
    const text=miss?'待订正':measured?'已答对':self?'自评':oral?'口语':'未记录'
    return '<a class="'+state+'" href="'+E(readerURL(s,{id:l.id,q:q.key},'student',location.search.slice(1)))+'"><b>'+q.level+'</b>'+text+'</a>'
  }).join('')
  const summary=oral?'口语五步仅在当次练习中记录，不估算正确率。':'实测答对 '+t.right+' / 5 级 · 自评 '+t.self+' 级'
  const group=s.groups.find(x=>x.id===l.unit)
  const exam=s.tasks.find(q=>q.owner===l.unit&&q.kind==='exam')
  const extra=s.id==='history'?'同一级 A、B 任一答对只算一级，另一套错题仍须订正。':s.id==='civics'?'第四、五级由你对照标准自评。':s.id==='chinese'?'写作自评与五级客观题分开。':'沿用学科页顺序，未解锁的题请从当前可练级别开始。'
  return '<section class="card"><p class="kicker">本课记录 · '+(t.marked?'手动标记已学':'未手动标记')+'</p><h2 id="score">'+summary+'</h2><div class="levels">'+levels+'</div><p>'+extra+'</p><div class="buttons">'+btn('mark',t.marked?'取消已学':'手动标记已学')+btn('date0','今天复习')+'</div></section>'+
    (group?card('所在组 · '+(t.groupPassed?'原页已通过':'尚未通过'),group.title,'章测沿用学科页的规则。组测和共享练习不折算成本课得分。',exam?link({id:group.id,q:exam.key},'去章测'):link({id:group.id},'查看本组')):'')+
    card('掌握依据','怎样看这些记录','答对表示原学科已保存该题通过记录。未记录也可能是练习未保存。阅读、访问、按时复习和自评不能代替客观题作答。')
}
function review(){
  const work=b.misses,due=b.due.filter(t=>t.due<=b.today)
  const slot=t=>card(t.due<=b.today?'今天应复习 · '+t.due:'下次复习 · '+t.due,label(t.l),'复习后选择下次日期。移出计划不会清除错题。',link({id:t.l.id},'打开',false,s)+
    [1,3,7].map(n=>btn('date'+n,n+' 天后',t.l.id)).join('')+btn('remove','移出',t.l.id))
  return card('本机日历 · '+b.today,'待订正 '+work.length+' 题 · 到期 '+due.length+' 课','添加当前课，或调整复习日期。客观分级错题订正后自动安排次日回看。到期只在本页提示。',[0,1,3,7].map(n=>btn('date'+n,n?n+' 天后':'今天')).join(''),'spot')+
    (work.length?'<h2>先订正错题</h2>'+work.slice(0,shown).map(q=>card(q.key,q.prompt,lessonFor(s,q.owner)?.title||'组内任务',link({id:q.owner,q:q.key},'去订正',true))).join('')+(work.length>shown?btn('more','再看十题'):''):'')+
    '<h2>复习日历</h2>'+(b.due.length?b.due.map(slot).join(''):card('日历为空','还没有安排','用上面的日期按钮加入当前课。'))
}
function transfer(){
  const target=b.transfer(l)
  const other=links.filter(pair=>pair.slice(0,2).includes(s.id+'/'+l.id))
  return card('从这句开始',l.hook,'先说出当前问题中你用到的条件，再读下面的问题。',link({id:l.id},'回到原课'),'spot')+
    (target?card('另一章 · '+target.mode,label(target.l),target.l.hook,link(target.target,target.target.q?'试做诊断':'开始学习',true,s,'compare')+link({id:target.l.id},'读这一课')):'')+
    card('自查 · 不计分','换一个问题，还能用同样的方法吗？','分别指出两题中相同的条件和发生变化的条件。回到原题验证你的解释，不能直接照搬答案。',btn('date1','明天再核对'))+
    other.map(([a,c,why])=>{
      const [subject,id]=(a===s.id+'/'+l.id?c:a).split('/')
      const v=all.find(x=>x.id===subject),x=v.lessons.find(x=>x.id===id)
      return card('跨科建议 · '+v.name,label(x),why,link({id},'查看关联课',false,v))
    }).join('')
}
function today(){
  const next=b.suggest(l),pre=b.previous(l),t=b.stages.get(l.id)
  const follow=s.lessons[s.lessons.indexOf(l)+1]
  const w=b.misses[0],last=b.last&&[...s.lessons,...s.groups].find(x=>x.id===b.last.id)
  const due=b.due.filter(x=>x.due<=b.today)
  const diagnostic=startOf(s,l)
  const question=diagnostic.q&&s.tasks.find(q=>q.key===diagnostic.q)
  return (last?card('断点续学'+(b.last.q?' · '+b.last.q:''),last.title,'保留上次课号与可定位的练习。未提交内容依原学科保存规则。',link(b.last,'继续学习',true,s,'resumeNow')):'')+
    (w?card('优先订正 · '+w.key,w.prompt,'此科还有 '+b.misses.length+' 道待订正。',link({id:w.owner,q:w.key},'回到错题',true,s,'correctNow')+btn('review','全部复习任务')):'')+
    (due.length?card('今天应复习 · '+due.length+' 课',label(due[0].l),'先回忆上次容易忽略的条件，再回原题检验。',link({id:due[0].l.id},'复习这课')+btn('review','调整日历')):'')+
    card('建议下一步 · '+next.l.book,label(next.l),next.reason,link(next.target,next.target.q?'打开建议任务':'开始学习',true,s,'advice'),'spot')+
    '<div class="group">'+card('当前课 · '+l.id,l.hook,question?(question.owner===l.id?'先做本课诊断。':'诊断归所在组，完成后回到当前课。'):'这节从原课起点开始。',link(diagnostic,question?'前置诊断':'打开本课',false,s,'diagnose')+(question?link({id:l.id},'学习本课'):'')+btn('proof','查掌握度'))+
    card('知识地图',pre.length?'先修 '+pre.length+' 课':'本课没有列出的前置课',pre.length?'按课程地图回到前置课，错题优先。':'可以直接从当前课开始。',pre.map(x=>link({id:x.l.id},x.l.id+' '+x.l.title+(x.wrong.length?' · 有错题':''))).join('')+btn('transfer','跨章比较'))+'</div>'+
    (follow?card('目录中的下一课',label(follow),follow.hook,link({id:follow.id},'进入下一课',false,s,'following')+btn('date1','明天复习当前课')):card('已经到最后一课','回顾本学科','仍可回到原题练习。',btn('review','复习计划')))
}
function render(choose=false){
  b=board(store,s,status(store,s))
  if(choose)l=b.byId.get(params.get('id'))||b.base
  const url=new URLSearchParams({s:s.id,id:l.id,tab})
  history.replaceState(null,'','?'+url)
  $('date').textContent=b.today+'　/　本机学习记录'
  $('subject').value=s.id
  $('focus').value=l.id
  $('shelfLink').href='./?s='+s.id
  $('tabs').innerHTML=Object.entries(tabs).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+(tab===k)+'"><span>'+v.slice(0,2)+'</span><span>'+v.slice(2)+'</span></button>').join('')
  $('backup').hidden=tab!=='backup';$('area').hidden=tab==='backup'
  $('edition').hidden=!l.hold&&!l.note
  $('edition').textContent=l.hold||l.note||''
  $('content').innerHTML=tab==='backup'?'':({today,review,proof:evidence,transfer})[tab]()
}
function subject(v,initial=false){
  s=v
  $('focus').replaceChildren(...s.lessons.map(x=>new Option(x.book+' · '+label(x),x.id)))
  if(!initial)params.delete('id')
  render(true)
}
function switchTab(k){
  tab=k;shown=10;$('message').textContent='';render()
  $('tabs').querySelector('[aria-pressed=true]').focus({preventScroll:true})
  $('tabs').scrollIntoView({block:'nearest'})
}
function backupTools(){
  let pending,undo,epoch=0
  const say=text=>{$('result').textContent=text}
  const reset=()=>{pending=null;epoch++;$('upload').value='';$('commit').disabled=true}
  function preview(plan,old){
    pending=plan
    $('commit').disabled=!plan.patch.length
    $('commit').textContent=old?'确认迁移':'确认恢复'
    say((old?'仅迁移旧标记 · ':'准备恢复 · ')+plan.subjects.join('、')+'。'+(plan.patch.length?'确认后将更新 '+plan.patch.length+' 项本机存储。':'记录完全相同，无需写入。'))
  }
  $('download').onclick=()=>{
    try{
      const body=JSON.stringify(snapshot(localStorage,all))
      const blob=new Blob([body],{type:'application/json'})
      if(blob.size>limit)throw Error('记录超过 4 MiB')
      const a=document.createElement('a')
      a.download='学伴-学生进度-'+day()+'.json';a.href=URL.createObjectURL(blob);a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),10000)
      say('已生成学生备份。保存在本机，不含教师记录。')
    }catch(err){say('无法导出。'+err.message)}
  }
  $('upload').onchange=async e=>{
    const f=e.target.files[0];reset();if(!f)return
    const id=epoch
    try{
      if(!/\.json$/i.test(f.name)||f.size>limit)throw Error('请选择不超过 4 MiB 的学生 JSON 文件')
      const bytes=await f.arrayBuffer()
      if(id!==epoch)return
      let text
      try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{throw Error('需要 UTF-8 文件')}
      preview(previewRestore(localStorage,all,text),false)
    }catch(err){if(id===epoch)say('整份未导入。'+err.message)}
  }
  $('migrate').onclick=()=>{
    reset()
    try{preview(previewLegacy(localStorage,all),true)}catch(err){say(err.message)}
  }
  $('commit').onclick=()=>{
    try{undo=commit(localStorage,pending);$('undo').disabled=false;render();say('本机进度已更新，可以撤销。')}
    catch(err){say('未恢复。'+err.message)}
    reset()
  }
  $('undo').onclick=()=>{
    try{commit(localStorage,undo);undo=null;$('undo').disabled=true;render();say('已撤销上次变更。')}
    catch(err){say('未撤销。'+err.message)}
    reset()
  }
}
async function start(){
  const read=async f=>(await fetch('data/'+f+'.json',{cache:'no-cache'})).json()
  const index=await read('index')
  all=await Promise.all(index.map(async x=>{
    const item=await read(x.id);validate(item)
    if(item.id!==x.id||item.sha!==x.sha)throw Error('学科版本不一致')
    $('subject').disabled=true
    return item
  }))
  if(all.length!==9||new Set(all.map(x=>x.id)).size!==9)throw Error('九科快照不完整')
  $('subject').replaceChildren(...all.map(x=>new Option(x.name,x.id)))
  $('subject').disabled=false
  subject(all.find(x=>x.id===params.get('s'))||all[0],true)
  $('subject').onchange=e=>subject(all.find(x=>x.id===e.target.value))
  $('focus').onchange=e=>{l=b.byId.get(e.target.value);$('message').textContent='';render()}
  $('tabs').onclick=e=>{const key=e.target.closest('button')?.dataset.tab;if(key)switchTab(key)}
  $('content').onclick=e=>{
    const {op,id}=e.target.dataset
    if(!op)return
    if(Object.hasOwn(tabs,op))return switchTab(op)
    if(op==='more')shown+=10
    else if(op==='mark')remember(store,s,id,'mark')
    else{
      const days=op==='remove'?null:Number(op.slice(4))
      schedule(store,s,id,days)
      $('message').textContent=days===null?'已移出复习计划。':id+' · 已安排 '+day(days)+' 复习。'
    }
    render()
  }
  backupTools()
  window.addEventListener('pageshow',()=>render())
  window.addEventListener('storage',e=>{if(!e.key?.startsWith('learning-mate.review.'))render()})
}
start().catch(err=>{$('message').textContent='无法加载学习计划。'+err.message})
