import React from 'react'
import {AbsoluteFill,Composition,Img,registerRoot,staticFile,useCurrentFrame} from 'remotion'
import Panel from './Panels'
import model from './model.cjs'
import './film.css'
const {lessons,sceneAt,reading,fps,seconds}=model
function Film({i}){
  const f=useCurrentFrame()
  const lesson=lessons[i]
  const {phase,state:s,t,progress}=sceneAt(i,f)
  const [label,value,info]=reading(i,s)
  const intro=phase==='intro',demo=phase==='demo',answer=phase==='answer'
  const fromStart=intro?t:demo?t-4:answer?t-21:t-16
  const amount=Math.pow(1-Math.min(1,fromStart/.38),3)
  const art=<Img src={staticFile('art/'+lesson.art+'.png')} alt="" className="illustration"/>
  return <AbsoluteFill className="film">
    <header><div><strong>地理研习室</strong>　/　七下　0{i+1}　{lesson.title}</div>
      <div className="phase">{intro?'观察情境':demo?'读图探究':answer?'核对答案':'独立作答'}</div>
    </header>
    {(intro||demo)?<main className={intro?'opening':'lab'}>
      {intro?<section className="picture">{art}<small>AI 情境插画</small></section>:<Panel i={i} s={s} t={t}/>}
      <article style={{transform:'translateY('+amount*18+'px)'}}>
        {intro?<><div className="kicker">想一想</div><h1>{lesson.title2}</h1><div className="dash"/><p>{lesson.look}</p></>:
          <><div className="kicker">{label}</div><h2>{value}</h2><div className="dash"/><p>{info}</p></>}
      </article>
    </main>:<main className="review">
      <div className="examine">
        <div className="kicker">{answer?'参考答案　'+'ABCD'[lesson.key]:'想一想　'+Math.ceil(21-t)+' 秒'}</div>
        <h2>{lesson.prompt}</h2>
        <div className="grid">{lesson.options.map((option,n)=>
          <div key={n} className={answer&&n===lesson.key?'option yes':'option'}><b>{'ABCD'[n]}</b>{option}</div>)}</div>
        <p className="reason">{answer?lesson.why:'先找证据，再判断哪一项最合理。'}</p>
      </div>
    </main>}
    <footer><span>R01　·　无声视觉预览</span><span>{answer?'下一课　'+lesson.next:lesson.tag}</span></footer>
    <div className="progress" style={{width:progress*100+'%'}}/>
  </AbsoluteFill>
}
function Root(){return <>{lessons.map((item,i)=><Composition id={'R01-0'+(i+1)} key={i} component={Film}
  width={1280} height={720} fps={fps} durationInFrames={fps*seconds} defaultProps={{i}}/>)}</>}
registerRoot(Root)
