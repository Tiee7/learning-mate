import React from 'react';
import {Img,staticFile} from 'remotion';
import '../../interactive/models.js';
const plate={screen:[0,0,'发光屏与纤维'],plant:[1,0,'植物'],lab:[0,1,'实验室防护'],city:[1,1,'城市空气']};
const tags={
  11:['研究物质','微观层次','性质与组成','结构与变化'],
  35:['近代化学基础','原子论','分子学说','两者共同奠基'],
  53:['侯德榜','纯碱工业','联合制碱法'],
  64:['绿色化学','预防污染','减少废物','提高原子利用率'],
  106:['人物与贡献','空气成分','联合制碱法','物理学'],
  15:['取用工具','镊子','防止破损','药匙或纸槽'],
  28:['减少污染','保护瓶塞','保护标签','防止洒出'],
  78:['加热安全','控制液量','注意倾角','管口远离人'],
  136:['纠错关键词','火灾','滴管','瓶塞'],
};
export function Model({kind,t,start,rows}){
  if(Object.hasOwn(plate,kind)){
    const [x,y,label]=plate[kind];
    return <><div className="crop"><Img src={staticFile('context.png')} style={{left:-3-506*x,top:-3-506*y}}/></div>
      <span className="imageNote">{label}　·　情境图</span></>;
  }
  if(kind==='period')return <div className="board">
    <b>元素的周期性</b>
    {['Li Be B C N O F Ne','Na Mg Al Si P S Cl Ar'].map((row,i)=>
      <div className="elements" key={i}>{row.split(' ').map((symbol,j)=>
        <span key={j} className={j===Math.floor((t-start)*2)%8?'lit':''}>{symbol}</span>)}</div>)}
    <small>现代周期表第 2、3 周期</small><small>按主族对齐　非历史原表</small>
  </div>;
  if(kind==='air')return <div className="board"><b>空气中的氧气</b>
    <div className="parts">{Array.from({length:5},(_,i)=><i key={i} style={{background:i||t<30?'#457874':'#ffda88'}}/>)}</div>
    <span>{t>=30?'体积约占 1/5':'比较体积'}</span><small>分成五等份作近似示意</small>
  </div>;
  if(['level','read','dose'].includes(kind))return <Level kind={kind} t={t}/>;
  const [title,...items]=tags[Math.floor(start)];
  return <div className="board"><b>{title}</b>{items.map((label,k)=>
    <div key={k} className="tag" style={{opacity:Math.min(1,Math.max(0,(t-rows[k][0]+.07)*5))}}>{label}</div>)}</div>;
}
function Level({kind,t}){
  // The near scale plane is a third of the distance from the meniscus centre to the observer.
  const dose=kind==='dose';
  const index=kind==='level'?1:dose?(t<65.56?1:t<66.9?0:2):(t<59.55?0:t<61.21?2:1);
  const actual=dose?20+index-1:20;
  const result=globalThis.chemModels[3].run(actual,index);
  const level=145+(20-actual)*38, rise=(index-1)*114;
  const degree=Math.atan2(rise,306)*180/Math.PI;
  return <div className="board"><b>{['俯视','平视','仰视'][index]}</b>
    <div className="ruler">
      <div className="liquid" style={{top:level}}><div/></div>
      {[18,19,20,21,22].map((v,i)=>
        <span key={v} style={{top:145+(20-v)*38}}><em>{v}</em></span>)}
      <div className="sight" style={{top:level,transform:'rotate('+degree+'deg)',width:Math.hypot(rise,306)}}/>
      <div className="eye" style={{top:level+rise-18}}>眼</div>
    </div>
    <div className="readout">实际 {actual} mL　读数 {result.value}</div>
    <small>视差简化为一格　示意单位 mL</small>
  </div>;
}
