const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+icons[k]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=e.tagName==='I'?icon(e.dataset.icon):e.outerHTML.replace('></button>','>'+icon(e.dataset.icon)+'</button>'))
const units=['地图基础','地球与运动','海陆与地形','人口与文化','天气与气候','世界发展']
const colors=['#088479','#3974d7','#cf7a22','#9360cc','#268aad','#d65776']
const points=[],days=syllabus.split('\n').map((line,i)=>{
 const [name,...parts]=line.split('|'),unit=[2,10,16,20,27,28].findIndex(n=>i<n)
 const items=parts.map((part,j)=>{
 const [title,text]=part.split(' '),p={id:'geo-'+(i+1)+'-'+(j+1),title,text,unit,day:i+1,page:Math.floor(i/2)+1,index:points.length}
 points.push(p);return p})
 return {name,items,unit,i}
})
let current=points.find(p=>p.id===location.hash.slice(1))||points[0],done=new Set(JSON.parse(localStorage.geoDone||'[]'))
let x,y,z,py
const W=()=>canvas.clientWidth,H=()=>canvas.clientHeight
function move(){
 world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'
 ratio.textContent=Math.round(z*100)+'%'
 canvas.style.backgroundPosition=x+'px '+y+'px'
}
function fit(){
 z=Math.max(.25,Math.min(1.22,(W()-44)/960,(H()-135)/480))
 x=(W()-960*z)/2;y=H()/2;move()
}
function locate(){z=1;x=W()/2-860;y=H()/2-py;move()}
function zoom(f,a=W()/2,b=H()/2){
 const n=Math.min(3,Math.max(.2,z*f))
 x=a-(a-x)*n/z;y=b-(b-y)*n/z;z=n;move()
}
function go(i,focus=false){
 current=points[i];history.replaceState(null,'','#'+current.id);draw()
 if(focus||x+960*z>W()||x+760*z<0||y+py*z<0||y+py*z>H()-60)locate()
}
function draw(){
 const {day,unit,index,id,title,text,page:p}=current,c=colors[unit],d=days[day-1],list=days.filter(a=>a.unit===unit)
 let nodes='',paths=''
 function node(a,b,w,label,action,active=false,color=c,cls=''){
 nodes+='<button class="node '+cls+(active?' active':'')+'" style="left:'+a+'px;top:'+(b-(cls==='root'?38:cls==='unit'?30:25))+'px;width:'+w+'px;--c:'+color+';--bg:'+color+'12" onclick="'+action+'">'+label+'</button>'
 }
 function link(a,b,h,k,on){
 let m=(a+h)/2
 paths+='<path d="M'+a+' '+b+' C'+m+' '+b+' '+m+' '+k+' '+h+' '+k+'" stroke="'+(on?c:'#bdcdd8')+'" stroke-width="'+(on?2.4:1.6)+'" fill="none"/>'
 }
 node(0,0,158,icon('earth')+'七上地理','fit()',false,c,'root')
 units.forEach((name,i)=>{
 const t=(i-2.5)*80,group=days.filter(a=>a.unit===i)
 link(158,0,222,t,i===unit)
 node(222,t,195,'<span>'+icon(['map','orbit','mountain','users','cloud-sun','globe'][i])+'</span>'+name+'<small>'+group.length+'</small>','go('+group[0].items[0].index+')',i===unit,colors[i],'unit')
 })
 const center=(unit-2.5)*80,mid=Math.max(-200+(list.length-1)*31,Math.min(200-(list.length-1)*31,center))
 let selected
 list.forEach((a,i)=>{
 let t=mid+(i-(list.length-1)/2)*62,on=a===d
 if(on)selected=t
 link(417,center,477,t,on)
 node(477,t,224,'<small style="margin:0">'+String(a.i+1).padStart(2,'0')+'</small>'+a.name,'go('+a.items[0].index+')',on)
 })
 const offset=Math.min(200-(d.items.length-1)*33,Math.max(-200+(d.items.length-1)*33,selected))
 d.items.forEach((a,i)=>{
 const t=offset+(i-(d.items.length-1)/2)*66
 if(a===current)py=t
 link(701,selected,760,t,a===current)
 node(760,t,200,(done.has(a.id)?icon('circle-check'):'<i class="dot"></i>')+a.title,'go('+a.index+')',a===current)
 })
 world.innerHTML='<svg id="lines">'+paths+'</svg>'+nodes
 total.textContent='28 课 · '+points.length+' 个知识点'
 progress.max=points.length;progress.value=done.size;count.textContent='已掌握 '+done.size+' / '+points.length
 const src='pages/'+p+'.jpg'
 detail.innerHTML=`<div class="row muted">${icon('book-open')} 知识点学习 <small style="margin-left:auto">${index+1} / ${points.length}</small></div>
 <div><div class="row"><span class="tag">第 ${day} 课</span><small>${units[unit]} · ${d.name}</small></div><h1>${title}</h1><p>${text}</p>
 <div class="row"><b>原题图解</b><small style="margin-left:auto">PDF 第 ${p} 页</small></div>
 <button class="source" title="查看完整原页" onclick="page.src='${src}';sheet.showModal();sheet.scrollTop=0"><img src="${src}" style="object-position:${day%2?'top':'bottom'}" alt="原题图解">${icon('expand')}</button></div>
 <footer><button class="primary" onclick="toggleDone()">${icon(done.has(id)?'circle-check':'check')}${done.has(id)?'已掌握 · 点击撤销':'标记为已掌握'}</button>
 <div class="row nav"><button onclick="go(${index-1})" ${index?'':'disabled'}>${icon('arrow-left')}上一个</button><button onclick="go(${index+1})" ${index===points.length-1?'disabled':''}>下一个${icon('arrow-right')}</button></div></footer>`
 detail.scrollTop=0
}
function toggleDone(){
 const id=current.id
 if(done.has(id))done.delete(id);else done.add(id)
 localStorage.geoDone=JSON.stringify([...done]);draw()
}
function closeSearch(){results.innerHTML='';query.value=''}
query.oninput=()=>{
 const q=query.value.trim().toLowerCase()
 results.innerHTML=q?points.filter(a=>(a.title+a.text+days[a.day-1].name+units[a.unit]).toLowerCase().includes(q)).map(a=>'<button onclick="go('+a.index+',true);closeSearch()"><small>第'+a.day+'课</small>'+a.title+'</button>').join('')||'<div style="padding:15px">没有匹配的知识点</div>':''
}
query.onkeydown=e=>{if(e.key==='Escape')closeSearch();if(e.key==='Enter')results.querySelector('button')?.click()}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('label'))closeSearch()})
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY-canvas.getBoundingClientRect().top)}
let touches=new Map(),drag=false
const dist=()=>{let [a,b]=touches.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
canvas.onpointerdown=e=>{
 if(e.target.closest('.bar'))return
 if(!touches.size)drag=false
 touches.set(e.pointerId,e);e.target.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 const old=touches.get(e.pointerId);if(!old)return
 const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY
 if(!drag&&Math.hypot(dx,dy)<4)return
 drag=true
 const before=touches.size===2?dist():0
 touches.set(e.pointerId,e)
 if(before)zoom(dist()/before,e.clientX,e.clientY-canvas.getBoundingClientRect().top)
 else{x+=dx;y+=dy;move()}
}
canvas.onpointerup=canvas.onpointercancel=e=>touches.delete(e.pointerId)
canvas.addEventListener('click',e=>{if(drag&&!e.target.closest('.bar'))e.stopPropagation()},true)
window.onresize=fit;draw();fit()
entries.innerHTML='<h2>全部知识点</h2>'+units.map((name,i)=>'<details '+(current.unit===i?'open':'')+'><summary>'+name+'</summary>'+days.filter(d=>d.unit===i).map(d=>'<h3>第 '+(d.i+1)+' 课 · '+d.name+'</h3>'+d.items.map(p=>'<button onclick="catalog.close();go('+p.index+',true)">'+p.title+'</button>').join('')).join('')+'</details>').join('')
