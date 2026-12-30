import React from 'react'
import {T,L,Rect,green,paper,ink,blue,orange,mute,pale,Columns} from '../B01/ui.jsx'
import {place,coordinate,units,carry,ease,lerp} from './time.mjs'
export function Decimal({k,p}){
  if(['standard','coefficient','exponent'].includes(k))return <>
    <T x={585} y={411} c={blue} s={120}>a</T><T y={411} s={96}>×</T>
    <T x={1030} y={411} s={120}>10</T><T x={1130} y={320} c={green} s={65}>n</T>
    <T x={585} y={538} c={blue}>首因数</T><T x={1070} y={538} c={green}>指数</T>
    {k==='coefficient'&&<T x={585} y={611} c={blue}>1 ≤ |a| &lt; 10</T>}
    {k==='exponent'&&<T x={1070} y={611} c={green}>小数点左移的步数</T>}
  </>
  if(k==='range')return <Columns labels={['小于 1','符合范围','不小于 10']} answers={['0.56','5.6','56']} active={1}/>
  if(k==='signed')return <Columns labels={['正数','负数']} answers={['560','−560']} sub={['5.6 × 10²','−5.6 × 10²']} active={1}/>
  const demo=['big','zeros','move','before','moved'].includes(k)
  const digits=demo?'3840000':'5600000'
  const steps=k==='move'||k==='big'?6*p:k==='five'?5*p:k==='last'?5+p:['done','moved'].includes(k)?6:0
  const {x,passed,arc}=place(digits,steps/6)
  const asking=k==='question'
  return <>
    <T y={295} c={mute} s={40}>{asking?'找到小数点的起点和终点':k==='count'?'按位写出原数':k==='zeros'||k==='before'?'末尾共有四个零':steps===6?'首因数为 '+(demo?'3.84':'5.6'):'向左移动，每次跨过一个数字'}</T>
    {[...digits].map((v,i)=>{
      const u=800+(i-3)*146,visited=i>=7-passed,zero=demo&&i>2&&(k==='zeros'||k==='before')
      const on=visited||zero
      return <g key={i}>
        <Rect x={u-56} y={350} w={112} h={126} c={on?v==='0'?green:blue:pale}/>
        <T x={u} y={441} s={78} c={on?paper:ink}>{v}</T>
        {visited&&<T x={u} y={555} s={35} c={v==='0'?green:blue}>{7-i}</T>}
      </g>})}
    {!asking&&<circle cx={x} cy={459-130*Math.abs(arc)} r={13} stroke={paper} strokeWidth={3} fill={orange}/>}
    <T y={611} c={orange} s={42}>{asking?'n = ？':passed?'已向左移动 '+passed+' 位':k==='count'?'五百六十万':'从右侧开始'}</T>
  </>
}
function Interval({y,lo,hi,active,p,label}){
  const x1=coordinate(lo),x2=coordinate(hi),c=active?blue:green
  return <g>
    <T x={124} y={y+11} c={c} s={34}>{label}</T>
    <L x={207} X={1397} y={y} Y={y} w={3} c={mute}/>
    <path d={'M1388 '+(y-10)+' l23 10 -23 10Z'} fill={mute}/>
    {Array.from({length:21},(_,i)=><L key={i} x={260+54*i} X={260+54*i} y={y-(i%2?9:16)} Y={y+9} w={3} c={mute}/>)}
    <L x={x1} X={lerp(x1,x2,ease(p))} y={y} Y={y} c={c} w={12}/>
    <circle cx={x1} cy={y} r={13} fill={c}/>
    <circle cx={x2} cy={y} r={12} fill={paper} stroke={c} strokeWidth={5}/>
    <T x={x1} y={y+64} c={c} s={36} anchor={active?'end':'middle'}>{lo}</T>
    <T x={x2} y={y+64} c={c} s={36} anchor={active?'start':'middle'}>{hi}</T>
    <T y={y-37} s={32}>4</T>
  </g>
}
function Digits({k,p}){
  const alt=k==='zeros',a=alt?297:396,rounded=carry(a)
  const first=k==='carry1'||k==='carry2',second=k==='carry2'
  const v=k==='result'||second&&p>=.8||alt&&p>=.82
  const cent=1020
  return <>
    {['个位','十分位','百分位'].map((s,i)=>{
      const x=444+288*i
      const on=(k==='look'||first&&!second)&&i===2||i===1&&k!=='look'||second&&i===0
      return <g key={s}>
        <T x={x} y={298} s={39} c={mute}>{s}</T>
        <Rect x={x-85} y={395} w={170} h={130} c={on?green:pale}/>
        <T x={x} y={491} s={84} c={on?paper:ink}>{v?i===2?'':String(rounded)[i]:String(a)[i]}</T>
      </g>})}
    <circle cx={588} cy={503} r={11} fill={ink}/>
    {first&&!v&&<g>
      <T x={lerp(second?732:cent,second?444:732,ease(p))} y={370-15*Math.sin(p*Math.PI)} c={orange} s={47}>+1</T>
    </g>}
    <T y={610} c={blue} s={43}>{v?(a/100).toFixed(2)+' ≈ '+(rounded/10).toFixed(1):first?'9 + 1 = 10':alt?'看百分位的 7':k==='look'?'6 ≥ 5':'保留到十分位'}</T>
  </>
}
export function Precision({k,p}){
  if(k==='records'||k==='precision')return <Columns labels={['记录一','记录二']} answers={['4','4.0']} sub={k==='precision'?['精确到个位','精确到十分位']:['','']} active={k==='precision'?1:-1}/>
  if(k==='wide'||k==='narrow')return <>
    <Interval y={327} lo={3.5} hi={4.5} label="4" p={k==='wide'?p:1}/>
    {k==='narrow'?<Interval y={557} lo={3.95} hi={4.05} active label="4.0" p={p}/>:<T y={552} s={58}>3.5 ≤ x &lt; 4.5</T>}
  </>
  if(k==='tip')return <Columns labels={['第一步','第二步','第三步']} answers={['找保留位','看下一位','四舍五入']} sub={['题目要求','紧邻右边','写到指定位']} active={1}/>
  return <Digits k={k} p={p}/>
}
export function Radix({k,p}){
  if(k==='ten'||k==='four'){
    const b=k==='ten'?10:4
    return <>
      {Array.from({length:b},(_,i)=>{
        const x=800+(i-(b-1)/2)*(b===10?114:202)
        return <circle key={i} cx={lerp(x,800,ease((p-.5)*2))} cy={391} r={38} fill={i<b*Math.min(1,p*2)?blue:pale}/>
      })}
      <T y={553} s={55} c={green}>{p===1?'合成高一位的 1 个单位':b+' 个一'}</T>
    </>
  }
  if(k==='allowed')return <>
    {[0,1,2,3].map(i=><g key={i}><Rect x={294+i*276} y={302} w={184} h={166} c={green}/><T x={386+i*276} y={418} c={paper} s={92}>{i}</T></g>)}
    <T y={589} s={49} c={blue}>(3)₄ + 1 = (10)₄</T></>
  const decimal=k==='decimal'
  const xs=[373,800,1227],labels=decimal?['100','10','1']:['16','4','1']
  const q=units(19)
  const blank=['empty','question'].includes(k)
  const before=['decimal','base','places','ones','fours','sixteens','missing'].includes(k)
  const rank=['ones','fours','sixteens'].indexOf(k)
  const filled=blank?0:['take','rest'].includes(k)?1:k==='middle'?2:3
  const wrong=k==='wrong'
  return <>
    {xs.map((x,i)=>{
      const active=rank===2-i||k==='places'&&i===2-Math.min(2,Math.floor(p*3))||k==='missing'&&i===1
      const val=wrong?['',1,3][i]:before?k==='missing'?[2,0,1][i]:decimal?['百位','十位','个位'][i]:['4²','4¹','1'][i]:i<filled?q[i]:'？'
      const highlight=active||!before&&i<filled&&val!==''
      return <g key={x}>
        <T x={x} y={315} c={mute} s={42}>位值　{labels[i]}</T>
        <Rect x={x-185} y={357} w={370} h={143} c={highlight?i===1?blue:green:pale}/>
        <T x={x} y={460} s={81} c={highlight?paper:mute}>{val}</T>
      </g>})}
    {['take','fill'].includes(k)&&Array.from({length:k==='take'?16:3},(_,i)=>{
      const u=k==='take'?373:1227,xd=(i-(k==='take'?7.5:1))*22
      return <circle key={i} cx={u+xd} cy={lerp(617,554,ease(1.6*p-i/30))} r={9} fill={green}/>})}
    {k!=='take'&&k!=='fill'&&<T y={599} s={46} c={wrong?orange:green}>{wrong?'1 个四和 3 个一':blank?'每一位只能填 0、1、2、3':before?k==='missing'?'(201)₄ = 2 × 16 + 0 × 4 + 1 = 33':decimal?'十进制':'四进制':filled===3?'(103)₄ = 19':'还剩 3 个一'}</T>}
  </>
}
