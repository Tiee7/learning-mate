import React from 'react'
import {T,L,Rect,Columns,ink,blue,mute,green,orange,pale,paper} from '../B01/ui.jsx'
import {tempY,move,order,sign,lift} from './time.mjs'
const fmt=v=>String(v).replace('-','−')
const val=x=>x<0?'('+fmt(x)+')':String(x)
const Box=({x,y,t,c=ink,w=235})=><g><Rect x={x-w/2} y={y-58} w={w} h={116} c={c}/><T x={x} y={y+20} c={paper} s={61}>{t}</T></g>
export function Numbers({k,p}){
  if(k==='laws')return <>
    <T x={350} y={362} s={47} c={green}>交换律</T><T x={984} y={362} s={60}>a + b = b + a</T>
    <T x={350} y={523} s={47} c={blue}>结合律</T><T x={984} y={523} s={60}>(a + b) + c = a + (b + c)</T></>
  if(['methods','cancels','round','fraction'].includes(k))return <Columns
      labels={['相反数','凑整','同分母']} answers={['−9 + 9','37 + 63','1/5 + 3/5']}
      sub={['得 0','得 100','得 4/5']} active={['cancels','round','fraction'].indexOf(k)}/>
  if(k==='error')return <Columns labels={['带着负号','丢掉负号后']} answers={['8 + (−17)','8 + 17']} sub={['结果为 −9','结果变成 25']} active={0}/>
  const first=k==='initial'||k==='swap',pair=['before','exchange'].includes(k)
  const cards=first?[37,-9,63,9]:pair?[-17,8]:[-17,8,17,2]
  const start=cards.map((_,j)=>pair?587+j*426:317+j*322)
  const end=pair?order(start,0,1):order(start,1,2)
  const passed=['group','first','second'].includes(k)
  const v=passed?1:['exchange','swap','reorder'].includes(k)?p:0
  return <>
    {cards.map((n,i)=>{
      const dx=end[i]-start[i], x=move(start[i],end[i],v), y=425+Math.sign(dx)*lift(v)
      const high=passed?(x<800?blue:green):k==='select'?Math.abs(n)===17?blue:mute:n<0?blue:green
      return <Box key={i} x={x} y={y} t={n>0?'+'+n:fmt(n)} c={high}/>
    })}
    {passed&&<><T x={478} y={596} c={blue}>{k==='group'?'互为相反数':'−17 + 17 = 0'}</T>
      <T x={1122} y={596} c={green}>{k==='second'?'8 + 2 = 10':'可以凑整'}</T></>}
    {!passed&&v===0&&<T y={610} s={35} c={mute}>每张卡片代表一个加数</T>}
  </>
}
export function Temperature({k,p}){
  if(k==='change')return <Columns labels={['早晨','中午','回升了多少']} answers={['初值','末值','末值 − 初值']} active={2}/>
  if(k==='wrap')return <Columns labels={['末值','运算符号','初值']} answers={['5','−','(−4)']} active={2}/>
  if(k==='wrong')return <Columns labels={['符合题意　从 −4 ℃ 开始','误把初值当成 +4 ℃']} answers={['5 − (−4) = 9','5 − 4 = 1']} sub={['升高 9 ℃','初值的负号丢了']} active={0}/>
  if(['minus','rule'].includes(k)){
    const change=k==='rule'
    return <>
      <T x={440} y={331} s={76}>a</T><T x={800} y={331} s={76} c={blue}>−</T><T x={1160} y={331} s={76} c={orange}>b</T>
      {change?<g opacity={p}>
        {[800,1160].map((x,i)=><g key={x}><L x={x} X={x} y={365} Y={450} c={i?orange:blue}/>
          <path d={`M${x} 462l-15 -24h30Z`} fill={i?orange:blue}/></g>)}
        <T x={440} y={561} s={74}>a</T><T x={800} y={561} s={74} c={blue}>+</T><T x={1160} y={561} s={74} c={orange}>(−b)</T>
        <T x={800} y={630} s={35} c={blue}>变加号</T><T x={1160} y={630} s={35} c={orange}>变相反数</T></g>:
        ['被减数','减号','减数'].map((x,i)=><T x={440+i*360} y={473} key={x}>{x}</T>)}
    </>
  }
  const [a,b]=k==='example'?[-4,5]:[-6,3]
  const demo=k==='example'||k==='step1'||k==='step2'
  const value=k==='example'?move(a,b,p):k==='step1'?move(a,0,p):k==='step2'?move(0,b,p):a
  return <>
    <L x={414} X={414} y={226} Y={624} w={6} c={ink}/>
    {Array.from({length:13},(_,i)=>i-6).map(i=><g key={i}>
      <L x={i%2?392:375} X={414} y={tempY(i)} Y={tempY(i)} w={4}/>
      {!(i%2)&&<T x={356} y={tempY(i)+11} s={30} anchor="end">{fmt(i)}</T>}
    </g>)}
    <T x={214} y={266} s={41} c={mute}>℃</T>
    {[a,b].map((v,j)=><g key={v}><L x={417} X={550} y={tempY(v)} Y={tempY(v)} c={j?orange:blue}/>
      <T x={570} y={tempY(v)+12} anchor="start" s={39} c={j?orange:blue}>{fmt(v)} ℃</T></g>)}
    {demo&&<>
      <L x={448} X={448} y={tempY(a)} Y={tempY(Math.min(0,value))} c={blue} w={16}/>
      {value>0&&<L x={448} X={448} y={tempY(0)} Y={tempY(value)} c={orange} w={16}/>}
      <circle cx={448} cy={tempY(value)} r={15} fill={green} stroke={paper} strokeWidth={3}/>
    </>}
    <Rect x={813} y={263} w={635} h={321} c={pale}/>
    <T x={1130} y={360} c={mute}>{demo?'分两段看':'末值 − 初值'}</T>
    <T x={1130} y={455} s={53}>{demo?fmt(a)+' ℃ → 0 ℃':k==='question'?'升高了多少？':b+' − ('+fmt(a)+')'}</T>
    <T x={1130} y={537} s={43} c={green}>{demo?'0 ℃ → '+b+' ℃':'从 '+fmt(a)+' ℃ 到 '+b+' ℃'}</T>
  </>
}
const initial=[-5,2,-3,4]
export function Multiply({k,p}){
  if(k==='method')return <Columns labels={['第一步','第二步','第三步']} answers={['查零','数负因数','乘绝对值']} sub={['遇零即停','无零时定符号','得到积的大小']} active={0}/>
  if(k==='odd'||k==='even')return <Columns labels={['负因数为奇数个','负因数为偶数个']} answers={['积为负','积为正']} sub={['1、3、5、…','0、2、4、…']} active={k==='odd'?0:1}/>
  const ns=({two:[-5,-3],three:[-5,-3,-2],trap:[-5,2,0,-4],zero:[-5,2,0,-4],extra:[-2,-3,-4,0]})[k]||(['start','check','count','absolute'].includes(k)?initial:[-2,-3,-4])
  const abs=k==='absolute'||k==='product'
  const counting=['count','negatives','two','three'].includes(k)
  const check=k==='check'||k==='inspect'||k==='zero'||k==='extra'
  const symbol=sign(ns)
  return <>
    {ns.map((x,i)=>{
      const u=800+330*(i-(ns.length-1)/2)
      const selected=(i+.25)<=p*ns.length
      const on=selected&&(check||counting&&x<0)&&(!ns.includes(0)||i<=ns.indexOf(0))
      return <g key={i}>
        <Box x={u} y={410} t={abs?Math.abs(x):val(x)} c={on?(x===0?orange:green):ink}/>
        {i&&<T x={u-165} y={425} s={55}>×</T>||null}
        {on&&<T x={u} y={307} s={36} c={x?green:orange}>{counting?'负因数':x?'非零':'零因数'}</T>}
      </g>
    })}
    {(counting&&p===1||k==='finish'||k==='extra'||k==='zero')&&<T y={589} s={55} c={symbol<0?blue:green}>
      {k==='finish'?'−24':symbol===0?'积为 0':symbol<0?'积为负':'积为正'}</T>}
    {abs&&<T y={583} s={48} c={green}>绝对值的积　{ns.reduce((v,x)=>v*Math.abs(x),1)}</T>}
  </>
}
