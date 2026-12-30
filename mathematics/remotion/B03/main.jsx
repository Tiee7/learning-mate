import React from 'react'
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,Img,staticFile} from 'remotion'
import {T,L,Rect,ink,paper,mute,green,pale,blue} from '../B01/ui.jsx'
import {Division,Power} from './arithmetic.jsx'
import {Decimal,Precision,Radix} from './digits.jsx'
import {topics,fps} from './plan.mjs'
import {at,size} from './time.mjs'
function Lesson(data){
  const state=at(data,useCurrentFrame())
  const {n,k,title,formula,wait,line}=state
  const Demo={11:Division,12:Power,13:Decimal,14:Precision,15:Radix}[n]
  const bike=k==='next'&&n===15
  const photo=k==='cake'||bike
  return <AbsoluteFill style={{backgroundColor:paper}}>
    {photo&&<div style={{position:'absolute',top:223,left:100,width:616,height:410,overflow:'hidden',borderRadius:16}}>
      <Img src={staticFile('window.png')} style={{height:'100%',position:'absolute',left:bike?-615:0}}/></div>}
    <svg width="100%" height="100%" style={{position:'relative'}} viewBox="0 0 1600 900">
      <Rect x={0} y={0} w={21} h={790} c={green} r={0}/>
      <T x={80} y={70} anchor="start" s={30} c={green}>云先生课堂　 /　 七上数学</T>
      <T x={802} y={70} s={31} c={mute}>{topics[n]}</T>
      <T x={1522} y={70} anchor="end" s={31} c={green}>{data.ep}</T>
      <L x={80} X={1522} y={102} Y={102} c="#afc9c1" w={2}/>
      <T x={80} y={193} anchor="start" s={title.length>19?54:61} serif>{k==='next'?'下一课　':''}{title}</T>
      {k==='next'?<><T y={360} x={bike?1110:800} s={42} c={green}>{['指数 2 管哪一部分？','写成 a × 10ⁿ 的形式','同一个数，为什么要保留末尾的零？','不用数字 4，怎样表示四？','首小时 8 元，此后每小时 3 元'][n-11]}</T>
        <T y={524} x={bike?1110:800} s={bike?50:85}>{['−2²　与　(−2)²','5 600 000','4.0　与　4','0　1　2　3　？','租 n 个整小时，要付多少元？'][n-11]}</T></>:<Demo {...state}/>}
      <Rect x={76} y={663} w={1452} h={101} c={pale}/>
      <T y={731} s={formula.length>26?39:46} c={green}>{formula}</T>
      <Rect x={0} y={790} w={1600} h={110} c={ink} r={0}/>
      {wait>0?<><Rect x={0} y={788} w={1600*wait/(n===14?3:5)} h={9} c="#f4b450" r={0}/>
        <T y={862} c={paper} s={43}>独立作答　{Math.ceil(wait)} 秒</T></>:
        <T y={861} c={paper} s={43} w={500}>{line}</T>}
    </svg>
  </AbsoluteFill>
}
registerRoot(()=> <Composition id="B03" width={1600} height={900} fps={fps} durationInFrames={1}
  component={Lesson} calculateMetadata={({props})=>({durationInFrames:size(props)})}/>)
