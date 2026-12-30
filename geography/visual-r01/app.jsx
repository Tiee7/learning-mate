import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import Panel from './Panels'
import model from './model.cjs'
const {defaults,lessons,waters,channels,reading,data}=model
const stages=['观察插画','动手实验','独立作答']
const explain=[
  '选择河流，横移中心经线。红色为所选河段，蓝色为其余河段，虚线是引线。显示范围不代表完整水系。',
  '甲地维持 12 万人、300 平方千米。先只改乙地面积，再增加乙地人口，看看哪种变化会让人口变密。',
  '港区厂每周多出 2000 元场地费。调整进口原料比例，找出两厂总成本相等的分界点。',
  '切换三个海峡，观察两岸陆地与方向。图中标记用于定位，实线为地名引线，不能用来导航。',
  '选中月份比较两地，或直接对照 7 月和 11 月。两站的季节差异能推广到印度每一个地区吗？'
]
const correction=[
 ['叶尼塞河向北，追踪它与北冰洋的联系。','长江向东汇入东海。','', '阿拉伯海属于印度洋。'],
 ['', '乙地人口多一倍，面积却是四倍。','比较时用相同面积单位再除。','题干已给出人口数与范围。'],
 ['别漏掉港区的场地差额。','内陆厂的进口料也要运输。','','还要考虑本地原料从哪里来。'],
 ['看两个海峡是否在同一航路上先后出现。','找找苏门答腊岛另一端的通道。','不同船舶的吃水、船型不同。',''],
 ['两座城市代表不了全国。','','丰收还受灌溉、排水和雨量分配影响。','把金奈 11 月的数据与 7 月比较。']
]
function Segments({items,value,onChange,kind}){
 return <div className={'segments '+(kind||'')}>{items.map((name,i)=>
   <button key={name} type="button" aria-pressed={value===i} onClick={()=>onChange(i)}>{name}</button>)}</div>
}
function Slider({title,min,max,step,value,suffix,update}){
 return <label className="slider"><span>{title}<output>{value}{suffix}</output></span>
   <input type="range" min={min} max={max} step={step} aria-label={title} value={value} aria-valuetext={value+suffix}
    onChange={e=>update(+e.target.value)}/></label>
}
function Inputs({i,s,update}){
  if(i===0)return <><Segments items={waters.map(r=>r[0])} value={s.river} onChange={river=>update({river})} kind="pair"/>
    <Slider title="中心经线" min={60} max={130} value={s.lon} suffix="°E" step={1} update={lon=>update({lon})}/></>
  if(i===1)return <><span className="label">乙地面积 · 平方千米</span><Segments items={['300','600','1200']}
    value={[300,600,1200].indexOf(s.area)} onChange={a=>update({area:[300,600,1200][a]})}/>
    <Slider title="乙地人口" min={6} max={48} value={s.people} suffix=" 万人" step={6} update={people=>update({people})}/></>
  if(i===2)return <><Slider title="进口原料占比" min={0} max={100} step={1} value={s.share} suffix="%" update={share=>update({share})}/>
    <Segments items={['30%','60%','90%']} value={[30,60,90].indexOf(s.share)} onChange={a=>update({share:[30,60,90][a]})}/></>
  if(i===3)return <Segments items={channels.map(a=>a[0])} value={s.channel} onChange={channel=>update({channel})} kind="vertical"/>
  return <><Slider title="对照月份" min={1} max={12} value={s.month} step={1} suffix=" 月" update={month=>update({month})}/>
    <Segments items={['7 月','11 月','12 月']} value={[7,11,12].indexOf(s.month)} onChange={a=>update({month:[7,11,12][a]})}/></>
}
function Question({lesson,i,done,pass,go}){
 const [pick,setPick]=useState(null)
 const right=pick===lesson.key
 return <section className="quiz" aria-label="迁移练习">
   <p className="label">独立作答 · 本页原创练习</p><h2>{lesson.prompt}</h2>
   <div className="choices">{lesson.options.map((x,n)=><button key={n} type="button"
     className={pick===n?(right?'yes':'no'):''} onClick={()=>{setPick(n);if(n===lesson.key)pass()}}>
     <b>{'ABCD'[n]}</b>{x}</button>)}</div>
   <div className="feedback" role="status">
     {pick===null?'选一项，看看证据能否支持你的判断。':right?'答对了。'+lesson.why:'再试一次。'+correction[i][pick]}
   </div>
   {right&&<button type="button" className="forward" onClick={go}>{i<4?'继续 · '+lesson.next:done?'五课已通过，返回第一课':'返回未通过的练习'} →</button>}
 </section>
}
function Source({i}){
 return <details><summary>资料与读数</summary>
  <p>{lessons[i].tag}。旧稿自标人教版，G 号为湘教版教学关联。本站练习单独设计。</p>
  <p><a href={lessons[i].link} target="_blank" rel="noreferrer">{lessons[i].cite} ↗</a></p>
  {(i===0||i===3)&&<><p>Natural Earth 公开自然地理数据，省略小型地物，无行政界线。内测用图不能用于导航或正式出版。</p>
  <a href="https://www.naturalearthdata.com/downloads/" target="_blank" rel="noreferrer">底图与自然地物 ↗</a>
  {i===3&&<> · <a href="https://www.marineregions.org/gazetteer.php?p=details&id=4337" target="_blank" rel="noreferrer">巽他海峡定位 ↗</a></>}</>}
  {i===1&&<p>本页两地是模拟地区，人口和面积只用于计算，不对应真实行政区。结论不能直接套用到某一座城市。</p>}
  {i===2&&<p>假设每周原料 100 吨，每吨每千米运费 1 元。令进口百分数为 x（0 至 100），港区成本为 13000 − 100x，内陆成本为 1000 + 100x。场地差额按内陆厂为零。未计销售、用工等因素。</p>}
  {i===4&&<><p>月降水量常年平均值，毫米。两站使用同一纵轴。合计按月均值相加，个别月份小于屏幕所能分辨的高度，以表中数值为准。</p>
   <table><thead><tr><th>月</th>{[43057,43279].map((n,k)=><th key={n}><a href={'https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n='+n} target="_blank" rel="noreferrer">{k?'金奈':'孟买'} {n}</a></th>)}</tr></thead>
   <tbody>{data.rain[0].map((n,k)=><tr key={k}><td>{k+1}</td><td>{n.toFixed(1)}</td><td>{data.rain[1][k].toFixed(1)}</td></tr>)}</tbody></table></>}
 </details>
}
const key='geography-visual-r01-v1'
function load(){
 try{const saved=JSON.parse(localStorage.getItem(key));return lessons.map((l,i)=>saved?.[i]===true)}
 catch{return lessons.map(()=>false)}
}
function start(){return Math.max(0,lessons.findIndex((_,n)=>location.hash==='#0'+(n+1)))}
function Zoomable({i,s}){
 const [zoom,setZoom]=useState(false)
 return <div className="media">
   <div tabIndex={zoom?0:undefined} role="region" aria-label="教学图表" className={zoom?'viewport zoomed':'viewport'}>
    <Panel i={i} s={s}/>
   </div>
   <button type="button" className="zoom" aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>
     {zoom?'还原 · 左右滑动读图':'放大读图'}
   </button>
 </div>
}
function App(){
 const [i,setI]=useState(start),[tab,setTab]=useState(1),[params,setParams]=useState(defaults)
 const [checks,setChecks]=useState(load),[stored,setStored]=useState(true)
 const l=lessons[i],s=params[i],all=checks.every(Boolean)
 const update=patch=>setParams(a=>a.map((old,index)=>index===i?{...old,...patch}:old))
 const pass=()=>{const c=checks.map((v,n)=>n===i||v);setChecks(c)
   try{localStorage.setItem(key,JSON.stringify(c))}catch{setStored(false)}}
 useEffect(()=>{const change=()=>{setI(start());setTab(1);window.scrollTo(0,0)}
   window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)},[])
 const route=n=>{location.hash='#0'+(n+1);setI(n);setTab(1);window.scrollTo(0,0)}
 const go=()=>route(i<4?i+1:all?0:checks.findIndex(x=>!x))
 const [title,result,info]=reading(i,s)
 return <div className="wrap">
   <header><strong>地理研习室　<span>亚洲五课</span></strong>
      <span className="progress" role="status">{checks.filter(Boolean).length} / 5 已通过{!stored?' · 仅本页':''}</span></header>
   <nav aria-label="选择课程">{lessons.map((a,n)=><button key={a.title} onClick={()=>route(n)} aria-current={n===i?'page':undefined}>
     <i>0{n+1}{checks[n]?' ✓':''}</i>{a.short}</button>)}</nav>
   <main>
    <div className="head"><div><div className="label">{l.title}</div><h1>{l.title2}</h1></div>
      <Segments items={stages} value={tab} onChange={setTab} kind="modes"/></div>
    {tab===2?<Question key={'quiz'+i} lesson={l} i={i} done={all} pass={pass} go={go}/>:
    <div className="grid">{tab===0?<div className="photo"><img alt={l.title+'情境插画'} src={globalThis.geographyStills?.[l.art]??'art/'+l.art+'.png'}/><div>AI 情境插画 · 不作真实地理位置或统计依据</div></div>:<Zoomable key={i} i={i} s={s}/>}
    <section className="side">
      {tab===0?<><p className="label">看图提问</p><h2>{l.look}</h2>
        <button className="forward" onClick={()=>setTab(1)}>用实验找证据 →</button></>:<>
       <div className="controls">
        <div className="row"><span className="label">改变条件</span><button className="reset" onClick={()=>update(defaults[i])}>复位</button></div>
        <Inputs i={i} s={s} update={update}/>
       </div>
       <div className="outcome" aria-live="polite">
        <span className="label">{title}</span><h2>{result}</h2><p>{info}</p>
       </div>
       <p className="tip">{explain[i]}</p>
       <button type="button" className="forward" onClick={()=>setTab(2)}>独立作答 →</button>
      </>}
    </section></div>}
    <Source key={'src'+i} i={i}/>
   </main>
   <footer>七年级下册　·　R01 无声教学预览　·　进度只保存在当前浏览器</footer>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>)
