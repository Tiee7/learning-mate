import React from 'react'
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,Img,staticFile} from 'remotion'
import {T,L,Rect,ink,paper,mute,green,pale,blue} from '../B01/ui.jsx'
import {Rental,Sticks} from './models.jsx'
import {Substitute,Monomial,Polynomial} from './algebra.jsx'
import {topics,fps} from './plan.mjs'
import {at,size} from './time.mjs'
function Lesson(data){
  const state=at(data,useCurrentFrame())
  const {n,k,title,formula,wait,line}=state
  const Demo={16:Rental,17:Sticks,18:Substitute,19:Monomial,20:Polynomial}[n]
  return <AbsoluteFill style={{backgroundColor:paper}}>
    {k==='bike'&&<Img src={staticFile('canal.png')} style={{position:'absolute',left:182,width:1236,height:412,top:220,borderRadius:16}}/>}
    <svg width="100%" height="100%" style={{position:'relative'}} viewBox="0 0 1600 900">
      <Rect x={0} y={0} w={21} h={790} c={green} r={0}/>
      <T x={80} y={70} anchor="start" s={30} c={green}>云先生课堂　 /　 七上数学</T>
      <T x={802} y={70} s={31} c={mute}>{topics[n]}</T>
      <T x={1522} y={70} anchor="end" s={31} c={green}>{data.ep}</T>
      <L x={80} X={1522} y={102} Y={102} c="#afc9c1" w={2}/>
      <T x={80} y={193} anchor="start" s={title.length>19?54:61} serif>{k==='next'?'下一课　':''}{title}</T>
      {k==='next'?<><T y={350} s={43} c={green}>{['相邻两个正方形，共用一条边','字母换成负数时，怎样保留符号？','系数和次数，分别看哪一部分？','同一项里加指数，各项之间呢？','ab 和 ba 可以合并吗？'][n-16]}</T>
        <T y={512} s={82}>{['4 + 3 + 3 + …','a = −2　　　3a² − a','−5x²y³','2a³ − 4ab + 6','3ab − 5ba'][n-16]}</T></>:k!=='bike'&&<Demo {...state}/>}
      <Rect x={76} y={663} w={1452} h={101} c={pale}/>
      <T y={731} s={formula.length>26?39:46} c={green}>{formula}</T>
      <Rect x={0} y={790} w={1600} h={110} c={ink} r={0}/>
      {wait>0?<><Rect x={0} y={788} w={1600*wait/(n>=19?3:5)} h={9} c="#f4b450" r={0}/>
        <T y={862} c={paper} s={43}>独立作答　{Math.ceil(wait)} 秒</T></>:
        <T y={861} c={paper} s={43} w={500}>{line}</T>}
    </svg>
  </AbsoluteFill>
}
registerRoot(()=> <Composition id="B04" width={1600} height={900} fps={fps} durationInFrames={1}
  component={Lesson} calculateMetadata={({props})=>({durationInFrames:size(props)})}/>)
