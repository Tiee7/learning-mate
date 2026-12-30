import React from 'react'
import {T,L,Rect,Columns,Bracket,green,paper,ink,blue,orange,mute,pale} from '../B01/ui.jsx'
import {ease,lerp,substitute,degree,polynomial} from './time.mjs'

export function Substitute({k,p}){
  if(k==='multiply')return <Columns labels={['字母与系数并列','代入具体数时写出乘号']} answers={['3a','3 × (−5)']} sub={['相乘','这里 a = −5']} active={1}/>
  if(k==='zero')return <Columns labels={['只对 a 平方','对 3a 整体平方']} answers={['3 × 0² = 0','(3 × 0)² = 0']} sub={['a = 0','a = 0']}/>
  if(k==='scope'||k==='example'){
    const calc=k==='example'
    return <Columns labels={['只对 a 平方','对 3a 整体平方']} answers={calc?['3 × (−5)² = 75','(3 × (−5))² = 225']:['3 × a²','(3a)²']} sub={calc?['先算 25，再乘 3','先算 −15，再平方']:['系数为 3','展开后的系数为 9']} active={0}/>
  }
  if(k==='ten'||k==='negative'){
    const last=k==='ten'
    return <Columns labels={['正确的计算','错误的计算']} answers={last?['12 + 2 = 14','12 − 2 = 10']:['3 × 4 + 2 = 14','3 × (−4) + 2 = −10']} sub={last?['减去负二','误当成减去正二']:['负二的平方是 4','误将 (−2)² 写成 −2²']} active={0}/>
  }
  if(['square','plus','answer'].includes(k)){
    const result=k==='answer'
    return <><T y={324} s={56} c={mute}>3 × (−2)² − (−2)</T>
      <T y={474} s={83} c={green}>{k==='square'?'3 × 4 − (−2)':result?'12 + 2 = '+substitute(-2):'12 − (−2) = 12 + 2'}</T>
      <T y={592} s={42} c={blue}>{k==='square'?'先处理括号外的指数':result?'检验　14 − 2 = 12':'两个负号，作用不同'}</T></>
  }
  if(['replace','wrap','question'].includes(k)){
    if(k==='wrap')return <><T y={327} s={55}>a = −5</T><T y={510} s={101} c={green}>
      <tspan opacity={ease(p)}>(</tspan>−5<tspan opacity={ease(p)}>)</tspan></T></>
    return <><T y={330} c={green} s={56}>{k==='question'?'a = −2':'a 为负数'}</T><T y={527} s={111}>3a² − a</T></>
  }
  const value=k==='actual'?'−2':'−5'
  const replace=(x,t)=><g><Rect x={x-125} y={328} w={250} h={165} c={t>=.5?green:pale}/>
    <T x={x} y={438} s={84} c={t>=.5?paper:ink}>{t>=.5?'('+value+')':'a'}</T>
    <L x={x-115} X={x-115+230*ease(t)} y={514} Y={514} w={7} c={green}/></g>
  return <><T y={275} c={mute} s={44}>a = {value}</T>
    <T x={395} y={438} s={83} c={blue}>3 ×</T>
    {replace(647,k==='minus'?1:2*p)}
    <T x={802} y={364} s={56} c={blue}>2</T>
    <T x={927} y={438} s={85} c={orange}>−</T>
    {replace(1145,k==='minus'?p:2*p-1)}
    <T y={603} s={40} c={k==='minus'?orange:blue}>{k==='minus'?'中间的减号来自原式':k==='base'?'系数和指数都留在原位':'两处字母都要替换'}</T></>
}

export function Monomial({k,p}){
  if(k==='examples')return <Columns labels={['数与字母相乘','单独一个数','单独一个字母']} answers={['−4x³y','−7','x']}/>
  if(k==='constant')return <Columns labels={['单独一个非零数','没有字母']} answers={['−7','次数为 0']} active={1}/>
  if(k==='question')return <><T y={322} s={44} c={green}>求下面单项式的次数</T><T y={501} s={115}>−5x²y³</T></>
  const sample=['start','sum','split','hidden'].includes(k)
  const a=sample?3:2,b=sample?1:3
  const changed=k==='seven'&&p>=.5
  const coef=sample?'−4':changed?'−7':'−5'
  const split=k==='split'||k==='coef',showSum=['count','sum','seven','hidden','same','error'].includes(k)
  const shift=split?ease(p)*100:0
  const x=584-shift,X=795+shift,Y=975+shift
  const hidden=k==='hidden'||k==='sum'
  return <>
    <T y={285} s={40} c={mute}>{k==='error'?'两个指数都需要计算':split?'先辨认数字因数':k==='seven'?'只改变左侧蓝色的系数':'蓝色标系数　　绿色标指数'}</T>
    <T x={x} y={455} s={114} c={blue}>{coef}</T>
    <T x={X-30} y={455} s={115}>x</T>
    <T x={X+32} y={379} s={68} c={green}>{a}</T>
    <T x={Y-30} y={455} s={115}>y</T>
    {(!sample||hidden)&&<T x={Y+32} y={379} s={68} c={green} opacity={hidden?ease(p):1}>{b}</T>}
    {split?<><Bracket a={x-110} b={x+110} y={510} c={blue} text="系数"/><Bracket a={X-90} b={Y+74} y={510} text="字母部分"/></>:
      showSum?<><L x={X+10} X={X+53} y={397} Y={397} c={green}/><L x={Y+10} X={Y+53} y={397} Y={397} c={green}/>
        <T y={594} c={green} s={58} opacity={['seven','error'].includes(k)?1:ease(p)}>次数　{a} + {b} = {degree([a,b])}</T></>:
        k==='letters'&&[X,Y].map((x,j)=><g key={j} opacity={ease(p*2-j)}>
          <circle cx={x+32} cy={354} r={46} fill="none" stroke={green} strokeWidth={5}/>
          <T x={x} y={586} s={36} c={green}>指数 {j?b:a}</T></g>)}
  </>
}

export function Polynomial({k,p}){
  if(k==='intro'||k==='question')return <><T y={306} c={green} s={45}>{k==='intro'?'观察各项的次数':'先在心里分项'}</T><T y={502} s={104}>{k==='intro'?'4x² + 3x − 7':'2a³ − 4ab + 6'}</T></>
  if(k==='sequence')return <Columns labels={['第一步','第二步']} answers={['逐项求次数','选出最大值']} sub={['先检查有没有同类项','只讨论化简后非零的多项式']} active={0}/>
  if(['inspect','cancel','reduced'].includes(k)){
    const t=k==='reduced'?ease(p*2-1):0
    const fade=k==='reduced'?ease(2*p):0
    const strike=k==='reduced'?1:k==='cancel'?ease(p):0
    return <><T y={292} s={49} c={mute}>2a³ − 2a³ + a²</T>
      <g opacity={1-fade}><T y={472} x={650} s={83} c={orange}>2a³ − 2a³</T>
        <T y={472} x={951} s={79}>+</T>
        {strike>0&&<L x={422} X={422+450*strike} y={442} Y={442} c={orange} w={9}/>}
      </g>
      <T y={472} x={lerp(1115,800,t)} s={87} c={green}>a²</T>
      <T y={601} c={green} s={47}>{t>.9?'剩余项的次数为 2':k==='inspect'?'系数 2 与 −2 互为相反数':'两个三次项的和是 0'}</T></>
  }
  const demo=['terms','constant','degrees','maximum'].includes(k)
  if(!demo&&!['all','a','ab','six','result'].includes(k)) throw Error('Unknown polynomial scene '+k)
  const names=demo?['4x²','+ 3x','− 7']:['2a³','− 4ab','+ 6']
  const powers=demo?[[2],[1],[]]:[[3],[1,1],[]]
  const selected={constant:2,maximum:0,a:0,ab:1,six:2,result:0}[k]
  const upto={degrees:2,maximum:2,a:0,ab:1,six:2,result:2}[k]??-1
  const max=k==='maximum'||k==='result'
  const gap=lerp(281,412,ease(p))
  return <>
    <T y={294} s={57}>{demo?'4x² + 3x − 7':'2a³ − 4ab + 6'}</T>
    {names.map((name,i)=>{
      const x=800+(i-1)*gap,active=selected===i
      return <g key={i}>
        <Rect x={x-(gap-16)/2} y={340} w={gap-16} h={187} c={active?green:pale}/>
        <T x={x} y={422} s={61} c={active?paper:ink}>{name}</T>
        <T x={x} y={490} s={36} c={active?paper:green}>{i<=upto?'次数　'+degree(powers[i]):k==='constant'&&i===2?'常数项':'第'+['一','二','三'][i]+'项'}</T>
      </g>
    })}
    <T y={612} c={max?green:mute} s={41}>{max?'最大值为 '+polynomial(powers):k==='ab'?'a 和 b 各贡献 1 次':'符号随项一起保留'}</T>
  </>
}
