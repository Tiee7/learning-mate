'use strict'
const el=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ids=xs=>Object.fromEntries(xs.map(x=>[x.id,x]))
const num=l=>String(Number(l.id.slice(3))).padStart(2,'0')
const key='learning-mate.biology.v1', hub='learning-mate.study.v1.biology'
const tabs=['前置诊断','一级','二级','三级','四级','五级']
const words=['七上','七下','八上','八下']
const warn=()=>el('notice').textContent='浏览器未能读写学习记录，本次可以继续学习。'
function read(k){
  try{const obj=JSON.parse(localStorage.getItem(k));return obj&&typeof obj==='object'&&!Array.isArray(obj)?obj:{}}
  catch{warn();return {}}
}
function save(k=key,v=state){try{localStorage.setItem(k,JSON.stringify(v))}catch{warn()}}
const state=read(key)
for(const k of ['answers','marked','exams','draft','labs','read'])if(!state[k]||typeof state[k]!=='object')state[k]={}
const {marked,read:finished,answers,exams,draft}=state
let L,P,Q,G,lessons,standards,groups,tasks,points,textbook
const root=el('root')
const b=(href,t,c='')=>'<a class="'+c+'" href="#'+href+'">'+t+'</a>'
const btn=(attr,t,c='')=>'<button type="button" class="'+c+'" '+attr+'>'+t+'</button>'
const tag=(t,c='')=>'<span class="badge '+c+'">'+t+'</span>'
const lessonLink=(x,c='chip')=>b(x.id,'第 '+num(x)+' 课　'+esc(x.title),c)
const labFor=l=>bioLabs.find(a=>a.lesson===l.id)
const setFor=owner=>tasks.filter(q=>q.owner===owner)
const right=q=>answers[q.key]?.correct===true
const missed=()=>tasks.filter(q=>answers[q.key]?.correct===false)
const intro=(heading,subtitle='')=>'<div class="intro"><h1>'+heading+'</h1><p>'+subtitle+'</p></div>'
const finish=(m,t)=>{root.innerHTML=m;document.title=t+' · 云先生课堂';window.scrollTo(0,0)}
function track(l){
  state.last=l.id;save()
  const d=read(hub)
  d.last=l.id;d.at=Date.now();if(typeof d[l.id]?.mark==='boolean')finished[l.id]=d[l.id].mark
  d[l.id]={...d[l.id],opened:true}
  save(hub,d)
}
function search(ph){
  return '<label class="search"><svg width="23" height="23" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></g></svg><input id="search" type="search" aria-label="'+ph+'" placeholder="'+ph+'"></label>'
}
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'')
function byBook(part){
  const active=words.includes(part)?part:'七上'
  const sections=textbook.filter(t=>t.id.startsWith(active))
  finish(intro('按教材查课','人教版六单元、22 章。64 个节或整章入口沿用课程底稿的暂配定位，尚未逐页核对。')+
    '<div class="filters">'+b('home','← 课程目录')+words.map(w=>b('books/'+words.indexOf(w),w,w===active?'on':'')).join('')+'</div>'+
    [...new Set(sections.map(t=>t.chapter))].map(ch=>'<section class="section"><h3>'+esc(ch)+'</h3>'+
      sections.filter(t=>t.chapter===ch).map(t=>{
        const ls=lessons.filter(l=>l.points.some(p=>p.ref.split(' ').includes(t.id)))
        return '<div class="bookrow"><small>'+esc(t.id+'　'+t.name)+'</small><div>'+ls.map(x=>lessonLink(x)).join('')+'</div></div>'
      }).join('')+'</section>').join(''),'按教材查课')
}
function home(part=''){
  const active=words.includes(part)||part==='star'?part:''
  const next=L[state.last]||lessons[0]
  const d=read(hub)
  for(const l of lessons)if(typeof d[l.id]?.mark==='boolean')finished[l.id]=d[l.id].mark
  const completed=lessons.filter(l=>finished[l.id]).length
  const title='初中生物学'
  finish('<section class="hero"><div class="hero-text"><small>义务教育　/　七、八年级</small><h1>'+title+'</h1><p>从一次观察，到一条完整的证据链</p>'+b(next.id,(state.last?'继续学习':'从第 1 课开始')+'　→','primary')+'</div><div class="picture" aria-hidden="true">'+botany()+'</div></section>'+
   '<div class="stats"><b>学习进度</b><progress max="53" value="'+completed+'"></progress><span>'+completed+' / 53 课</span>'+b('mistakes','待订正 '+missed().length+' 题')+b('lab','互动实验 '+bioLabs.length+' 个')+'</div>'+
   '<div class="split"><h2>课程目录</h2>'+search('查课名、知识点或编号')+'</div><div class="filters">'+['',...words,'star'].map(w=>b('home/'+w,w==='star'?'收藏':w||'全部课程',w===active?'on':'')).join('')+b('books/'+Math.max(0,words.indexOf(active)),'按教材查课 ↗')+'</div><div id="shelf"></div>',title)
  function list(){
    const s=norm(el('search').value)
    const visible=lessons.filter(l=>(!active||(active==='star'?marked[l.id]:l.book===active))&&norm([l.id,l.title,l.chapter,...l.points.map(p=>p.id+p.name+p.ref)].join(' ')).includes(s))
    el('shelf').innerHTML=groups.map(g=>{
      const items=visible.filter(l=>l.ch===g.ch)
      if(!items.length)return ''
      return '<section class="unit"><div class="unithead"><span class="serial">'+String(g.ch).padStart(2,'0')+'</span><h3>'+g.title+'</h3>'+b(g.route,(exams[g.route]?'已通过 · ':'')+'章测 →','exam')+'</div>'+items.map(l=>{
        const n=setFor(l.id).filter(q=>q.level&&right(q)).length
        return '<div class="row">'+b(l.id,'<span class="no">'+num(l)+'</span><span>'+esc(l.title)+(labFor(l)?tag('实验','mint'):'')+(marked[l.id]?tag('★','gold'):'')+'</span><small>'+l.book+'</small><span class="ratio">'+(finished[l.id]?'已读 · ':'')+n+'/5</span>')+'</div>'
      }).join('')+'</section>'
    }).join('')||'<p class="empty">'+(active==='star'?'进入课程，点「收藏」留住想回看的内容。':'没有匹配的课，换个关键词试试。')+'</p>'
  }
  el('search').oninput=list;list()
}
function graphLink(p){return b('map/'+p.id,esc(p.name),'chip')}
function pointInfo(p){
  const related=standards.filter(a=>a.points.includes(p.id))
  return '<div class="detail"><small>'+p.id+'　·　教材暂配 '+esc(p.ref||'待核')+'</small><h3>'+esc(p.name)+'</h3>'+lessonLink(L[p.owner],'plain')+'<details><summary>依据与活动（'+related.length+'）</summary>'+related.map(r=>'<p>'+esc(r.type+' '+r.id+'　'+r.name+' · 印刷页 '+r.page)+'</p>').join('')+'</details></div>'
}
function graph(id){
  const p=Object.hasOwn(P,id)?P[id]:points[0],up=p.requires.map(k=>P[k]),down=points.filter(x=>x.requires.includes(p.id))
  const column=(t,xs,n)=>'<section class="column"><small>'+t+'</small>'+(xs.map(graphLink).join('')||'<p>'+n+'</p>')+'</section>'
  finish(intro('知识图谱',points.length+' 个知识点 · 选择相邻节点，沿依赖关系追溯或向前探索。')+
   '<div class="graph">'+column('先学这些',up,'可以从这里开始')+'<i>→</i>'+pointInfo(p)+'<i>→</i>'+column('接着可以学',down,'本条路径到此结束')+'</div>'+
   '<div class="split"><h2>全部知识点</h2>'+search('输入关键词或 KB 编号')+'</div><div id="nodes"></div>','知识图谱')
  function list(){
    const s=norm(el('search').value)
    el('nodes').innerHTML=groups.map(g=>{
      const xs=points.filter(x=>L[x.owner].ch===g.ch&&norm(x.id+x.name+x.ref+x.owner+L[x.owner].title).includes(s))
      return xs.length?'<div class="section"><h3>'+g.ch+'　'+g.title+'</h3>'+xs.map(x=>b('map/'+x.id,x.id+'　'+esc(x.name),'chip'+(x.id===p.id?' chosen':''))).join('')+'</div>':''
    }).join('')||'<p>没有符合条件的知识点。</p>'
  }
  el('search').oninput=list;list()
}
function example([question,a,b,answer]){
  return '<section class="worked"><small>典型例题</small><h3>'+esc(question)+'</h3>'+
    '<details><summary>先看哪条信息</summary><p>'+esc(a)+'</p></details>'+
    '<details><summary>怎样推下去</summary><p>'+esc(b)+'</p></details>'+
    '<details><summary>核对结论</summary><p>'+esc(answer)+'</p></details></section>'
}
function lesson(l,tab){
  track(l)
  tab=tab||"";const tasks=setFor(l.id), lab=labFor(l)
  const nav='<div class="crumb">'+b('home/'+l.book,l.book)+'　/　第 '+l.ch+' 章　'+l.chapter+'</div>'+
   '<div class="split"><h1><small>第 '+num(l)+' 课</small>'+esc(l.title)+'</h1>'+btn('id="star"',marked[l.id]?'★ 已收藏':'☆ 收藏','outline')+'</div>'+
   '<div class="filters">'+[['','课文'],['diagnose','前置诊断'],['practice','五级练习'],...(lab?[['lab','互动实验']]:[]),['points','知识关联']].map(([s,t])=>b(l.id+(s?'/'+s:''),t,(tab===s||tab?.startsWith('L')&&s==='practice')?'on':'')).join('')+'</div>'
  const next=lessons[Number(l.id.slice(3))],prev=lessons[Number(l.id.slice(3))-2]
  let body=''
  if(tab==='diagnose'||tab==='practice'||/^L[1-5]$/.test(tab)){
    const idx=tab==='diagnose'?0:tab==='practice'?tasks.find(t=>t.level&&!right(t))?.level||1:+tab[1]
    const q=tasks[idx]
    body=(idx?'<div class="steps">'+tasks.slice(1).map(t=>b(l.id+'/L'+t.level,tabs[t.level]+(right(t)?' ✓':answers[t.key]?' ×':''),q===t?'cur':'')).join('')+'</div>':'')+'<section class="paper" id="task"></section>'
    finish(nav+body,l.title)
    show(q,idx===0?b(l.id,'读课文 →','primary'):idx===5?b('ch'+l.ch,'进入本章测验 →','primary'):b(l.id+'/L'+(idx+1),'下一题 →','primary'))
  }else if(tab==='lab'&&lab){
    finish(nav+'<section class="paper"><h2>'+lab.title+'</h2><p>'+lab.desc+'</p><div id="experiment"></div></section>',l.title)
    mount(lab)
  }else if(tab==='points'){
    finish(nav+'<div class="paper"><h2>知识点与依据</h2>'+l.points.map(p=>pointInfo(p)+b('map/'+p.id,'打开知识图谱 →','plain')).join('')+'<h3>后续课程</h3>'+lessons.filter(x=>x.requires.includes(l.id)).map(x=>lessonLink(x)).join('')+'</div>',l.title)
  }else{
    body='<article class="paper"><div class="before"><div><small>先试一道题</small><p>'+esc(tasks[0].prompt)+'</p></div>'+b(l.id+'/diagnose',right(tasks[0])?'重新诊断':'去诊断 →','outline')+'</div>'+
      (l.requires.length?'<details><summary>先修课 · '+l.requires.length+' 节</summary>'+l.requires.map(x=>lessonLink(L[x])).join('')+'</details>':'')+
      l.paragraphs.map((p,i)=>'<p class="prose"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(p)+'</p>').join('')+
      example(l.example)+(lab?'<div class="callout">'+b(l.id+'/lab','实验室　/　'+lab.title+' →')+'</div>':'')+
      '<h3>这节课的知识点</h3>'+l.points.map(graphLink).join('')+'<div class="actions">'+btn('id="finish"',finished[l.id]?'✓ 已读完':'标记读完','outline')+b(l.id+'/practice','五级练习 →','primary')+'</div></article>'+
      '<div class="pager">'+(prev?b(prev.id,'← 上一课'):'')+b('ch'+l.ch,'第 '+l.ch+' 章测验')+(next?b(next.id,'下一课 →'):b('home','回到目录'))+'</div>'
    finish(nav+body,l.title)
    el('finish').onclick=()=>{finished[l.id]=!finished[l.id];save();const d=read(hub);d[l.id]={...d[l.id],mark:finished[l.id]};save(hub,d);el('finish').textContent=finished[l.id]?'✓ 已读完':'标记读完'}
  }
  el('star').onclick=()=>{marked[l.id]=!marked[l.id];save();el('star').textContent=marked[l.id]?'★ 已收藏':'☆ 收藏'}
}
function order(q){
  let h=17
  for(const c of q.prompt)h=(Math.imul(31,h)+c.charCodeAt(0))>>>0
  return [[1,2,0],[2,0,1],[0,2,1],[1,0,2],[2,1,0],[0,1,2]][h%6]
}
function choices(q,value,done=false){
  return '<div class="choices">'+order(q).map((x,i)=>btn('data-pick="'+x+'" aria-pressed="'+(value===x)+'" '+(done?'disabled':''),'<b>'+'ABC'[i]+'</b><span>'+esc(q.options[x])+'</span>'+(done&&x===0?' ✓':done&&x===value?' ×':''),done&&x===0?'ok':value===x?(done?'bad':'pick'):'')).join('')+'</div>'
}
function record(q,pick){
  answers[q.key]={pick,correct:pick===0,miss:(answers[q.key]?.miss||0)+(pick===0?0:1)}
}
function feedback(q,v){
  return '<div class="feedback '+(v===0?'':'retry')+'"><h3>'+(v===0?'答对了':'再看这条证据')+'</h3><p>'+esc(q.why)+'</p>'+(v===0?'':lessonLink(L[q.back],'plain'))+'</div>'
}
function show(q,next){
  const a=el('task'),id=q.back
  function draw(v){
    const done=Number.isInteger(v)
    a.innerHTML='<small>'+esc(L[id].book)+'　/　第 '+num(L[id])+' 课　/　'+(q.kind==='exam'?'章测订正':tabs[q.level])+'</small><h2>'+esc(q.prompt)+'</h2>'+choices(q,v,done)+(done?feedback(q,v)+'<div class="actions">'+btn('id="again"','重新作答','outline')+next+'</div>':'<p>选择一项，查看解析。</p>')
    if(done)el('again').onclick=()=>draw()
    else a.querySelectorAll('[data-pick]').forEach(o=>o.onclick=()=>{
      const p=+o.dataset.pick
      record(q,p);save();draw(p)
      const step=document.querySelector('.steps .cur')
      if(step)step.textContent=tabs[q.level]+(p===0?' ✓':' ×')
    })
  }
  draw()
}
function exam(g,tab){
  const set=setFor(g.id),name=g.route
  let d=draft[name]||={}
  function draw(){
    const result=!!d.sent
    const count=set.filter(t=>Number.isInteger(d[t.key])).length
    const score=set.filter(t=>d[t.key]===0).length
    finish('<div class="crumb">'+b('home','课程目录')+'　/　'+g.book+'</div>'+intro('第 '+g.ch+' 章　'+esc(g.title),result?'本次答对 '+score+' / '+set.length+' 题。'+(score===set.length?'本章已通过。':'对照解析订正后可以再测。'):'独立章测 · 完成全部题目后交卷。全部答对即可通过。')+
     '<section class="paper tests">'+set.map((q,i)=>'<div class="test" id="Q'+i+'"><small>第 '+(i+1)+' 题</small><h3>'+esc(q.prompt)+'</h3>'+choices(q,d[q.key],result)+(result?feedback(q,d[q.key]):'')+'</div>').join('')+
     '<div class="actions">'+b('home','回到目录')+btn('id="grade"',result?'重新测验':'交卷 '+count+' / '+set.length,'primary')+'</div><p id="status" role="status"></p></section>',g.title)
    if(!result)root.querySelectorAll('[data-pick]').forEach(o=>o.onclick=()=>{
      const box=o.closest('.test'),q=set[+box.id.slice(1)]
      d[q.key]=+o.dataset.pick
      box.querySelectorAll('[data-pick]').forEach(other=>{other.classList.toggle('pick',other===o);other.setAttribute('aria-pressed',String(other===o))})
      save();el('grade').textContent='交卷 '+set.filter(t=>Number.isInteger(d[t.key])).length+' / '+set.length
      el('status').textContent=''
    })
    el('grade').onclick=()=>{
      if(result){d=draft[name]={};save();draw();return}
      const missing=set.findIndex(q=>!Number.isInteger(d[q.key]))
      if(missing!==-1){
        el('status').textContent='还有题目未作答。'
        const first=el('Q'+missing);first.querySelector('button').focus();return
      }
      set.forEach(q=>record(q,d[q.key]));d.sent=true
      if(set.every(q=>right(q)))exams[name]=true
      save();draw()
    }
  }
  draw();if(/^Q[0-5]$/.test(tab))el(tab).scrollIntoView()
}
function mistakes(k){
  const xs=missed(),q=Object.hasOwn(Q,k)?Q[k]:null
  finish(intro('错题本','共 '+xs.length+' 题待订正。答对后移出待订正列表，章测通过需要整卷全对。')+
    (q?'<section id="task" class="paper"></section>':xs.map(t=>b('mistakes/'+t.key,tag(t.kind==='exam'?'章测':tabs[t.level])+'　'+esc(t.prompt)+'<p>第 '+num(L[t.back])+' 课 · 累计错 '+answers[t.key].miss+' 次</p>','mistake')).join('')||'<div class="empty">没有待订正的题。'+b('home','回目录继续学习 →')+'</div>'),'错题本')
  if(q)show(q,b('mistakes','返回错题本','primary'))
}
function mount(lab){
  const box=el('experiment')
  lab.mount(box)
  const observer=new MutationObserver(()=>{if(box.querySelector('.blab-ok')){state.labs[lab.id]=true;save();observer.disconnect()}})
  observer.observe(box,{childList:true,attributes:true,subtree:true})
}
function laboratory(){
  finish(intro('互动实验室','改变一个条件，再看图形和读数怎样变化。每项实验都能重置，模型不替代实际操作。')+
   '<div class="labgrid">'+bioLabs.map((x,i)=>b(x.lesson+'/lab','<small>实验 0'+(i+1)+'　·　'+L[x.lesson].book+'　'+(state.labs[x.id]?'已完成':'')+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.desc)+'</p><strong>进入实验 →</strong>','labcard')).join('')+'</div>','互动实验室')
}
function sources(){
  finish(intro('依据与版本','四册按学习路线编排，10 个教学章与教材自然章分开。教材节次暂配，待逐页复核。')+
    '<div class="section"><p>按 53 课题目和教学顺序重编，七上 15 课、七下 15 课、八上 13 课、八下 10 课。以 2022 年课标为底，参考 2025 年日常修订转载件。实验目录记录表示内容关联，完成屏幕模型不代表实验操作达标。</p><a href="https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582359998122.pdf">教育部课标原件 ↗</a>　<a href="https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240914_1995532.html">人教社教材介绍 ↗</a>　<a href="https://www.ncet.edu.cn/u/cms/www/202311/241430136xjv.pdf">实验教学基本目录 ↗</a></div>'+
    '<div class="split"><h2>要求对照 · '+standards.length+' 项</h2>'+search('输入编号、内容或课次')+'</div><div id="refs"></div>','依据与版本')
  const list=()=>{const s=norm(el('search').value)
    el('refs').innerHTML=standards.filter(r=>norm(r.type+r.id+r.name+r.points.join('')+r.lessons.join('')).includes(s)).map(r=>'<details><summary>'+esc(r.type+'　'+r.id+'　'+r.name)+'</summary><p>印刷页 '+esc(r.page)+' · '+esc(r.scope)+'</p>'+r.points.map(k=>graphLink(P[k])).join('')+'</details>').join('')||'<p>没有匹配条目。</p>'}
  list();el('search').oninput=list
}
function route(){
  const [id,tab='']=location.hash.slice(1).split('/')
  const section=['lab','map','mistakes','sources'].includes(id)?id:tab==='lab'?'lab':'home'
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('current',a.hash==='#'+section))
  if(Object.hasOwn(L,id))lesson(L[id],tab)
  else if(G['@'+id])exam(G['@'+id],tab)
  else if(id==='books')byBook(words[Number(tab)])
  else if(id==='map')graph(tab)
  else if(id==='lab')laboratory()
  else if(id==='mistakes')mistakes(tab)
  else if(id==='sources')sources()
  else home(words.find(w=>encodeURIComponent(w)===tab)||tab)
}
async function boot(){
  const files=window.bioSource||await Promise.all(BioData.files.map(async f=>{
    const r=await fetch(f);if(!r.ok)throw Error(f)
    return f.endsWith('.json')?r.json():r.text()
  }))
  ;({lessons,standards,groups,tasks,textbook}=BioData.parse(files))
  points=lessons.flatMap(l=>l.points.map(p=>({...p,owner:l.id})))
  L=ids(lessons);P=ids(points);G=ids(groups);Q=Object.fromEntries(tasks.map(q=>[q.key,q]))
  window.addEventListener('hashchange',route)
  document.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.hash&&a.hash===location.hash&&a.origin===location.origin){e.preventDefault();route()}})
  route()
}
boot().catch(err=>{console.error(err);root.textContent='教材加载失败。请用本地 HTTP 服务打开目录，或使用打包后的单文件离线版。'})

// A decorative compound leaf drawn from paired leaflet curves.
function botany(){
  const fern=(x,y,z,rotation,tint)=>{
    let leaves=''
    for(let i=0;i<16;i++){
      const v=1-i/16,L=10+96*(.4+.6*Math.sin(.7+v*2.2))*v**.58
      for(const side of [-1,1]){
        const angle=-16-i*1.9+side*3
        leaves+='<g transform="translate(0 '+(-42-i*14)+') scale('+side+' 1) rotate('+angle+') scale('+(L/100)+' '+(0.8*v+.36)+')"><path d="M0 0Q30 -18 98 -2 Q50 14 0 0Z" fill="'+tint+'" opacity="'+(.76+.013*i)+'"/><path d="M0 0Q48 -4 90 -2" fill="none" stroke="#ecfac3" stroke-opacity=".65"/></g>'
      }
    }
    return '<g transform="translate('+x+' '+y+') rotate('+rotation+') scale('+z+')"><path d="M0 10V-273" stroke="'+tint+'" stroke-width="2"/>'+leaves+'</g>'
  }
  return '<svg viewBox="0 0 430 260" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><circle cx="239" cy="140" r="113" fill="#efb267"/><circle cx="239" cy="140" r="123" fill="none" stroke="#bddbb0" stroke-dasharray="2 5"/>'+fern(184,288,.86,-34,'#85b77b')+fern(152,311,1.14,22,'#1b5644')+fern(211,293,.84,58,'#b6de89')+fern(158,289,.66,-6,'#d4eea7')+'</svg>'
}
