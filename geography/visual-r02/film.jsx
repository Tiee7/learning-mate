import React from 'react'
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame} from 'remotion'
import {cases,one,letter,colors,short} from './model.cjs'
import {MapPanel,Chart,Position} from './Panels.jsx'

const bg='#f4f3eb'
const paper={background:'#fffefa',borderRadius:24,width:876,padding:'18px 30px',border:'2px solid #d8ded5'}
function Frame({i}){
 const c=cases[i],frame=useCurrentFrame()
 // Inspection timeline only. 12 fps, 1 second at each month then hold on the teaching example.
 const month=frame>=144?c.month:Math.floor(frame/12)
 const active=Math.floor(frame/48)%c.sites.length
 return <AbsoluteFill style={{background:bg,color:'#153d3c',fontFamily:'"Noto Sans CJK SC",sans-serif',fontVariantNumeric:'tabular-nums',padding:'45px 70px',lineHeight:1.35}}>
  <div style={{display:'flex',justifyContent:'space-between',color:'#315950',fontSize:30}}>
   <b>七下　{c.id.slice(-2)}　 /　{c.name}　　{c.g}</b><span>区域观测手册　·　R02 内部预览　·　待音频</span>
  </div>
  <h1 style={{fontSize:60,lineHeight:1.28,margin:'12px 0 24px'}}>{c.title}</h1>
  <div style={{display:'flex',gap:28}}>
   <div style={paper}>
    <b style={{fontSize:32}}>站点位置　<span style={{fontSize:25,fontWeight:400}}>小点标站，浅黄陆地，浅蓝海洋，网格 {c.step}°</span></b>
    <MapPanel i={i} active={active}/>
   </div>
   <div style={paper}>
    <b style={{fontSize:32}}>{month+1} 月　{c.metric==='t'?'月平均气温':'月降水量'}　<span style={{fontSize:25,fontWeight:400}}>1991–2020 年常年值</span></b>
    <Chart i={i} month={month} metric={c.metric} active={active}/>
   </div>
  </div>
  <div style={{display:'flex',gap:18,marginTop:21}}>
   {c.sites.map((s,j)=><div key={j} style={{flex:1,borderLeft:'7px solid '+colors[j],paddingLeft:18}}>
    <div style={{fontSize:30,color:colors[j],fontWeight:700}}>{letter(j)}　{s.name}　{one(s[c.metric][month])} {short(c.metric)}</div>
    <div style={{fontSize:24,marginTop:7}}><Position s={s}/>　·　{s.code}</div>
   </div>)}
  </div>
  <div style={{fontSize:34,margin:'22px 0 12px',fontWeight:700}}>{frame>=144?c.fact:c.sub}</div>
  <div style={{fontSize:24,color:'#3f6260',position:'absolute',bottom:40}}>
    JMA ClimatView　 /　Natural Earth 1∶1000 万陆地数据　·　等距圆柱投影　·　只标测站，无行政区界　·　不作导航
  </div>
 </AbsoluteFill>
}
const Root=()=>cases.map((c,i)=><Composition key={c.id} id={'Lab-'+c.id} component={Frame} defaultProps={{i}} width={1920} height={1080} fps={12} durationInFrames={192}/>)
registerRoot(Root)
