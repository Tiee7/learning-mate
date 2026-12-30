import React from 'react'
import {mapX} from './time.mjs'
export const ink='#122b39', mute='#486372', green='#006955', orange='#b63c19', blue='#214fba', paper='#fbf8ef', pale='#deeee8', line='#acc0be'
export const T=({x=800,y,s=42,c=ink,anchor='middle',w=700,children,serif,opacity=1})=>
  <text x={x} y={y} fill={c} opacity={opacity} fontWeight={w} fontSize={s} textAnchor={anchor}
    fontFamily={serif?'"Noto Serif CJK SC"':'"Noto Sans CJK SC"'}>{children}</text>
export const L=({x,y,X,Y,c=ink,w=5,dash})=><line x1={x} x2={X} y1={y} y2={Y} stroke={c} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round"/>
export const Rect=({x,y,w,h,c=pale,r=12})=><rect x={x} y={y} width={w} height={h} rx={r} fill={c}/>
export const Point=({x,y=438,c=green,text,ty=348,s=43})=><g>
  {text&&<><L x={x} X={x} y={ty+15} Y={y} c={c} w={3} dash="6 9"/><T x={x} y={ty} c={c} s={s}>{text}</T></>}
  <circle cx={x} cy={y} r={16} fill={c} stroke={paper} strokeWidth={4}/></g>
export const Axis=({unit=184,origin=800,split=2,hide=false,every=1,alpha=1,selected,only01=false})=>{
  const X=v=>mapX(v,unit,origin)
  const ticks=[]
  for(let j=Math.ceil((100-origin)/unit*split);X(j/split)<1476;j++){
    const x=X(j/split),num=j/split,major=Number.isInteger(num)&&!hide
    const show=num===0||major&&(only01?num===1:num%every===0)
    const c=selected===num?orange:!num?green:ink
    ticks.push(<g key={j} opacity={j%2?alpha:1}>
      <L x={x} X={x} y={438-(major||!num?22:13)} Y={438+(major||!num?22:13)} c={c} w={major||!num?5:3}/>
      {show&&<T x={x} y={512} s={36} c={c}>{String(num).replace('-','−')}</T>}
    </g>)
  }
  return <g><L x={90} X={1505} y={438} Y={438}/><path d="M1475 421 L1514 438 L1475 455 Z" fill={ink}/>
    <T x={1510} y={391} s={29} c={mute} anchor="end">向右为正</T>{ticks}</g>
}
export function Segment({a,b,y=438,c=green,p=1,w=13}){
  if(!p||a===b)return null
  return <L x={a} X={a+(b-a)*p} y={y} Y={y} w={w} c={c}/>
}
export function Bracket({a,b,text,c=green,y=576,s=35}){
  return <g><L x={a} X={b} y={y} Y={y} c={c} w={4}/>
    {[a,b].map((x,i)=><L key={i} x={x} X={x} y={y-12} Y={y+12} w={4} c={c}/>)}
    <T x={(a+b)/2} y={y+56} s={s} c={c}>{text}</T></g>
}
export function Columns({labels,answers,active=-1,sub=[]}){
  const w=1390/labels.length
  return labels.map((label,j)=>{
    const x=105+w*(j+.5),on=active===j
    return <g key={j}>
      <Rect x={x-w/2+10} y={284} w={w-20} h={310} c={on?green:'#e6eeed'}/>
      <T x={x} y={364} c={on?paper:mute} s={39}>{label}</T>
      <T x={x} y={sub.length?465:495} c={on?paper:ink} s={answers[j].length>10?46:57}>{answers[j]}</T>
      {sub[j]&&<T x={x} y={545} c={on?paper:green} s={33}>{sub[j]}</T>}
    </g>
  })
}
