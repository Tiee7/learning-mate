import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {Visual} from './Visual.jsx';
import {scenes,formats,fps,sample,settle} from './cues.mjs';
import ice from '../public/ice.png';
import carbon from '../public/carbon.png';
import './preview.css';

const images={ice,carbon};
function Board(){
  const player=useRef(null);
  const [id,choose]=useState('01');
  const [shape,setShape]=useState(()=>matchMedia('(max-width: 829px)').matches?'tall':'wide');
  const scene=scenes.find(s=>s.id===id);
  const {width,height}=formats[shape];
  const [frame,setFrame]=useState(0);
  const [playing,setPlaying]=useState(false);
  const {i,now}=sample(scene,frame);
  useEffect(()=>{
    const target=player.current;
    const bindings={
      frameupdate:({detail})=>setFrame(detail.frame),play:()=>setPlaying(true),
      pause:()=>setPlaying(false),ended:()=>setPlaying(false),
    };
    for(const [name,fn] of Object.entries(bindings))target.addEventListener(name,fn);
    return ()=>{for(const [name,fn] of Object.entries(bindings))target.removeEventListener(name,fn)};
  },[id]);
  function seek(n){
    player.current.pause();
    player.current.seekTo(n);
    setPlaying(false);
    setFrame(n);
  }
  function toggle(){
    if(playing)player.current.pause();
    else{
      if(frame===scene.duration-1)seek(0);
      player.current.play();
    }
  }
  const facts=now.read?.metrics.map(([label,value])=>label+' '+value).join('，').replace(/(\d) g/g,'$1\u00a0g');
  return <main className={'board '+shape}>
    <header><h1>化学 · 观察室</h1><span>无声分步预览</span></header>
    <div className="options">
      <select aria-label="选择主题" value={id} onChange={e=>{seek(0);choose(e.target.value)}}>
        {scenes.map(s=><option value={s.id} key={s.id}>{'CH '+s.id+'　'+s.title}</option>)}
      </select>
      <div className="formats" role="group" aria-label="画幅">
        {['tall','wide'].map(key=>
          <button key={key} aria-pressed={shape===key} onClick={()=>setShape(key)}>
            {key==='wide'?'横屏':'竖屏'}
          </button>)}
      </div>
    </div>
    <section className="stage" aria-label="化学分步演示">
      <Player key={id} component={Visual} ref={player} inputProps={{id,images}}
        numberOfSharedAudioTags={0} compositionWidth={width} compositionHeight={height}
        fps={fps} durationInFrames={scene.duration} controls={false}
        autoPlay={false} style={{width:'100%',aspectRatio:width+'/'+height}}/>
    </section>
    <div className="controls">
      <button type="button" className="play" onClick={toggle}>{playing?'暂停':frame===scene.duration-1?'重播':'播放'}</button>
      <input aria-label="逐帧定位" type="range" min="0" max={scene.duration-1} value={frame}
        onChange={e=>seek(+e.target.value)} aria-valuetext={'第 '+(i+1)+' 步，第 '+(frame+1)+' 帧'}/>
      <output>{((frame+1)/fps).toFixed(1)} 秒</output>
    </div>
    <div className="jumps" role="group" aria-label="选择讲解步骤">
      {scene.stops.map((s,k)=><button key={k} type="button" data-beat={k}
        aria-pressed={k===i} aria-label={'第 '+(k+1)+' 步'} onClick={()=>seek(s.frame+settle)}>{k+1}</button>)}
    </div>
    <section className="transcript" aria-live="polite" aria-atomic="true">
      <h2>{scene.title}</h2>
      <p>第 {i+1} 步　{now.note}</p>
      {facts&&<p>{facts}。</p>}
      {now.read&&<p>{globalThis.chemInvestigations[id].scope}</p>}
      <p>{scene.limit}</p>
    </section>
    <footer>课号对应数字教材，步骤按钮会停在变化后。仅供观察与计数，真实实验请遵循学校安全规范。</footer>
  </main>;
}
createRoot(document.getElementById('root')).render(<Board/>);
