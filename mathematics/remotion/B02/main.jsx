import React from 'react'
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,Img,staticFile} from 'remotion'
import {T,L,Rect,ink,paper,mute,green,pale} from '../B01/ui.jsx'
import {NumberLine} from './line.jsx'
import {Numbers,Temperature,Multiply} from './panels.jsx'
import {topics,fps} from './plan.mjs'
import {at,size} from './time.mjs'
function Lesson(data){
  const state=at(data,useCurrentFrame())
  const {n,k,title,formula,wait,line}=state
  const Demo={6:NumberLine,7:NumberLine,8:Numbers,9:Temperature,10:Multiply}[n]
  const winter=k==='winter'||(k==='next'&&n===8)
  return <AbsoluteFill style={{backgroundColor:paper}}>
    {winter&&<Img src={staticFile('winter.png')} style={{position:'absolute',top:227,left:188,width:1224,height:408}}/>}
    <svg width="100%" height="100%" style={{position:'relative'}} viewBox="0 0 1600 900">
      <Rect x={0} y={0} w={21} h={790} c={green} r={0}/>
      <T x={80} y={70} anchor="start" s={30} c={green}>云先生课堂　 /　 七上数学</T>
      <T x={802} y={70} s={31} c={mute}>{topics[n]}</T>
      <T x={1522} y={70} anchor="end" s={31} c={green}>{data.ep}</T>
      <L x={80} X={1522} y={102} Y={102} c="#afc9c1" w={2}/>
      <T x={80} y={193} anchor="start" s={title.length>19?56:62} serif>{k==='next'?'下一课　':''}{title}</T>
      {!winter&&(k==='next'?
        <><T y={346} s={40} c={green}>{['从负数出发，转身往右','换位时，符号要跟着走','','先查零，还是先数负因数？','4 除以一个正的真分数，商会怎样？'][n-6]}</T>
        <T y={524} s={88}>{['−8 + 5','−17 + 8 + 17 + 2','','(−2) × (−3) × (−4)','4 ÷ (1/2)'][n-6]}</T></>:<Demo {...state}/>)}
      <Rect x={76} y={663} w={1452} h={101} c={pale}/>
      <T y={731} s={formula.length>26?39:46} c={green}>{formula}</T>
      <Rect x={0} y={790} w={1600} h={110} c={ink} r={0}/>
      {wait>0?<><Rect x={0} y={788} w={1600*wait/(n===6?3:5)} h={9} c="#f4b450" r={0}/>
        <T y={862} c={paper} s={43}>独立作答　{Math.ceil(wait)} 秒</T></>:
        <T y={861} c={paper} s={43} w={500}>{line}</T>}
    </svg>
  </AbsoluteFill>
}
registerRoot(()=> <Composition id="B02" width={1600} height={900} fps={fps} durationInFrames={1}
  component={Lesson} calculateMetadata={({props})=>({durationInFrames:size(props)})}/>)
