import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Board} from './Board.jsx';
import {lessons,hold,fps,atFrame,liveReading} from './models.mjs';
import observations from './assets/observations.png';
import helium from './assets/helium.png';
import './preview.css';

const media=window.matchMedia('(max-width: 760px)');
function Preview(){
  const [lesson,select]=useState(lessons[0]);
  const [tall,resize]=useState(media.matches);
  const [frame,seek]=useState(0);
  const [manual,custom]=useState(null);
  const [playing,play]=useState(false);
  const [choice,answer]=useState(null);
  const {step,params}=atFrame(lesson,frame);
  const current=manual??params;
  const input=!current||current.compare?lesson.steps[0]:current;
  const c=lesson.control;
  const [question,a,b,correct,wrong,reason]=lesson.quiz;
  useEffect(()=>{
    const onResize=()=>resize(media.matches);
    media.addEventListener('change',onResize);
    return ()=>media.removeEventListener('change',onResize);
  },[]);
  useEffect(()=>{
    if(!playing)return;
    const from=performance.now(),start=frame;
    const id=setInterval(()=>{
      const current=start+Math.floor((performance.now()-from)*fps/1000);
      seek(Math.min(lesson.duration-1,current));
      if(current>=lesson.duration-1)play(false);
    },1000/fps);
    return ()=>clearInterval(id);
  },[playing,lesson]);
  function jump(i){
    play(false);custom(null);
    seek(i*hold+(i?fps*3:0));
  }
  function change(p){
    play(false);
    const next={...input,...p};
    const k=lesson.steps.findIndex(s=>s.mode===next.mode&&s.value===next.value);
    seek((k>=0?k+1:Math.min(lesson.steps.length-1,Math.max(1,step)))*hold+3*fps);
    custom(next);
  }
  function reset(next){
    select(next);jump(0);answer(null);
  }
  const text=lesson.steps.length;
  return <main>
    <header><h1>九上化学 <span>／ R02</span></h1><span>无声交互预演</span></header>
    <nav aria-label="切换课次">{lessons.map(l=><button key={l.id} aria-label={l.code+' '+l.title}
      aria-pressed={l===lesson} onClick={()=>reset(l)}>{l.code}</button>)}</nav>
    <h2>{lesson.title}</h2>
    <div className="screen" aria-live={playing?'off':'polite'} aria-atomic="true">
      <Board lesson={lesson} step={step} params={manual??params} images={{observations,helium}} tall={tall}/>
    </div>
    <div className="tools">
      <button id="play" onClick={()=>{
        if(manual||frame===lesson.duration-1){custom(null);seek(0)}
        play(!playing);
      }}>{playing?'暂停':(manual||frame===lesson.duration-1)?'重播':'播放'}</button>
      <button id="prev" disabled={!step} onClick={()=>jump(step-1)}>上页</button>
      <span>{manual?'手动':(step+1)+' / '+(text+1)}</span>
      <button id="next" disabled={step===text} onClick={()=>jump(step+1)}>下页</button>
      <button id="reset" onClick={()=>reset(lesson)}>重置</button>
    </div>
    <div className="practice">
      <section className="experiment">
        <h3>试一试</h3>
        {c.choices?<fieldset><legend>{c.label}</legend><div className="choices">
          {c.choices.map((label,i)=><button key={label} aria-pressed={!!current&&!current.compare&&input.value===i}
            onClick={()=>change({value:i})}>{label}</button>)}
        </div></fieldset>:<>
          <label htmlFor="variable">{c.label}　<b>{input.value}</b></label>
          <input type="range" id="variable" min={c.min} max={c.max} step={c.step} value={input.value}
            onChange={e=>change({value:e.target.valueAsNumber})}/>
          <div className="ends"><span>{c.min}</span><span>{c.max}</span></div>
          {c.modes&&<div className="choices">{c.modes.map((label,i)=>
            <button key={label} aria-pressed={!!current&&!current.compare&&input.mode===i} onClick={()=>change({mode:i})}>{label}</button>)}</div>}
        </>}
        <p className="reading">{current?liveReading(lesson,current):c.choices?'选择上方记录，对照观察与结论。':'拖动滑块，查看模拟读数。'}</p>
        <button id="compare" aria-pressed={!!current?.compare} onClick={()=>jump(text)}>查看对照</button>
      </section>
      <section className="quiz">
        <h3>检验判断</h3>
        <fieldset><legend>{question}</legend>{[a,b].map((label,k)=>
          <button key={k} aria-pressed={choice===k} onClick={()=>{play(false);answer(k)}}>{label}</button>)}
        </fieldset>
        <p role="status">{choice===null?'请选择一项。':choice===correct?'正确。'+reason:'再试一次。'+wrong}</p>
      </section>
    </div>
    <footer>生成情境图与理想模型仅供读图推理。实验须遵守学校安全规程并由教师指导。</footer>
  </main>;
}
createRoot(document.getElementById('root')).render(<Preview/>);
