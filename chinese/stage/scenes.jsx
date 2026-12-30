import React from "react";
import {AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import decisions from "../practice/decisions.js";

export {decisions};
export const fps=30;
export const cardFrames=10*fps;
export const durationInFrames=3*cardFrames;

function Example({lesson,index}) {
  const frame=useCurrentFrame();
  const {fps:rate,width}=useVideoConfig();
  const portrait=width<1000;
  const q=lesson.cases[index];
  const phase=(start,end)=>interpolate(frame,[start*rate,end*rate],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const emphasis=phase(3.0,3.45);
  const explain=phase(4.1,4.5);
  const leave=phase(9.7,10);
  const visible=phase(0,.3)*(1-leave);
  const colors=["#ac4228","#235749","#a66a20"];
  const accent=colors[index];
  return <AbsoluteFill data-card={index} style={{background:"#fbfaf3",color:"#153c36",
    fontFamily:'"Noto Sans CJK SC", "PingFang SC",sans-serif',padding:portrait?"52px 44px":"66px 102px",overflow:"hidden"}}>
    <div style={{display:"flex",alignItems:"center",gap:26,borderBottom:"2px solid #cad7ce",paddingBottom:25,fontSize:32}}>
      <strong style={{color:accent}}>{lesson.code}</strong><span>{lesson.name}</span>
      <span style={{marginLeft:"auto"}}>语境 {index+1} / 3</span>
    </div>
    <div data-content="" style={{opacity:visible,transform:"translateY("+((1-visible)*12)+"px)"}}>
      <h2 style={{fontSize:portrait?48:54,margin:portrait?"36px 0 30px":"56px 0 34px",lineHeight:1.4}}>{q.question}</h2>
      <div style={{padding:portrait?"25px 30px":"38px 44px",borderLeft:"10px solid "+accent,background:"#efece0",fontFamily:'"Noto Serif CJK SC",serif',fontSize:portrait?52:65,fontWeight:600,lineHeight:1.65,textWrap:"balance"}}>
        {q.before}<span data-evidence="" style={{backgroundImage:"linear-gradient(transparent 55%,#f6d582 55%)",
          backgroundSize:emphasis*100+"% 100%",backgroundRepeat:"no-repeat"}}>{q.evidence}</span>{q.after}
      </div>
      <div style={{color:accent,marginTop:46,fontSize:40,fontWeight:700,opacity:explain}}>{q.options[q.key]}</div>
      <p style={{fontSize:portrait?39:41,lineHeight:1.55,margin:"12px 0 0",opacity:explain}}>{q.reason}</p>
    </div>
    <div style={{position:"absolute",bottom:portrait?154:46,left:portrait?44:102,right:portrait?44:102,height:6,background:"#d9e2dc"}}>
      <div style={{height:"100%",width:phase(0,10)*100+"%",background:accent}}/>
    </div>
  </AbsoluteFill>;
}

// Three self-contained literacy demonstrations. No recorded speech or timed subtitles.
export function Lesson({topic}) {
  const lesson=decisions[topic];
  return <AbsoluteFill style={{background:"#fbfaf3"}}>
    {lesson.cases.map((q,index)=><Sequence key={q.question} from={index*cardFrames} durationInFrames={cardFrames}>
      <Example lesson={lesson} index={index}/>
    </Sequence>)}
  </AbsoluteFill>;
}
