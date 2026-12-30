import { audit, packet, stages } from './gate.mjs'
const $ = id => document.getElementById(id)
function el(tag,text='',className='') {
  const x=document.createElement(tag)
  x.className=className
  x.textContent=text
  return x
}
function link(href,label) {
  const a=el('a',label)
  a.href=href
  a.rel='noopener noreferrer'
  a.target='_blank'
  return a
}
function action(text,fn) {
  const b=el('button',text)
  b.onclick=fn
  return b
}
async function load(file) {
  const res=await fetch(file)
  if (!res.ok) throw Error('未能载入 '+file)
  return res.json()
}
const notes={
  geography:'原站七上地图和湘教版分集分别列出。旧片按教学顺序排列，EPG009 在 EPG006 前。',
  biology:'数字教材 53 课，含尾批 3 课。50 份旧审稿独立列出，编号不可互套。印本待核，禁止重配。',
  history:'七上旧片与七下备课任务分列。旧片第 13 集的教材出处待复核。',
  chinese:'EPC 为语文分支课号，和道法分开归档。',civics:'EPC 为道法分支课号，和语文分开归档。'
}
const kinds={
  brief:['备课任务','待核稿','课'],interactive:['原站学习地图','可交互','课'],
  video:['既有成片','待复听核对','部'],draft:['既有审阅稿','待审阅','集']
}
let data, entries, selected='', kind='', report
function select(value) {
  selected=value
  $('subject').value=value
  render()
}
function init(s) {
  data=s
  const briefs=Object.values(s.packets).flatMap(p=>[p,...(p.later||[]),...(p.tail?[p.tail]:[])].flatMap((b,index)=>
    b.items.map(i=>({
      ...i,subject:p.subject,kind:'brief',batch:b.path.split('/').at(-1).split('.')[0],
      phase:index?'later':'first',path:b.path,sha:p.sha,flags:[...b.flags,...i.flags]
    }))))
  entries=[...briefs.filter(b=>b.phase==='first'),...briefs.filter(b=>b.phase==='later'),...s.legacy]
  for (const [id,name] of [['','全部学科'],...Object.entries(s.subjects)]) {
    const b=action(name,()=>select(id))
    b.dataset.id=id
    $('subjects').append(b)
    $('subject').add(new Option(name,id))
  }
  for (const [id,[name,,unit]] of Object.entries(kinds)) {
    const b=action('',()=>{kind=kind===id?'':id;$('phase').value='';render()})
    b.dataset.id=id
    const count=el('strong',entries.filter(r=>r.kind===id).length)
    count.append(el('small',unit))
    b.append(el('span',name),count,el('i','',id))
    $('metrics').append(b)
  }
  $('subject').onchange=e=>select(e.target.value)
  $('search').oninput=$('term').onchange=render
  $('phase').onchange=()=>{kind=$('phase').value?'brief':'';render()}
  $('reset').onclick=()=>{kind='';$('phase').value='';$('term').value='';$('search').value='';select('')}
  render()
}
function render() {
  const q=$('search').value.toLowerCase().trim(),term=$('term').value
  $('subjects').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===selected))
  $('metrics').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===kind))
  $('heading').textContent=(data.subjects[selected]||'全部学科')+(kind?' · '+kinds[kind][0]:'')
  $('note').textContent=notes[selected]||'打开条目查看证据。备课包按固定提交链接，完整册次和内容审核仍待补齐。'
  const exact=q && entries.some(r=>r.id.toLowerCase()===q)
  const rows=entries.filter(r=>(!selected||r.subject===selected)&&(!kind||r.kind===kind)&&
    (!$('phase').value||r.phase===$('phase').value||($('phase').value==='flagged'&&r.flags?.length))&&(!term||r.term.includes(term))&&(exact?r.id.toLowerCase()===q:[r.title,r.id,r.batch||'',r.chapter,data.subjects[r.subject],r.term].join(' ').toLowerCase().includes(q)))
  $('count').textContent=rows.length+' 项记录'
  const results=$('results')
  results.replaceChildren()
  if (!rows.length) results.append(el('p','此范围暂无已索引记录。可切换册次或重置筛选。','empty'))
  // Keep the initial DOM small on mobile. Counts and search always cover the full snapshot.
  let offset=0
  const more=action('查看更多',appendPage)
  function appendPage() {
    const fragment=document.createDocumentFragment()
    const list=rows.slice(offset,offset+50)
    for (const row of list) {
      const d=el('details'), head=el('summary'), title=el('div')
      title.append(el('small',data.subjects[row.subject]+'　'+row.term+'　/　'+(row.batch?row.batch+' · ':'')+row.id),el('strong',row.title))
      const state=row.flags?.includes('候选待核，禁配音')?'禁配音':
        row.flags?.find(f=>['旧版过渡','目录待核','新版待核','跨册禁整包送制','旧稿音禁重配'].includes(f)) ||
        (row.flags?.length?'结构待查':row.phase==='later'?'后续备料':kinds[row.kind][1])
      const tag=el('span',state,'tag '+row.kind)
      head.append(title,tag)
      const body=el('div','','details')
      body.append(el('p',row.chapter+(row.points?'　·　'+row.points+' 个知识点':'')))
      if (row.requires) body.append(el('p','先修　'+(row.requires.join('、')||'无')))
      if (row.media) body.append(el('p','已有文件　'+row.media))
      if (row.phase==='later') body.append(el('p','仅供备料。上一批五课独立复听合格前不得送制。'))
      if (row.flags?.length) body.append(el('p','需核对　'+row.flags.join('、')))
      if (row.kind==='brief') {
        const base='https://github.com/Tiee7/learning-mate/blob/'+row.sha+'/'+row.path
        body.append(link(base+'#L'+row.line,'查看该课资料 ↗'),link(base,'查看本批五课 ↗'))
      } else if (row.kind==='interactive') body.append(link(row.path,'打开原站学习地图 ↗'))
      else body.append(link('https://github.com/Tiee7/mrcloud/blob/'+data.archive+'/'+row.path,'查看仓库原件 ↗'))
      d.append(head,body)
      fragment.append(d)
    }
    more.remove()
    results.append(fragment)
    offset+=list.length
    if (offset<rows.length) {
      more.textContent='继续显示 · 还剩 '+(rows.length-offset)+' 项'
      results.append(more)
    }
  }
  appendPage()
}
function download(name,text) {
  const a=el('a')
  a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function clearReview() {
  $('review').replaceChildren()
  $('report').disabled=true
  report=null
}
function review(course) {
  clearReview()
  const batches=audit(course)
  $('feedback').textContent=(course.mode==='example'?'教学示例，仅供试用':data.subjects[course.subject])+
    '　/　'+course.version+'　/　'+course.lessons.length+' 课'
  const sourceLabels=new Map(course.sources.map(s=>[s.id,s.edition]))
  for (const b of batches) {
    const section=el('section','','batch')
    section.append(el('h2','第 '+b.number+' 批'))
    const status=el('div','','actions')
    for (const [stage,label] of Object.entries(stages))
      status.append(el('span',label+(b.ready[stage]?' ✓':' 待核'),'tag '+(b.ready[stage]?'interactive':'video')))
    section.append(status)
    if (b.errors.length) section.append(el('p',b.errors.join(' · '),'warning'))
    b.rows.forEach((r,i)=>{
      const l=course.lessons[(b.number-1)*5+i]
      const d=el('details'), body=el('div','','details')
      const head=el('summary'), title=el('strong',r.id+'　'+(typeof l.title==='string'?l.title:'缺标题'))
      head.append(title)
      const context=[l.grade+'年级'+l.term,l.chapter,sourceLabels.get(l.book?.id),l.book?.locator].filter(Boolean)
      body.append(el('p',context.join(' · ')))
      if (Array.isArray(l.points)) body.append(el('p','知识点　'+l.points.map(p=>p?.name).join('、')))
      if (Array.isArray(l.prerequisites)) body.append(el('p','先修　'+(l.prerequisites.join('、')||'无')))
      if (l.opening) body.append(el('p','开场　'+l.opening))
      if (l.preview) body.append(el('p','下一课　'+l.preview.id+'　'+l.preview.question))
      for (const [k,name] of Object.entries(stages)) {
        body.append(el('strong',name),el('p',r[k].length?r[k].join(' · '):'本课字段齐全，另核批次条件'))
      }
      d.append(head,body)
      section.append(d)
    })
    if (b.ready.brief)
      section.append(action('导出五课备课包 ↓',()=>download(course.subject+'-'+course.version+'-'+b.number+'.txt',packet(course,b.number))))
    $('review').append(section)
  }
  report=JSON.stringify({subject:course.subject,version:course.version,batches},null,2)
  $('report').disabled=false
}
async function importCourse(read) {
  try { review(await read()) }
  catch(e) { clearReview();$('feedback').textContent='无法导入，'+e.message }
}
$('import').onchange=async e=>{
  const file=e.target.files[0]
  if (!file) return
  e.target.value=''
  await importCourse(async()=>JSON.parse(await file.text()))
}
$('demo').onclick=()=>importCourse(()=>load('examples/demo.json'))
$('report').onclick=()=>download('review.json',report)
function route() {
  const id=['batches','quality','lab'].includes(location.hash.slice(1)) && $(location.hash.slice(1))?location.hash.slice(1):'catalog'
  for (const s of document.querySelectorAll('main>section')) s.hidden=s.id!==id
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash==='#'+id) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  document.title=document.querySelector('section:not([hidden]) h1').textContent+' · 学伴教研室'
  window.scrollTo(0,0)
}
addEventListener('hashchange',route)
route()
try {
  init(await load('inventory.json'))
  const issues=await load('issues.json')
  for (const issue of issues) {
    const article=el('article')
    const title=el('h2',issue.title)
    article.append(el('small',issue.scope),title,el('p',issue.evidence),el('strong','复核动作'),el('p',issue.action))
    if (issue.file) article.append(link('https://github.com/Tiee7/mrcloud/blob/'+data.archive+'/'+issue.file,'查看证据 ↗'))
    $('problems').append(article)
  }
} catch (err) {
  $('error').hidden=false
  $('error').textContent='资料载入失败，请从仓库根目录启动静态服务器。'+err.message
}
