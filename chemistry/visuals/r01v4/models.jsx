import React from 'react';
import {Img,staticFile} from 'remotion';
import {chart,waterBalance,concentration} from './program.mjs';
const images={wind:[0,0,'湖畔'],bag:[1,0,'食品包装'],neon:[0,1,'放电灯管'],city:[1,1,'城市环境']};
const clamp=x=>Math.max(0,Math.min(1,x));
function CompositionChart({minor,t}){
  const entries=minor?chart.slice(2):chart;
  const ranges=entries.map(c=>[c.color,(c.from-(minor?99:0))*(minor?100:1),(c.to-(minor?99:0))*(minor?100:1)]);
  const gradient='conic-gradient('+ranges.map(([c,a,b])=>c+' '+a+'% '+b+'%').join(',')+')';
  const labels=minor?entries:[...entries.slice(0,2),{name:'其余',share:1,color:chart[2].color}];
  return <div className="board">
    <div className="ring" style={{background:gradient}}><strong>{minor?'1%':'100%'}</strong></div>
    <div className="legend">{labels.map((c,i)=><div key={c.name} style={{color:c.color}}>
      <span>{c.name}</span><span>{t>=(minor?[0,16.75,19.82]:[8.73,11.01,13.62])[i]?c.share+'%':'…'}</span></div>)}</div>
    <small>{minor?'图放大　占比仍以干空气为分母':'按体积计　近似值'}</small>
  </div>;
}
function Strip({name,portions,labels}){
  return <div className="reading"><div>{name}</div><div className="bar">{portions.map((n,i)=>
    <span key={i} style={{width:n+'%',background:['#80dfc3','#76c7fc','#ffda88'][i]}}>{n>=13?labels[i]:''}</span>)}</div></div>;
}
function ModelVolume({kind,t}){
  const example=kind==='escape',initial=kind==='initial',base=waterBalance();
  const p=initial?0:example?clamp((t-188.31)/2):clamp((t-51.69)/2.8);
  const loss=example?Math.round(5*p):0;
  const after=waterBalance(loss);
  const water=example?after.water:Math.round(after.water*p);
  return <div className="board">
    <b>{example?'假设多损失 5 份':'原有气体 100 份'}</b>
    {example?<Strip name="正常情况" portions={[79,21]} labels={['余气 79','水 21']}/>:
      <Strip name="反应前" portions={[79,0,21]} labels={['其余 79','','氧气 21']}/>}
    {initial?<div className="tag">氧气约占 {concentration.value}</div>:
      <Strip name={example?'其他气体少了 '+loss+' 份':'冷却后进水'} portions={[100-after.water,water]}
        labels={['余气 '+after.filled,'水 '+Math.round(water)]}/>}
    <small>{example?'回到同温同压　示例按体积计':'按体积计　忽略水蒸气等影响'}</small>
  </div>;
}
const info={
  solid:['反应前后','氧气　气体','参与反应','生成物　固体'],
  low:['进水量偏小','氧气剩余','外气漏入','气体还热'],
  gases:['不同的产物','红磷　固体','木炭　气体','硫　气体'],
  solubility:['两种影响','有气体生成','部分气体溶于水','体积差受干扰'],
  classify:['按物质种类分','混合物　多种','空气　海水','纯净物　如纯氧'],
  pollution:['基本项目','SO₂　　CO','NO₂　　PM₁₀','PM₂.₅　 O₃'],
  summary:['进水量偏小','氧气剩余','外气漏入','气体还热'],
};
export function Model({kind,t,rows}){
  if(Object.hasOwn(images,kind)){
    const [x,y,label]=images[kind];
    return <><div className="crop"><Img src={staticFile('air.png')} style={{left:-3-506*x,top:-3-506*y}}/></div>
      <span className="imageNote">{label}　·　情境图</span></>;
  }
  if(['mix','minor'].includes(kind))return <CompositionChart minor={kind==='minor'} t={t}/>;
  if(['initial','water','escape'].includes(kind))return <ModelVolume kind={kind} t={t}/>;
  if(kind==='pressure'){
    const phase=t<45.28?0:t<47.5?1:2;
    return <div className="board"><b>瓶内气压</b>
      {['放热　先升高','冷却　逐渐降低','冷却后　低于外压'].map((s,i)=>
        <div key={i} className={'tag '+(phase===i?'current':'')} style={{visibility:phase>=i?'visible':'hidden'}}>{s}</div>)}
      <small>只比较方向，不代表实测值</small></div>;
  }
  const [title,...items]=info[kind];
  return <div className="board"><b>{title}</b>{items.map((label,i)=>
    <div className="tag" key={i} style={{opacity:clamp((t-(kind==='low'&&i===0?62.79:rows[i][0])+.07)*5)}}>{label}</div>)}</div>;
}
