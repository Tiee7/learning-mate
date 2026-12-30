import React, {useState,useRef,useEffect} from "react";
import {createRoot} from "react-dom/client";
import {Player} from "@remotion/player";
import {Lesson, decisions, fps, durationInFrames, cardFrames} from "./scenes.jsx";

function Rehearse() {
  const [topic,setTopic]=useState(0);
  const ref=useRef(null);
  const [portrait,setPortrait]=useState(()=>window.innerWidth<690);
  useEffect(()=>{
    const resize=()=>setPortrait(window.innerWidth<690);
    window.addEventListener("resize",resize);
    return ()=>window.removeEventListener("resize",resize);
  },[]);
  const lesson=decisions[topic];
  return <>
    <nav aria-label="按课选择">{decisions.map((entry,i)=>
      <button key={entry.code} aria-pressed={i===topic} onClick={()=>setTopic(i)}>{entry.name}</button>)}</nav>
    <Player ref={ref} key={topic} component={Lesson} inputProps={{topic}} fps={fps} durationInFrames={durationInFrames}
      compositionWidth={portrait?900:1920} compositionHeight={portrait?1350:1080} controls initiallyMuted numberOfSharedAudioTags={0} style={{width:"100%"}}/>
    <nav aria-label="定位演示">{lesson.cases.map((q,i)=>
      <button key={q.question} onClick={()=>{ref.current.pause();ref.current.seekTo(i*cardFrames+5*fps);}}>
        看第 {i+1} 处依据</button>)}</nav>
    <details><summary>文字版</summary><ol>{lesson.cases.map(q=>
      <li key={q.question}><b>{q.question}</b><br/>{q.before}<mark>{q.evidence}</mark>{q.after}<br/>{q.reason}</li>)}</ol></details>
  </>;
}
createRoot(document.getElementById("root")).render(<Rehearse/>);
