import React from 'react';
import {AbsoluteFill,Img,staticFile,useCurrentFrame,useVideoConfig,Composition,registerRoot} from 'remotion';
import {scenes,motion,formats} from '../src/cues.mjs';
import {Diagram} from '../src/diagrams.jsx';
import '../src/science.css';
import {programmes,rate} from './program.mjs';
import data from '../output/r01/timeline.json';
import './show.css';

const ease=n=>{const p=Math.max(0,Math.min(1,n));return p*p*(3-2*p)};
const plate={flame:[0,0,0],smoke:[0,1,0],bulb:[0,0,1],iron:[0,1,1],coal:[1,0,0],steel:[1,1,0],drops:[1,0,1],lime:[1,1,1]};
const labels={flame:'蜡烛火焰',smoke:'熄灭后的白烟',bulb:'白炽灯正常发光',iron:'铁钉与铁锈',coal:'木炭',steel:'钢材',drops:'水雾',lime:'左侧浑浊　右侧澄清'};
const ids=scenes.find(s=>s.id==='08').stops[0].read.values.inLiquid;
const ref=scenes.find(s=>s.id==='01');

function Water({elapsed}){
  const p=ease((elapsed-.5)/1.94);
  return <div className="board">
    <b>水结冰</b>
    <div className="tokens">
      {ids.map((tag,i)=>{
        const x=[54,255,93,234][i],y=[90,44,218,177][i];
        return <span key={tag} style={{left:x+(40+(i%2)*225-x)*p,
          top:y+(33+Math.floor(i/2)*185-y)*p}}>{tag.replace('·',' ')}</span>
      })}
    </div>
    <span>追踪四个水分子</span>
    <small>示意排列变化　分子组成不变</small>
  </div>;
}

function Model({kind,t,elapsed}){
  if(kind==='opening')kind=t<1.87||t>=6.9?'ice':'coal';
  if(kind==='ice')return <div className="cv ice"><div className="cv-panel">
    <Diagram scene={ref} i={1}/></div></div>;
  if(kind==='water')return <Water elapsed={elapsed}/>;
  if(kind in plate){
    const [p,x,y]=plate[kind];
    return <><div className="crop"><Img src={staticFile(p?'r01-material.png':'r01-light.png')}
      style={{left:-3-506*x,top:-3-506*y}}/></div><span className="imageNote">{labels[kind]}　·　情境图</span></>;
  }
  if(kind==='heat'){
    return <div className="board"><b>炭化记录</b>
      <div className="segments">{['左端','中部','右端'].map((z,k)=>
        <div key={k}><span>{z}</span><div style={{backgroundColor:k===1||t<44.56?'#f4dca6':'#301e17'}}/>
         <span>{t<44.56?'观察中':k===1?'较浅':'先变黑'}</span></div>)}</div>
      <small>仅比较颜色变化　不代表温度数值</small></div>;
  }
  let topic,rows;
  if(kind==='wax'){
    topic='比较密度';rows=[[25,'石蜡'],[31.58,'ρ 石蜡 ＜ ρ 水'],[32.9,'浮在水面']];
  }else if(kind==='compare'){
    topic='酒精';rows=[[54.36,'燃烧'],[61.59,'能燃烧'],[72.13,'具有可燃性']];
  }else if(t<80){
    topic='科学探究';rows=[[10.46,'问题与假设'],[19.2,'实验与证据'],[21.99,'解释与结论']];
  }else if(t<160){
    topic='两条线索';rows=[[82.38,'可燃'],[85.36,'冷却凝结'],[89,'石蜡小颗粒']];
  }else{
    topic='下一课';rows=[[161.9,'取用试剂'],[164.2,'量筒读数'],[166.3,'安全规范']];
  }
  return <div className="board"><b>{topic}</b>{rows.map(([from,txt],k)=>
    <div className="tag" key={k} style={{opacity:t<from?0:1,transform:'translateX('+((1-ease((t-from)*4))*9)+'px)'}}>{txt}</div>)}</div>;
}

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
      {reveal?'答案　C':solving?'还剩 '+remain+' 秒':'先独立判断'}</aside>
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
      <div className="picture"><Model {...{kind,t,elapsed}}/></div>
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
    {id==='03'&&t<161.9&&<span className="caution">教师演示记录　请勿模仿</span>}
    <div className="caption"><span>{caption}</span></div>
    <div className="progress" style={{width:((f+1)/durationInFrames*100)+'%'}}/>
  </AbsoluteFill>;
}
const Root=()=>Object.entries(data).map(([id,item])=><Composition
  key={id} id={'ChemA'+id} width={formats.wide.width*2/3} height={formats.wide.height*2/3}
  fps={rate} durationInFrames={Math.ceil((item.duration+.44)*rate)}
  component={Lesson} defaultProps={{id}}/>);
registerRoot(Root);
