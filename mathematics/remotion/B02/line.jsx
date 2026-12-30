import React from 'react'
import {T,L,Point,Axis,Bracket,Segment,blue,mute,green,orange} from '../B01/ui.jsx'
import {xpos,route,move} from './time.mjs'
function Arrow({a,b,y,c}){
  const d=Math.sign(b-a)
  if(Math.abs(a-b)<21)return null
  return <g><L x={a} X={b-d*13} y={y} Y={y} w={7} c={c}/>
    <path d={`M ${b} ${y} l ${-d*23} -13 v 26 Z`} fill={c}/></g>
}
const fmt=v=>String(v).replace('-','−')
export function NumberLine({n,k,p}){
  const task=['question','frac','one','larger','compare','walk'].includes(k)
  const neg=n===6&&['left','further','nearer','fixed','both','five'].includes(k)
  const [origin,unit,split]=task?(n===6?[1000,280,4]:[1130,113,1]):neg?[1070,155,1]:[800,114,1]
  const X=x=>xpos(x,origin,unit)
  const pin=(x,text,c=blue,ty=334)=><Point x={X(x)} text={text} c={c} ty={ty}/>
  const length=(a,b,c=green,t=1)=><Segment a={X(a)} b={X(b)} c={c} p={t}/>
  const under=(a,b,text,c=green)=><Bracket a={X(a)} b={X(b)} text={text} c={c}/>
  const arrow=(a,b,y,c)=><Arrow a={X(a)} b={X(b)} y={y} c={c}/>
  const step=(a,b=0)=>{
    const mid=b?route(a,b,p):move(0,a,p), first=b&&p>.5?a:mid
    return <>
      {arrow(0,first,302,a<0?blue:green)}
      <T x={(X(0)+X(a))/2} y={278} c={a<0?blue:green} s={36}>{a<0?fmt(a):'+'+a}</T>
      {b!==0&&p>.5&&<>{arrow(a,mid,373,b<0?blue:green)}<T x={(X(a)+X(a+b))/2} y={355} c={b<0?blue:green} s={36}>{b<0?fmt(b):'+'+b}</T></>}
      {pin(mid,'',orange)}
      {p===1&&<T y={609} s={40} c={orange}>终点　{fmt(a+b)}</T>}
    </>
  }
  let marks
  switch(k){
    case 'mirror':marks=<>{length(0,3,green,p)}{length(0,-3,blue,p)}{pin(-3*p,'')}{pin(3*p,'',green)}
        {under(-3,0,'目标 3 个单位',blue)}{under(0,3,'目标 3 个单位')}</>;break
    case 'regions':case 'direction':marks=<>
      <T x={X(-3)} y={316} c={blue}>负数区</T><T x={X(3)} y={316} c={green}>正数区</T>
      {k==='regions'?pin(0,'原点',orange):<>{arrow(-4,-4+8*p,373,orange)}{pin(-4+8*p,'',orange)}</>}
      <T y={600} c={green}>左边小　　右边大</T></>;break
    case 'right':case 'left':case 'further':case 'nearer':{
      const d=k==='right'?1:-1,dist=k==='nearer'?5-3*p:2+3*p
      marks=<>{length(0,d*dist,d<0?blue:green)}{pin(d*dist,'',orange)}
        <T y={604} c={d<0?blue:green}>{d>0?'原点右侧':k==='nearer'?'向右靠近原点':'向左远离原点'}</T></>;break}
    case 'fixed':case 'five':case 'both':
      marks=<>{k!=='fixed'&&length(0,-5,blue,k==='five'?p:1)}
        {k==='both'&&length(0,-2,orange,p)}
        {pin(-5,'−5')}{pin(-2,'−2',orange)}
        {k!=='fixed'&&under(-5,0,'5 个单位',blue)}
        {k==='both'&&<><T x={X(-1)} y={256} s={35} c={orange}>2 个单位</T>{arrow(0,-2,280,orange)}</>}</>;break
    case 'frac':case 'one':case 'larger':
      marks=<>{length(0,-1.75,blue,k==='frac'?p:1)}{pin(-1.75,'−7/4')}
        {k!=='frac'&&<>{length(0,-1,orange,k==='one'?p:1)}{pin(-1,'−1',orange)}</>}
        {k==='larger'?<>{arrow(-1.75,-1.75+.75*p,572,orange)}<T y={634} c={orange} s={33}>向右　数变大</T></>:under(-1.75,0,'7 个小格',blue)}</>;break
    case 'question':marks=n===6?<>{under(0,1,'4 小格')}<T x={520} y={331} c={mute}>−7/4 和 −1 分别在哪里？</T></>:
      <>{pin(-8,'起点　−8')}<T x={791} y={322} c={green}>向右走 5 个单位　→</T></>;break
    case 'back':marks=step(-4,3);break
    case 'positive':marks=step(3);break
    case 'negative':marks=step(-3);break
    case 'same':marks=step(-3,-2);break
    case 'opposite':marks=step(-5,2);break
    case 'short':marks=step(-5,3);break
    case 'cancel':marks=step(-4,4);break
    case 'still':marks=<>{pin(-3,'a')}<T y={612}>加 0　　仍在原处</T></>;break
    case 'compare':marks=<>{length(0,-8,blue,p)}{pin(-8,'−8')}{under(-8,0,'离原点 8 个单位',blue)}
      {arrow(-8,-8+5*p,367,green)}<T x={X(-5.5)} y={333} c={green}>向右 5 格</T></>;break
    case 'walk':marks=<>{length(-8,-3,green,p)}{arrow(-8,-8+5*p,333,green)}{pin(-8,'起点',blue,293)}
      {pin(-8+5*p,p===1?'终点　−3':'',orange,293)}{p===1&&under(-3,0,'还差 3 格',orange)}</>;break
    default:throw Error(k)
  }
  return <><Axis origin={origin} unit={unit} split={split}/>{marks}</>
}
