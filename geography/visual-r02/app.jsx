import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {cases,questions,colors,one,letter,route,revenue,annual,range} from './model.cjs'
import {Chart,MapPanel,Tag,Position,Value} from './Panels.jsx'

function Buttons({options,choice,set,title}){
 return <div className="buttons" role="group" aria-label={title}>
 {options.map((s,j)=><button key={s} type="button" aria-pressed={j===choice} onClick={()=>set(j)}>{s}</button>)}
 </div>
}
function Practice({i}){
 const [k,next]=useState(0),[picked,pick]=useState(null)
 const [q,opts,correct,why]=questions[i][k]
 const pass=correct===picked,done=pass&&k===1
 return <div className="practice">
  <small>独立练习　{1+k} / 2</small>
  <h3>{q}</h3>
  <div className="options">
   {opts.map((o,j)=><button key={o} disabled={pass} aria-pressed={picked===j} onClick={()=>pick(j)}>{j+1}.　{o}</button>)}
  </div>
  <p role="status">{picked===null?'请选择一项。':(pass?'答对了。':'再想一想。')+why}</p>
  {pass&&<button onClick={()=>{pick(null);next(1-k)}}>{done?'两题通过 · 重新挑战':'下一题'}</button>}
 </div>
}
function Explorer({i}){
 const [mode,setMode]=useState(0), [share,setShare]=useState(80), [fall,setFall]=useState(25)
 const c=cases[i], [a,b]=c.sites
 return <section className="explore">
  <small>换个条件试一试</small>
  <h3>{['气候线索与工程判断','运河和好望角，怎么选？','夏冬两季的降水','出口价格变化 · 模拟数据','隔离与独立演化'][i]}</h3>
  <p>{c.aside}</p>
  {i===0&&<>
    <Buttons title="比较的月份" options={['1 月','7 月']} choice={mode} set={setMode}/>
    <p className="result" role="status">{mode?'7':'1'} 月，B 比 A 暖 {one(b.t[mode*6]-a.t[mode*6])} ℃。{mode?'这两站的夏季温差小些。':'这两站的冬季温差更大。'}</p>
  </>}
  {i===1&&<>
   <Buttons title="运输限制" options={route.map(s=>s.label)} choice={mode} set={setMode}/>
   <p className="result" role="status"><b>{route[mode].answer}</b>　{route[mode].why}</p>
   <small>条件判断训练，不作实际航行指引。</small>
  </>}
  {i===2&&<>
    <Buttons title="比较季节" options={['6 至 8 月','12 月至次年 2 月']} choice={mode} set={setMode}/>
    <div role="status" className="result">
    {c.sites.map((s,j)=>{
      const value=(mode?[11,0,1]:[5,6,7]).reduce((acc,m)=>acc+s.p[m],0)
      return <div key={s.code}>{letter(j)}　{one(value)} mm<div className="track"><div style={{background:colors[j],width:value/4+'%'}}/></div></div>
    })}
    <small>统一量程 0 至 400 mm，各月降水量常年值相加。</small>
    </div>
  </>}
  {i===3&&<>
   <label>主商品原收入占比　{share}%<input aria-label="主商品原收入占比" type="range" step={10} min={0} max={100} value={share} onChange={e=>setShare(+e.target.value)}/></label>
   <label>主商品单价跌幅　{fall}%<input aria-label="主商品单价跌幅" type="range" step={5} min={0} max={100} value={fall} onChange={e=>setFall(+e.target.value)}/></label>
   <div className="result" role="status">出口收入　100 − {share} × {fall}% ＝ <strong>{revenue(share,fall)}</strong>
    <div className="track"><div style={{background:colors[0],width:revenue(share,fall)+'%'}}/></div>
    <small>无进口数据，无法判断贸易差额。未使用任何国家的贸易实绩。</small>
   </div>
  </>}
  {i===4&&<figure>
   <img width="1536" height="1024" src="platypus.png" alt="澳大利亚溪流中的鸭嘴兽，AI 生境插画"/>
   <figcaption>鸭嘴兽 · AI 情境插画，不用于鉴别解剖特征或推断分布范围。</figcaption>
  </figure>}
 </section>
}
function Lab({i}){
 const c=cases[i],{sites}=c
 const [blind,setBlind]=useState(false)
 const [month,chooseMonth]=useState(c.month),[metric,chooseMetric]=useState(c.metric),[active,focus]=useState(0)
 return <main>
  <header>
   <small>七下 {c.id.slice(-2)}　 /　{c.g}　·　{c.name}</small>
   <h1>{c.title}</h1><p>{c.sub}</p>
   <button className="mode" aria-pressed={blind} onClick={()=>setBlind(!blind)}>{blind?'恢复讲解与实验':'先答题，隐藏讲解'}</button>
  </header>
  <div className="grid">
   <section>
    <h2>01　定位气象站</h2>
    <MapPanel i={i} active={active}/>
    <div className="mapNote"><span>浅黄为陆地，浅蓝为海洋</span><span>经纬网间隔 {c.step}°</span></div>
    <div className="sites">
     {sites.map((s,j)=><button aria-pressed={active===j} key={s.code} onClick={()=>focus(j)}>
      <Tag j={j}/><span>{s.name}<small><Position s={s}/></small></span></button>)}
    </div>
    <small>小圆点是站点，字母旁的短线是引线。图框表示截取范围。北向上，各课比例尺不同。</small>
   </section>
   <section>
    <div className="head"><h2>02　比较常年值</h2>
     <Buttons title="气候要素" options={['气温','降水']} choice={metric==='t'?0:1} set={n=>chooseMetric(n?'p':'t')}/>
    </div>
    <Chart i={i} active={active} month={month} metric={metric}/>
    <div className="row">
     <label htmlFor="month">{month+1} 月</label>
     <input id="month" aria-label="选取月份" aria-valuetext={month+1+'月'} type="range" min="0" max="11" value={month} onChange={e=>chooseMonth(+e.target.value)}/>
    </div>
    <div className="values" role="status">{sites.map((s,j)=><span key={j}><Tag j={j}/><Value s={s} metric={metric} month={month}/></span>)}</div>
    <small>1991–2020 年。{metric==='t'?'月平均气温，'+['A 实线','B 长虚线','C 短虚线'].slice(0,sites.length).join('，')+'。':'月降水量。'+(sites.length>1?'同月按字母顺序从左到右排列。':'')}纵轴按本课数据设定。</small>
   </section>
  </div>
  <article>
   {blind?<h2>03　按需查数，再独立作答</h2>:<>
   <h2>03　{c.stat}</h2>
   <div className="sums">{sites.map((s,j)=><span key={j}><Tag j={j}/><strong>{c.calc(s)}</strong></span>)}</div>
   <p>{c.fact}</p><p>{c.limit}</p></>}
   <details>
    <summary>查看逐月读数及原站号</summary>
    <table><caption>各站月平均气温（℃）与月降水量（mm）的常年值</caption>
     <thead><tr><th>月</th>{sites.map((s,j)=><th key={s.code}>{letter(j)}<br/>{s.code}</th>)}</tr></thead>
     <tbody>{sites[0].t.map((_,m)=><tr key={m} aria-current={month===m}>
      <th>{m+1}</th>{sites.map(s=><td key={s.code}>{one(s.t[m])} ℃<br/>{one(s.p[m])} mm</td>)}
     </tr>)}</tbody>
    </table>
    {!blind&&sites.map((s,j)=><p key={j}><Tag j={j}/>{s.name}　年较差 {one(range(s))} ℃　各月降水合计 {one(annual(s))} mm</p>)}
   </details>
  </article>
  <div className={blind?"below":"grid below"}>{!blind&&<Explorer i={i}/>}<Practice key={i} i={i}/></div>
  <footer>
   <h3>核查依据</h3>
   <p>日本气象厅 ClimatView（1991–2020），Natural Earth 陆地 1∶1000 万。等距圆柱投影，标准纬线取图幅中纬。无行政界线，仅供内部教学预览。</p>
   <p>{sites.map((s,j)=><a key={j} href={'https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n='+s.code} target="_blank" rel="noreferrer">{letter(j)} 站　{s.code} ↗</a>)}　仅点击出处需联网</p>
   <a className="next" href={'#'+cases[(i+1)%cases.length].id}>{i===4?'回到第 06 课':'下一课　'+cases[i+1].name} →</a>
  </footer>
 </main>
}
function current(){return Math.max(0,cases.findIndex(c=>'#'+c.id===location.hash))}
function App(){
 const [i,set]=useState(current)
 useEffect(()=>{
  const change=()=>{set(current());scrollTo(0,0)}
  addEventListener('hashchange',change);return ()=>removeEventListener('hashchange',change)
 },[])
 return <><div className="mast"><b>地理研习室　<span>区域观测手册</span></b><span>R02 · 待音频</span></div>
  <nav aria-label="切换课例">{cases.map((c,j)=><a key={j} aria-current={j===i?'page':undefined} href={'#'+c.id}>{c.id.slice(-2)}　{c.name}</a>)}</nav>
  <Lab i={i} key={i}/></>
}
createRoot(document.getElementById('root')).render(<App/>)
