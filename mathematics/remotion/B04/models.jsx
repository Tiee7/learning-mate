import React from 'react'
import {T,L,Rect,green,paper,ink,blue,orange,mute,pale,Columns,Bracket} from '../B01/ui.jsx'
import {ease,merge,fee,sticks} from './time.mjs'
export function Rental({k,p}){
  if(k==='letters')return <Columns labels={['写出乘号','省略乘号']} answers={['3 × n','3n']} sub={['数字与字母相乘','含义不变']} active={1}/>
  if(k==='domain')return <Columns labels={['可以取','不能取']} answers={['1，2，3，…','0，1.5，−2']} sub={['至少租 1 个整小时','不符合本题的条件']} active={0}/>
  if(k==='error')return <Columns labels={['首小时只计一次','重复计算首小时']} answers={['8 + 3(n − 1)','8 + 3n']} sub={['租 1 小时付 8 元','租 1 小时却算成 11 元']} active={0}/>
  if(k==='expand')return <><T y={385} s={74}>8 + 3(n − 1) = 3n + (8 − 3)</T>
    <T y={538} c={blue} s={61}>n = 1 时，3 × 1 + 5 = 8</T></>
  if(k==='question'||k==='fixed')return <Columns labels={['首小时','之后每小时','总时长']} answers={['8 元','3 元','n 小时']} sub={['单独计价','按小时追加','至少 1 小时']} active={k==='fixed'?0:-1}/>
  if(k==='bracket'||k==='total')return <>
    <T y={302} s={40} c={mute}>首小时的费用 + 追加费用</T>
    <T x={440} y={460} s={86} c={k==='total'?blue:mute}>8</T><T x={605} y={460} s={73}>+</T>
    <T x={817} y={460} s={86} c={green}>3 ×</T><T x={1088} y={460} s={86} c={green}>(n − 1)</T>
    <L x={954} X={954+273*ease(p)} y={501} Y={501} c={green} w={8}/>
    <T x={1088} y={588} s={40} c={green}>追加小时数</T>
  </>
  if(['general','double','remaining'].includes(k)){
    const hasPrice=k==='remaining'
    return <><T y={289} s={43}>租车总时长　n 小时</T>
      <Rect x={210} y={332} w={340} h={159} c={blue}/>
      <T x={380} y={404} s={45} c={paper}>首小时</T><T x={380} y={459} s={37} c={paper}>{hasPrice?'8 元':'1 小时'}</T>
      <g opacity={.22+.78*ease(p)}><Rect x={565} y={332} w={825} h={159} c={green}/>
        <T x={978} y={404} s={45} c={paper}>剩下 (n − 1) 小时</T><T x={978} y={459} s={37} c={paper}>{hasPrice?'每小时 3 元':'按追加标准计费'}</T></g>
      <T y={596} c={k==='double'?orange:mute} s={40}>{k==='double'?'易错　　把首小时也按追加标准收费':'n = 1 时，追加时长为 0'}</T>
    </>
  }
  const count=k==='one'?1:4,price=k!=='time'
  return <>
    <T y={288} s={44} c={mute}>{count} 小时</T>
    {Array.from({length:count},(_,i)=>{
      const x=800+289*(i-(count-1)/2)
      const c=i?green:blue
      return <g key={i}>
        <Rect x={x-136} y={332} w={272} h={131} c={i<p*count?c:pale}/>
        <T x={x} y={413} c={i<p*count?paper:ink} s={46}>{price?(i?'3 元':'8 元'):'第 '+(i+1)+' 小时'}</T>
      </g>})}
    {price?<T y={581} s={57} c={green}>应付 {fee(count)} 元</T>:<><Bracket a={231} b={499} text="首小时" c={blue} y={521}/><Bracket a={520} b={1369} text="追加时长　3 小时" y={521}/></>}
  </>
}
export function Sticks({k,p}){
  if(k==='two'||k==='both')return <Columns labels={['一共需要几根？','一共省下几根？']} answers={k==='two'?['实际用棒数','独立拼与共边拼之差']:['3n + 1','n − 1']} active={k==='both'?0:-1}/>
  const one=k==='single'||k==='checks',cnt=one?1:4
  const separate=k==='apart'
  const partial=['join','row','saving'].includes(k)
  const v=separate?0:partial?p:1
  const xs=merge(cnt,v),r=sticks(cnt)
  const show=['sample','single','saving'].includes(k)
  let label={top:'上排　n 根',bottom:'下排　n 根',vertical:'竖边　n + 1 根',first:'第一格用 4 根',add:'每增加一格，只添 3 根',checks:'n = 1',more:'n = 4',question:'图中以 4 个正方形为例',apart:'每个单独计算',shared:'中间的竖边各用 1 根'}[k]
  const assembled=v===1
  return <>
    <T y={290} s={40} c={mute}>{label||'以 '+cnt+' 个正方形为例'}</T>
    {xs.map((x,i)=>{
      const x2=x+156,yt=348,yb=504
      const extend=i>0&&(k==='first'||k==='add'&&i>p*3+.3)
      const horizontal=d=>k===d?green:mute
      const layer=k==='first'||k==='add'
      const main=layer?i===0?blue:green:mute
      return <g key={i} opacity={extend ? .15 : 1}>
        {[yt,yb].map((y,j)=><L key={j} x={x} X={x2} y={y} Y={y} w={13} c={layer?main:horizontal(j?'bottom':'top')}/>)}
        {(!assembled||i===0)&&<L x={x} X={x} y={yt} Y={yb} w={13} c={k==='vertical'?blue:main}/>}
        <L x={x2} X={x2} y={yt} Y={yb} w={13} c={k==='vertical'&&(i+1<=p*4)?blue:i<cnt-1&&(k==='sample'||k==='shared'||partial&&assembled)?orange:main}/>
        {k==='shared'&&i<cnt-1&&<circle cx={x2} cy={426} r={13+8*ease(p)} fill={orange}/>}
        {k==='add'&&!extend&&<T x={x+78} y={444} c={main} s={46}>{i?'+3':'4'}</T>}
      </g>})}
    <T y={605} s={40} c={green}>{show&&assembled?'共用 '+r.need+' 根　　省下 '+r.saved+' 根':k==='question'?'从第一个正方形开始数':one?'只有一个正方形':k==='first'?'先数蓝色的四根棒':separate?'互不共边':assembled?'相邻两格共用一条竖边':'把相邻的边对齐'}</T>
  </>
}
