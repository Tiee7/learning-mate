import React from 'react'
import {levelAt} from './time.mjs'
import {T,L,Rect,Columns,ink,blue,mute,green,orange,pale} from './ui.jsx'
export function Water({k,p}){
  if(k==='zero')return <Columns labels={['低于零线','与零线齐平','高于零线']} answers={['负数','0','正数']} active={1}/>
  if(k==='sign')return <Columns labels={['正号通常可以省略','负号要保留']} answers={['+5 cm  →  5 cm','−8 cm  ≠  8 cm']} active={0}/>
  if(k==='units')return <Columns labels={['低于零线 8 厘米','低于零线 8 米']} answers={['−8 cm','−8 m']} sub={['8 cm','800 cm']}/>
  const reading=Number(levelAt(k,p).toFixed(1)),fixed=['reset','shift'].includes(k)
  const zero=fixed?429+reading*19:365
  const surface=fixed?429:zero-reading*19
  if(['water','deep','depth','rise','drop','level','reset','shift'].includes(k)){
    const depth=['deep','depth'].includes(k),bottom=k==='depth'?625-42*p:625
    const val=Math.abs(reading)<.05?'0':(reading>0?'+':'−')+Number(Math.abs(reading).toFixed(1))
    return <>
      <Rect x={120} y={surface} h={bottom-surface} w={690} r={0} c="#bce5ed"/>
      <L x={120} X={810} y={bottom} Y={bottom} c={ink} w={7}/>
      <T x={780} y={bottom-13} s={31} anchor="end">河底</T>
      {Array.from({length:41},(_,i)=>i-20).map(i=>{
        const y=zero-i*19
        if(y<245||y>bottom-8)return null
        return <g key={i}><L x={248} X={i%2?275:296} y={y} Y={y} w={i%2?2:4} c={mute}/>
          {!(i%2)&&<T x={219} y={y+10} anchor="end" s={27} c={i?ink:orange}>{String(i).replace('-','−')}</T>}</g>
      })}
      <L x={248} X={248} y={245} Y={bottom} w={4}/>
      <L x={248} X={815} y={zero} Y={zero} c={orange} dash="12 10" w={4}/>
      <T x={308} y={zero+(reading>0?40:-13)} c={orange} s={31} anchor="start">参考零线</T>
      <L x={248} X={810} y={surface} Y={surface} c={blue}/>
      <T x={679} y={surface+(reading<0?42:-14)} c={blue} s={33} anchor="end">水面</T>
      <T x={960} y={314} s={35} anchor="start" c={mute}>{fixed?'水面固定　刻度等距':'警戒参考线为零'}</T>
      <T x={960} y={395} s={35} anchor="start" c={mute}>当前水面读数</T>
      <T x={960} y={511} s={91} c={blue} anchor="start">{val} cm</T>
      <T x={960} y={604} s={35} c={green} anchor="start">{depth?'水深从河底量到水面':fixed?'零线上移，读数减小':'水面以下仍有水'}</T>
      {depth&&<><L x={550} X={550} y={surface+2} Y={bottom-2} c={green} w={7}/><T x={530} y={(surface+bottom)/2+11} anchor="end" c={green} s={30}>水深</T></>}
    </>
  }
  const sorted=[['蓝线',275,blue],['水面',470,green],['红线',600,orange]]
  return <>
    <T x={152} y={438} s={38} c={mute}>向上</T><T x={152} y={492} s={38} c={mute}>为正</T>
    <L x={240} X={240} y={610} Y={256}/><path d="M224 273 L240 239 L256 273 Z" fill={ink}/>
    {sorted.map(([s,y,c],i)=><g key={s}>
      <L x={302} X={965} y={y} Y={y} w={i===1?9:5} c={c}/>
      <T x={310} y={y-16} s={38} anchor="start" c={c}>{s}{(k==='solveB'&&i===0||k==='solveR'&&i===2)?'  0 cm':''}</T>
    </g>)}
    {k!=='test'&&<><L x={777} X={777} y={275} Y={275+195*(k==='blue'?p:1)} c={blue}/><T x={755} y={387} c={blue} anchor="end">3 cm</T></>}
    {!['test','blue'].includes(k)&&<><L x={777} X={777} y={470} Y={470+130*(k==='red'?p:1)} c={orange}/><T x={755} y={547} c={orange} anchor="end">2 cm</T></>}
    {k==='order'?sorted.map(([s,y,c],i)=><T key={s} x={1230} y={y+14} c={p*3>=i?c:mute}>{i+1}　{s}</T>):
      <><T x={1230} y={355} c={blue} s={38}>以蓝线为零</T>
        <T x={1230} y={427} s={49}>{k==='solveB'||k==='solveR'?'−3 cm':'？'}</T>
        <T x={1230} y={524} c={orange} s={38}>以红线为零</T>
        <T x={1230} y={595} s={49}>{k==='solveR'?'+2 cm':'？'}</T></>}
  </>
}
