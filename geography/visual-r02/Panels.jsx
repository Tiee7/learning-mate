import React from 'react'
import {cases,project,colors,letter,scale,coord,one,short} from './model.cjs'

// Offsets move the letter chips, never the measured station centres.
const offsets=[ [[-42,-22],[42,4]], [[-44,16]], [[-35,18],[41,-18]], [[-42,28],[22,-40]], [[-42,-14],[36,-22],[-23,-36]] ]
const panels=cases.map(c=>{
 const {point,x,y,x1,y1}=project(c.bounds)
 function ticks(min,max){
  const a=[]
  for(let t=Math.ceil(min/c.step)*c.step;t<max;t+=c.step)if(t>min)a.push(t)
  return a
 }
 const [w,e,s,n]=c.bounds
 const land=c.rings.map(p=>p.map(r=>'M'+r.map(([lon,lat])=>point(lon,lat).map(v=>v.toFixed(2)).join(',')).join('L')+'Z').join('')).join('')
 return {point,x,y,x1,y1,land,meridians:ticks(w,e),parallels:ticks(s,n)}
})
export function MapPanel({i,active}){
 const {sites,name}=cases[i],{point,x,y,x1,y1,land,meridians,parallels}=panels[i]
 return <svg viewBox="0 0 480 280" aria-label={name+'气象站位置示意，以站名及坐标为准'} role="img">
  <rect x={x} y={y} width={x1-x} height={y1-y} fill="#c4e4e7" rx="1"/>
  <path fill="#f3e6c4" fillRule="evenodd" d={land}/>
  {meridians.map(t=><path key={t} stroke="#324b50" opacity=".24" strokeDasharray="4 4" d={'M'+point(t,0)[0]+' '+y+'V'+y1}/>)}
  {parallels.map(t=><path key={t} stroke={t?'#324b50':'#8b542d'} opacity={t?.24:.85} strokeWidth={t?1:1.5} strokeDasharray="4 4" d={'M'+x+' '+point(0,t)[1]+'H'+x1}/>)}
  {i===3&&<text x={x+7} y={point(0,0)[1]+18} fontSize={16} fill="#76401b">赤道</text>}
  <g transform={`translate(${x+20},${y+26})`}>
   <rect x="-15" y="-20" width="30" height="49" rx="7" fill="#fff" opacity=".88"/>
   <path d="M0 -16 L-9 3 L0 0 L9 3Z" fill="#113c45"/>
   <text y="22" textAnchor="middle" fontSize="16" fill="#163740">北</text>
  </g>
  {sites.map((s,j)=><g key={s.code} transform={`translate(${point(s.lon,s.lat)})`}>
   <path d={'M0 0L'+offsets[i][j]} stroke={colors[j]} strokeWidth="1.8" fill="none"/>
   <circle r="4.6" fill={colors[j]} stroke="#fff" strokeWidth="1.5"/>
   <g transform={`translate(${offsets[i][j]})`}>
   {j===active&&<circle r="19" stroke={colors[j]} strokeWidth="2.5" fill="none"/>}
   <circle r="14.5" fill={colors[j]} stroke="#fff" strokeWidth="2"/>
   <text fontSize="17" fontWeight="bold" y="6" textAnchor="middle" fill="white">{letter(j)}</text>
  </g></g>)}
 </svg>
}
export function Chart({i,metric,month,active}){
 const c=cases[i],{sites}=c,{y,ticks}=scale(c,metric)
 const x=m=>59.5+35*m,width=Math.min(23,29/sites.length)
 const lower=metric==='p'
 return <svg viewBox="0 0 480 280" aria-label={c.name+(lower?'逐月降水量':'逐月平均气温')+'常年值，精确读数可在逐月表查阅'} role="img">
  <text x="10" y="19" fontSize="16" fill="#495f62">{short(metric)}</text>
  <rect x={x(month)-16.5} width={33} y="23" height="209" rx="5" fill="#ffedb5"/>
  {ticks.map(v=><g key={v} transform={'translate(0,'+y(v)+')'}>
   <path d="M42 0H462" stroke={v?'#cbd8d4':'#71837e'} strokeDasharray={v?'4 3':''}/>
   <text x="36" y="6" textAnchor="end" fontSize="16" fill="#365052">{v}</text>
  </g>)}
  {sites.map((s,j)=><g key={s.code} fill={colors[j]}>
   {lower?s.p.map((v,m)=><rect key={m} x={x(m)+(j-sites.length/2)*width+.4} y={y(v)} width={width-.8} height={y(0)-y(v)} rx="1" opacity={m===month||j===active?1:.72}/>):
    <><polyline points={s.t.map((t,m)=>x(m)+','+y(t)).join(' ')} stroke={colors[j]} strokeWidth={j===active?3.8:2.4} strokeDasharray={['','8 4','3 3'][j]} fill="none"/>
    {s.t.map((v,m)=><circle key={m} cx={x(m)} cy={y(v)} r={m===month?6:3.5} stroke="white" strokeWidth="1.3"/>)}</>}
  </g>)}
  {sites[0].t.map((_,m)=><text key={m} textAnchor="middle" x={x(m)} y="251" fontWeight={m===month?800:400} fontSize="17" fill="#143b3e">{m+1}</text>)}
  <text x="458" y="274" textAnchor="end" fontSize="15" fill="#445b61">月份</text>
 </svg>
}
export function Tag({j}){return <b className="tag" style={{background:colors[j]}}>{letter(j)}</b>}
export function Position({s}){
 return <span>{coord(s.lat)}　{coord(s.lon,true)}　{s.h} m</span>
}
export function Value({s,month,metric}){
 return <strong>{one(s[metric][month])} {short(metric)}</strong>
}
