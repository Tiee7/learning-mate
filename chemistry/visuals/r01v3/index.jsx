import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig,Composition,registerRoot} from 'remotion';
import {motion,formats} from '../src/cues.mjs';
import {Model} from './models.jsx';

import {programmes,rate} from './program.mjs';
import data from '../output/r01v3/timeline.json';
import '../r01/show.css';
import './layout.css';

const ease=n=>{const p=Math.max(0,Math.min(1,n));return p*p*(3-2*p)};
function Quiz({item,prog,t,card}){
  const [start,end]=item.gap;
  const solving=t>=start&&t<end;
  const reveal=t>=end;
  const pointer=t<start?prog.focus.findLastIndex(from=>t>=from):-1;
  const remain=Math.min(Math.round(item.gap[2]),Math.ceil(end-t));
  return <section className="quiz">
    <div className="rubric">{card[2]}　 /　单项选择</div>
    <div className="prompt">{card[3]}</div>
    <div className="choices">{prog.options.map((label,i)=>
      <div key={label} className={reveal&&prog.answer===i?'answer':pointer===i?'saying':''}>
      <b>{'ABCD'[i]}</b>{label}</div>)}</div>
    <aside className={reveal?'solved':''}>
      {reveal?'答案　'+'ABCD'[prog.answer]:solving?'还剩 '+remain+' 秒':'先独立判断'}</aside>
    <div className="hint">{prog.hint}</div>
    {solving&&<div className="time" style={{width:(end-t)/(end-start)*1144}}/>}
  </section>;
}

function Lesson({id}){
  const item=data[id],prog=programmes[id];
  const f=useCurrentFrame(),{fps,durationInFrames}=useVideoConfig(),t=f/fps;
  const [start,kind,category,heading,...rows]=prog.cards.findLast(c=>t>=c[0]);
  const card=prog.cards.findLast(c=>t>=c[0]);
  const index=rows.findLastIndex(([at])=>t>=at);
  const caption=item.caps.findLast(([from])=>t>=from)?.[1]||'';
  const elapsed=t-start;
  const ramp=ease(elapsed*fps/(motion/3));
  return <AbsoluteFill className="episode" lang="zh-CN">
    <div className="mast">
      <span>云先生课堂　<span>九上化学</span></span>
      <span>{prog.unit}　　 {id}　{prog.name}</span>
    </div>
    {kind==='quiz'?<Quiz item={item} prog={prog} t={t} card={card}/>:<>
      <div className="picture"><Model {...{kind,t,start,rows}}/></div>
      <div className="story" style={{transform:'translateY('+((1-ramp)*12)+'px)'}}>
        <div className="rubric">{category}</div>
        <div className="headline" style={{fontSize:heading.length>11?48:53}}>{heading}</div>
        <div className="list">
          {rows.map(([at,txt],i)=><div key={i} className={index===i?'selected':''}
              style={{opacity:t<at?0:1,transform:'translateX('+((1-ease((t-at)*5))*11)+'px)'}}>
              <em>{'0'+(i+1)}</em>{txt}
          </div>)}
        </div>
      </div>
    </>}
    {(id==='04'&&t<153.36||id==='05'&&t>=27&&t<97)&&<span className="caution">教师指导下学习　请勿自行操作</span>}
    <div className="caption"><span>{caption}</span></div>
    <div className="progress" style={{width:((f+1)/durationInFrames*100)+'%'}}/>
  </AbsoluteFill>;
}
const Root=()=>Object.entries(data).map(([id,item])=><Composition
  key={id} id={'ChemA'+id} width={formats.wide.width*2/3} height={formats.wide.height*2/3}
  fps={rate} durationInFrames={Math.ceil((item.duration+.44)*rate)}
  component={Lesson} defaultProps={{id}}/>);
registerRoot(Root);
