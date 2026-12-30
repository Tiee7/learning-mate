import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {scenes,sample,beat} from './cues.mjs';
import {Diagram} from './diagrams.jsx';
import './science.css';

// 'images' is only needed for the self-contained, offline Player.
export function Visual({id,images}){
  const frame=useCurrentFrame();
  const {width,height}=useVideoConfig();
  const scene=scenes.find(s=>s.id===id);
  const snap=sample(scene,frame);
  const {now,i,mix}=snap;
  const title=scene.title;
  const multiline=now.note.length>(height>width?15:12)&&now.lines.length>1;
  return <AbsoluteFill className={'cv '+(height>width?'tall':'wide')} data-scene={id} data-stop={i} data-frame={frame} lang="zh-CN">
    <div className="cv-head"><span>化学　/　{scene.reference}</span><span>CH {id}</span></div>
    <div className="cv-title">{scene.lines.map(line=><span key={line}>{line}</span>)}</div>
    <div className="cv-panel" role="img" aria-label={now.read?[now.read.headline,now.read.trace].join('。'):title+' '+scene.stops[0].note}>
      <Diagram {...snap} images={images} scene={scene}/>
    </div>
    <div className="cv-discuss">
      <div className="cv-steps">
        <span>第 {i+1} 步</span>
        {scene.stops.map((stop,k)=><div key={k}>
          <i style={{width:Math.min(100,Math.max(0,100*(frame+1-stop.frame)/beat))+'%'}}/>
        </div>)}
      </div>
      <div className="cv-note" style={{transform:'translateY('+(1-mix)*9+'px)'}}>{multiline?now.lines.map((part,k)=><span key={k}>{part}</span>):now.note}</div>
    </div>
    <div className="cv-limit">{scene.limit}</div>
  </AbsoluteFill>;
}
