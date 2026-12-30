import React from 'react'
import {values,progress} from './time.mjs'
import {T,L,Rect,Columns,ink,blue,mute,green,orange,paper,pale} from './ui.jsx'
export function Classify({k,p}){
  if(['share','shareEnd','reduce','reduced'].includes(k)) {
    const q=k==='share'?p:1
    return <>
      {[0,1,2].map(i=><g key={i}>
        <Rect x={188+440*i} y={277} w={344} h={182}/>
        <T x={360+440*i} y={415} s={31} c={mute}>第 {i+1} 份</T>
      </g>)}
      {Array.from({length:6},(_,i)=>{
        const t=progress(q)
        return <circle key={i} cx={(1-t)*(545+i*102)+t*(310+440*Math.floor(i/2)+i%2*100)} cy={247+83*t} r={33} fill="#de7823" stroke={paper} strokeWidth={3}/>
      })}
      <T y={588} s={66} c={green}>{k==='reduced'?'6 ÷ 3 = 6/3 = 2':k==='reduce'?'6/3 = 2':'6 ÷ 3 = 6/3'}</T>
    </>
  }
  if(k==='ratio')return <>
    <T x={498} y={388} s={95} c={blue}>p</T>
    <L x={399} X={597} y={429} Y={429}/><T x={498} y={540} s={95} c={orange}>q</T>
    <T x={770} y={373} s={54} c={blue} anchor="start">分子 p　整数</T>
    <T x={770} y={524} s={54} c={orange} anchor="start">分母 q　非零整数</T></>
  if(k==='decimal')return <>
    {Array.from({length:10},(_,j)=><Rect key={j} x={206+j*120} y={294} w={108} h={136} c={j<3*p?green:'#dbe5e4'} r={6}/>)}
    <T y={568} s={68}>0.3 = 3/10</T></>
  if(k==='standards')return <Columns labels={['标准一','标准二']} answers={['是否为整数','正负性']}/>
  if(k==='integers')return <Columns labels={['整数','非整数的分数']} answers={['6/3　0/5　−2','0.3　−5/2']}/>
  if(['valid','invalid'].includes(k))return <Columns labels={['分子为 0','分母为 0']} answers={['0/5 = 0',k==='valid'?'5/0 ？':'5/0 无意义']} active={k==='valid'?0:1}/>
  if(k.startsWith('polarity'))return <Columns labels={['正有理数','零','负有理数']} answers={['6/3　0.3','0/5','−2　−5/2']} active={k==='polarity0'?1:-1}/>
  const byInt=['findInts','allInts'].includes(k),byNeg=['findNeg','neg'].includes(k)
  return <>
    {['−12/4','0.3','0/7','−5/2','8'].map((v,i)=>{
      const x=252+i*274
      const on=byInt&&Number.isInteger(values[i])&&p>=[.24,2,.59,2,.84][i]||byNeg&&values[i]<0&&p>=(i===0?.18:.64)
      return <g key={v} opacity={k==='cards'&&i>p*5?.28:1}>
        <Rect x={x-121} y={293} w={242} h={197} c={on?green:'#dfeceb'}/>
        <T x={x} y={419} s={55} c={on?paper:ink}>{v}</T>
        {on&&<T x={x} y={569} s={41} c={green}>{byInt?'= '+String(values[i]).replace('-','−'):'负数'}</T>}
      </g>
    })}
    {['ask','add'].includes(k)&&<T y={607} s={48} c={orange}>第六张　4/0　{k==='add'?'分母为 0':'？'}</T>}
  </>
}
