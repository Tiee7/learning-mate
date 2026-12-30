import React from 'react'
import {T,L,Rect,ink,paper,mute,green,pale,blue,orange,Columns} from '../B01/ui.jsx'
import {ease,lerp,power,quotient} from './time.mjs'
const frac=(x,top,bottom,c=blue)=><g><L x={x-54} X={x+54} y={438} Y={438} c={c} w={6}/><T x={x} y={401} s={74} c={c}>{top}</T><T x={x} y={533} s={74} c={c}>{bottom}</T></g>
export function Division({k,p}){
  if(k==='intro'||k==='portion'){
    const cake=k==='portion',cells=cake?3:8,dx=cake?330:154,start=800-cells*dx/2
    return <>
      <T y={288} c={mute} s={40}>{cake?'把整块蛋糕分成大小相等的三小块':'先把每个单位分成两半'}</T>
      {Array.from({length:cells},(_,i)=><g key={i}>
        <Rect x={start+i*dx+3} y={360} w={dx-6} h={119} c={i<Math.ceil(p*cells)?(cake?i<2:i%2===0)?green:blue:pale}/>
        <T x={start+(i+.5)*dx} y={437} s={48} c={i<Math.ceil(p*cells)?paper:mute}>{cake?'1/3':'1/2'}</T></g>)}
      {Array.from({length:cake?2:4},(_,i)=>{
        const x=start+i*2*dx,w=cake&&i?dx:2*dx
        return <g key={i}><L x={x+8} X={x+w-8} y={507} Y={507} c={ink}/>
          <T x={x+w/2} y={580} s={43}>{cake?(i?'半份':'1 份'):'1 个单位'}</T></g>})}
    </>
  }
  if(k==='cake')return <><T x={1108} y={357} c={mute}>一整块　÷　每份用量</T><T x={1108} y={510} s={68}>1 ÷ (2/3)</T></>
  if(k==='rule')return <><T y={312} c={mute}>除数 b 不能为 0</T><T x={435} y={459} s={76}>a ÷ b</T>
    <g opacity={ease(p)}><T x={787} y={459} s={79}>=</T><T x={1070} y={459} s={76}>a ×</T>{frac(1260,'1','b')}</g>
    <T y={620} c={green}>b × (1/b) = 1</T></>
  if(k==='flip'||k==='invert'){
    const neg=k==='invert',s=ease(p),x=neg?1190:1130,offset=Math.sin(s*Math.PI)*92
    return <><T y={296} c={mute}>{neg?'除数和倒数都是负数':'将 2 和 3 的位置交换，得到倒数'}</T>
      {neg&&<><T x={226} y={462} s={62}>−6 ÷</T><T x={418} y={463} s={63}>(−</T><T x={622} y={463} s={63}>)</T>
        <T x={911} y={462} s={57}>−6 ×</T><T x={1044} y={463} s={63}>(−</T><T x={1358} y={463} s={63}>)</T></>}
      {frac(neg?520:470,2,3)}<T x={neg?747:800} y={460} c={green} s={68}>{neg&&s===1?'=':'→'}</T>
      {(s<.08||s>.92)&&<L x={x-54} X={x+54} y={438} Y={438} c={green} w={6}/>}
      <T x={x+offset} y={lerp(401,533,s)} s={74} c={green}>2</T><T x={x-offset} y={lerp(533,401,s)} s={74} c={green}>3</T>
      {s===1&&<T y={615} c={mute}>{neg?'原除数　×　倒数　=　1':'2/3 × 3/2 = 1'}</T>}
    </>
  }
  if(k==='sign')return <Columns labels={['同号相除','异号相除']} answers={['商为正','商为负']} sub={['(−6) ÷ (−2) = 3','(−6) ÷ 2 = −3']}/>
  if(k==='zero'||k==='invalid')return <Columns labels={['被除数是零','除数是零']} answers={['0 ÷ 5 = 0','5 ÷ 0 无意义']} sub={['因为 5 × 0 = 0','0 没有倒数']} active={k==='zero'?0:1}/>
  if(k==='question'||k==='solve')return <><T y={434} s={94}>−6 ÷ (−2/3) = ？</T><T y={566} s={40} c={mute}>先确定除数的倒数</T></>
  const [h,f]=({
    greater:['1 × (3/2) = 1.5','1.5 > 1　　这里的被除数大于 0'],
    negative:['−2 × (3/2) = −3','被除数为负时，结果反而更小'],
    positive:['(−6) × (−3/2)','负 × 负 = 正'],
    reduce:['6 × (3/2)','(6 ÷ 2) × 3 = 3 × 3'],
    answer:['−6 ÷ (−2/3) = '+quotient(-6,-2/3),'商 × 除数 = 被除数']
  })[k]
  return <><T y={408} s={83}>{h}</T><T y={558} opacity={ease(p*1.6)} s={52} c={green}>{f}</T></>
}
export function Power({k,p}){
  if(k==='priority')return <Columns labels={['第一步','第二步','第三步']} answers={['乘方','乘除','加减']} active={Math.min(2,Math.floor(p*3))}/>
  if(k==='sum')return <><T y={360} s={76}>−9 + 9</T>
    <T x={lerp(405,717,ease(p))} y={531} c={blue} s={68}>−9</T><T x={lerp(1195,883,ease(p))} y={531} c={green} s={68}>+9</T>
    {p===1&&<T y={621} s={56} c={orange}>= 0</T>}</>
  const exercise=['question','split','term1','out1','term2','out2'].includes(k)
  const v=exercise?3:2,groupedFirst=!exercise
  const focus=['left','leftResult','term1','out1'].includes(k)?0:['right','rightResult','term2','out2'].includes(k)?1:-1
  const bare=k==='question'||k==='compare'||k==='split'
  return <>
    {exercise&&<T x={800} y={439} s={76}>+</T>}
    {[0,1].map(i=>{
      const x=i?1150:450,br=groupedFirst?!i:!!i
      const active=!bare&&(focus===i||focus===-1||focus===1&&i===0)
      const show=['final','rightResult','out2'].includes(k)||(!i&&['leftResult','right','out1','term2'].includes(k))
      const color=br?blue:green
      const tx=x+(br?-16:16),w=br?208:78
      return <g key={i}>
        <Rect x={x-289} y={260} w={578} h={355} c={focus===i?'#e0eee9':'#efeee7'}/>
        <T x={x} y={323} s={36} c={mute}>{active?'底数是 '+(br?'−':'')+v:br?'带括号':'不带括号'}</T>
        {active&&<Rect x={tx-w/2} y={355} w={w} h={117} c={color}/>}
        <T x={tx} y={444} s={82} c={active?paper:ink}>{br?'(−'+v+')':v}</T>
        {!br&&<T x={tx-82} y={444} s={82}>−</T>}
        <T x={tx+w/2+30} y={380} s={50} c={orange}>2</T>
        {active&&<L x={tx-w/2} X={tx-w/2+w*ease(p)} y={490} Y={490} c={color}/>}
        {active&&<T x={x} y={562} s={42} c={color}>{(br?'(−'+v+') × (−'+v+')':'−('+v+' × '+v+')')+(show?' = '+String(power(v,br)).replace('-','−'):'')}</T>}
      </g>})}
  </>
}
