import React from 'react'
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame} from 'remotion'
import {Reading,Mirror,Distance} from './axis.jsx'
import {Classify} from './classify.jsx'
import {Water} from './water.jsx'
import {L,Rect,T,ink,green,orange,pale,paper,mute} from './ui.jsx'
import {topics,fps} from './plan.mjs'
import {at,size} from './time.mjs'
function Lesson(data){
  const state=at(data,useCurrentFrame())
  const {n,k,title,formula,line,seconds}=state
  const Demo=[null,Water,Classify,Reading,Mirror,Distance][n]
  return <AbsoluteFill style={{backgroundColor:paper}}>
    <svg width="100%" height="100%" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">
      <Rect x={0} y={0} w={21} h={790} c={green} r={0}/>
      <T x={80} y={70} anchor="start" s={30} c={green}>云先生课堂　 /　 七上数学</T>
      <T x={802} y={70} s={31} c={mute}>{topics[n]}</T>
      <T x={1522} y={70} anchor="end" s={31} c={green}>{data.ep}</T>
      <L x={80} X={1522} y={102} Y={102} c="#afc9c1" w={2}/>
      <T x={80} y={199} anchor="start" s={title.length>20?58:64} serif>{title}</T>
      {k==='next'?<>
        <T y={361} s={40} c={green}>下 一 课</T>
        <T y={522} s={92} c={ink}>{['','0　　 6/3','−5/2','a　　 →　　 −a'][n]}</T>
      </>:<Demo {...state}/>}
      <Rect x={76} y={663} w={1452} h={101} c={pale}/>
      <T y={731} s={formula.length>26?39:46} c={green}>{formula}</T>
      <Rect x={0} y={790} w={1600} h={110} c={ink} r={0}/>
      {seconds>0?<><Rect x={0} y={788} w={1600*seconds/5} h={9} c="#f4b450" r={0}/>
        <T y={862} c={paper} s={43}>独立作答　{Math.ceil(seconds)} 秒</T></>:
        <T y={861} c={paper} s={43} w={500}>{line}</T>}
    </svg>
  </AbsoluteFill>
}
registerRoot(()=> <Composition id="B01" width={1600} height={900} fps={fps} durationInFrames={1}
  component={Lesson} calculateMetadata={({props})=>({durationInFrames:size(props)})}/>)
