import React from 'react'
import {mapX,taskPoints,reflection,crossPoint} from './time.mjs'
import {T,L,Rect,Point,Axis,Bracket,Segment,Columns,ink,blue,mute,green,orange,pale} from './ui.jsx'
const X=v=>mapX(v)
const between=(a,b,c,t=1)=><Segment a={X(a)} b={X(b)} c={c} p={t}/>
const pt=(a,text,c=green,ty=348)=><Point x={X(a)} text={text} c={c} ty={ty}/>
const bar=(a,b,text,c)=><Bracket a={X(a)} b={X(b)} text={text} c={c}/>
export function Reading({k,p}){
  if(['hidden','unclear','basis','sides','unit','quarter','count'].includes(k)){
    const plain=['hidden','unclear'].includes(k),step=236,x=v=>mapX(v,step)
    return <>
      <Axis split={4} hide={plain} unit={step} only01={true}/>
      {plain&&<><Segment a={800} b={x(-.75)} p={p} c={orange}/><Point x={x(-.75)} text="？" c={orange}/></>}
      {k==='sides'?<><T x={479} y={332} c={orange}>负数</T><T x={1121} y={332} c={green}>正数</T></>:null}
      {k==='basis'&&<><Point x={800} text="原点"/>{p>.28&&<T x={1227} y={313} c={blue}>正方向 →</T>}</>}
      {!plain&&(k!=='basis'||p>.62)&&<Bracket a={800} b={x(1)} text="1 个单位"/>}
      {['quarter','count'].includes(k)&&<Segment a={800} b={x(1)} p={k==='quarter'?p:1} c={blue}/>}
      {k==='count'&&<><Segment a={800} b={x(-.75)} p={p} c={orange}/><Point x={x(-.75)} text="−3/4" c={orange}/></>}
    </>
  }
  if(['gaps','four','five'].includes(k)){
    return <>
      <Axis unit={912} origin={344} split={4}/>
      {Array.from({length:4},(_,i)=>{
        const x=344+228*i
        return <g key={i}>
          <Rect x={x+7} y={309} h={79} w={214} c={k==='gaps'||k==='four'&&p*4<=i?'#e4ecee':pale}/>
          {(k==='five'||k==='four'&&p*4>i)&&<T x={x+114} y={362} s={36} c={green}>第 {i+1} 段</T>}
        </g>})}
      {k==='five'&&Array.from({length:5},(_,i)=>p*5>i?<g key={i}>
        <L x={344+228*i} X={344+228*i} y={409} Y={461} c={orange} w={9}/>
        <T x={344+228*i} y={598} c={orange} s={35}>第 {i+1} 条</T></g>:null)}
    </>
  }
  if(['half','fine','fix'].includes(k))return <>
    <Axis split={k==='half'?2:4} alpha={k==='fine'?p:1}/>
    {between(0,-2.5,blue)}{pt(-2.5,'−5/2',blue)}{bar(-2.5,0,'2.5 个单位',blue)}
  </>
  const [a,b]=taskPoints
  const both=['AB','difference','three'].includes(k)
  return <>
    <Axis split={4}/>
    {k==='unitQ'&&<>{between(0,1,green)}{bar(0,1,'4 格',green)}</>}
    {['pointA','showA','pointB','routeB'].includes(k)&&between(0,a,green,k==='pointA'?p:1)}
    {k==='eight'&&between(0,-2,blue,p)}
    {k==='ten'&&<>{between(0,-2,blue)}{between(-2,b,orange,p)}</>}
    {both&&between(b,a,orange,k==='difference'?p:1)}
    {k!=='unitQ'&&pt(a,'A',green)}
    {(both||['pointB','routeB','ten'].includes(k))&&pt(b,'B',blue)}
    {k==='pointB'&&bar(a,0,'7 格',green)}
    {k==='AB'&&bar(b,0,'10 格',blue)}
    {k==='three'&&bar(b,a,'3 格',orange)}
  </>
}
function pair(d,invert=false){
  const [a,b]=reflection(invert?2:-2,1-d/2)
  const show=Math.abs(a)>.45
  if(!d)return pt(0,'a = −a = 0')
  return <>{between(0,a,green)}{between(0,b,blue)}{pt(a,show?'a':'')}{pt(b,show?'−a':'',blue)}</>
}
export function Mirror({k,p}){
  if(k==='choices')return <Columns labels={['a > 0','a < 0','a = 0']} answers={['−a < 0','−a > 0','−a = 0']}/>
  let marks
  switch(k){
    case 'left':marks=pt(-2,'a');break
    case 'flip': marks=<>{pt(-2,'a')}{pt(-2+4*p,p===1?'−a':'',blue,285)}</>;break
    case 'merge': marks=pair(2*(1-p));break
    case 'separate': marks=pair(2*p);break
    case 'zeroPair': marks=pair(0);break
    case 'positive':marks=pair(3,true);break
    case 'negative':marks=pair(3);break
    case 'double':marks=<>{pt(-2,p===1?'−(−a)':'a')}{pt(2,'−a',blue)}{p<1&&<Point x={X(-2*Math.cos(Math.PI*2*p))} y={438+106*Math.abs(Math.sin(Math.PI*2*p))} c={orange}/>}</>;break
    case 'outer':case 'outerEnd':marks=<>{pt(-3,'−3')}{pt(-3+6*p,p===1?'−(−3)':'',blue,291)}{bar(-3,3,'从 −3 翻到 +3',blue)}</>;break
    case 'halfUnit':marks=bar(0,1,'2 格');break
    case 'task':marks=<>{pt(1,'起点')}{bar(1,2,'右移 2 格',blue)}{pt(2,'−a',blue,290)}</>;break
    case 'twoStep':marks=<>{between(1,2,blue,p)}{pt(1+p,p===1?'−a':'',blue)}</>;break
    case 'right':marks=pt(2,'−a = 2',blue);break
    case 'take':case 'takeAgain':case 'bothAnswers':
      marks=<>{pt(2,'−a = 2',blue)}{pt(2-4*p,p===1?k==='take'?'a = −2':k==='takeAgain'?'−(−a) = −2':'a = −(−a)':'',green,297)}{bar(-2,2,'关于 0 对称')}</>;break
    default:marks=pair(2)
  }
  return <><Axis/>{marks}</>
}
export function Distance({k,p}){
  if(['possibilities','dpos','dzero','dneg'].includes(k))return <Columns labels={['d > 0','d = 0','d < 0']} answers={['2 个点','1 个点','0 个点']} sub={['−d 和 d','原点','无解']} active={['dpos','dzero','dneg'].indexOf(k)}/>
  if(['bugOne','ask2','ask3'].includes(k)){
    const active=['bugOne','ask2','ask3'].indexOf(k)
    return <Columns labels={['① 有方向限制','② 去掉方向限制','③ 仍无方向限制'].map((v,i)=>i<=active?v:'第 '+(i+1)+' 问')} answers={['|x| = 7/4','|x| = 7/4','|x| = 0'].map((v,i)=>i<=active?v:'…')} sub={['x < −1，求 x','有几种可能？','有几种可能？'].map((v,i)=>i<=active?v:'')} active={active}/>
  }
  const q=7/4
  const wide=['robot','rightDistance','twoDistances','def','cross','atZero','absNeg','absPos'].includes(k)
  const A=k==='absNeg'?-2.5:k==='atZero'?0:k==='cross'?crossPoint(p):2.5
  let marks
  switch(k){
    case 'robot':marks=<>{bar(0,2.5,'2.5 ？')}{bar(-2.5,0,'2.5 ？',blue)}</>;break
    case 'rightDistance':marks=<>{between(0,2.5,green,p)}{pt(2.5,'+2.5')}{bar(0,2.5,'2.5')}</>;break
    case 'twoDistances':marks=<>{between(0,2.5,green)}{pt(2.5,'+2.5')}{between(0,-2.5,blue,p)}{pt(-2.5,'−2.5',blue)}{bar(-2.5,0,'2.5',blue)}{bar(0,2.5,'2.5')}</>;break
    case 'def':marks=<>{between(2.5,0,green,p)}{pt(2.5,'+2.5')}{bar(0,2.5,'|2.5| = 2.5')}</>;break
    case 'absPos':case 'absNeg':case 'atZero':case 'cross':marks=<>{between(0,A,blue)}{pt(A,'a',blue)}
      <T y={615} c={blue} s={46}>|a| = {Number(Math.abs(A).toFixed(2))}</T></>;break
    case 'bug':case 'bugQ':marks=<>{between(0,1,green)}{bar(0,1,'4 格')}</>;break
    case 'candidates':case 'filter':case 'keep':case 'restore':case 'backZero':{
      const d=k==='backZero'?q*(1-p):q,amp=k==='filter'?1-p:k==='restore'?p:k==='keep'?0:1
      marks=<>{['keep','filter'].includes(k)&&<><L x={X(-1)} X={X(-1)} y={262} Y={388} c={orange} w={4} dash="9 7"/><T x={X(-1)} y={249} s={29} c={orange}>−1</T></>}
        {between(0,-d,blue,k==='candidates'?p:1)}{pt(-d,k==='backZero'?'':'−7/4',blue)}
        <g opacity={amp}>{between(0,d,green,k==='candidates'?p:1)}{pt(d,k==='backZero'?'':'+7/4')}</g>
        {['keep','filter'].includes(k)&&<T y={603} c={orange}>只保留 −1 左边的点</T>}</>;break}
    case 'onlyZero':marks=pt(0,'x = 0');break
    case 'compare':marks=<>{pt(-q,'−7/4',blue,300)}{pt(-1,'−1',orange,355)}</>;break
  }
  return <><Axis split={wide?2:4}/>{marks}</>
}
