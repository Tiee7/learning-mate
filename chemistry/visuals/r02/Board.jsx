import React from 'react';
import {read} from './models.mjs';
import './board.css';

function Illustration({lesson,images,Picture}){
  const {crop,photo}=lesson;
  return <div className="plate">
    <Picture alt={photo+'，生成情境图'} src={images[crop?'observations':'helium']}
      style={crop?{width:'204%',height:'204%',left:(-1-102*crop[0])+'%',top:(-1-102*crop[1])+'%'}:{width:'100%',height:'100%',left:0,top:0}}/>
    <span>情境示意　·　{photo}</span>
  </div>;
}
const Gauge=({label,value,max,text,mark})=><div className="ruler">
  <div><span>{label}</span><b>{text??value}</b></div>
  <div className="track" aria-hidden="true">
    <div style={{width:value/max*100+'%'}}/>
    {mark!==undefined&&<i style={{left:mark/max*100+'%'}}/>}
  </div>
</div>;
function Panel({lesson,params,r}){
  if(params.compare)return <>
    <strong>{r.title}</strong>
    <small>{r.a}</small><div className="line">{r.first}</div>
    <small>{r.b}</small><div className="line">{r.second}</div>
  </>;
  const {value,mode}=params;
  switch(lesson.id){
    case 6:return <>
      <small>教师观察记录　／　已达到着火条件</small>
      <strong>{r.name}</strong>
      <div className="line">{r.air}</div>
      <div className="line">{r.oxygen}</div>
      <small>先说看到的，再解释原因</small>
    </>;
    case 7:return <>
      <small>累计氧气体积　／　分段模拟数据</small>
      <strong>{value} 秒</strong>
      <Gauge label="甲" value={r.slow} max={60} mark={30} text={r.slow+' mL'}/>
      <Gauge label="乙" value={r.fast} max={60} mark={30} text={r.fast+' mL'}/>
      <small>白线 30 mL　·　满格 60 mL</small>
    </>;
    case 8:return <>
      <small>{lesson.control.modes[mode]}　／　静态模型</small>
      <strong>{r.state}</strong>
      <Gauge label="外压" value={100} max={110}/>
      <Gauge label="内压" value={value} max={110}/>
      <div className="line">外压 − 内压 = {r.delta}</div>
      <small>参考水柱所需压差为 {r.head}</small>
    </>;
    case 9:return <>
      <strong>{value} K　{lesson.control.modes[mode]}</strong>
      {[['平均速率',r.speed],['体积',r.volume],['压强',r.pressure]].map(([label,val])=>
        <Gauge key={label} label={label} value={val} max={1.25} mark={1} text={val.toFixed(2)+' 倍'}/>)}
      <small>白线 1 倍　·　读数保留两位小数</small>
    </>;
    case 10:return <>
      <strong>{lesson.control.choices[value]}</strong>
      {[[r.p,'质子'],[r.n,'中子'],[r.e,'电子']].map(([count,label])=>
        <div className="dots" key={label}><span>{label}</span><div aria-hidden="true">
          {Array.from({length:count},(_,k)=><i key={k}/>)}</div><b>{count}</b></div>)}
      <small>核电荷数 {r.p}</small>
      <div className="line">质量数　{r.p} + {r.n} = {r.mass}</div>
    </>;
  }
}
export function Board({lesson,step,params,images,Picture='img',tall}){
  const r=params&&read(lesson,params);
  const question=r?.question??lesson.question;
  return <div className={'r02 '+(tall?'tall':'wide')}>
    <div className="writing">
      <div className="stamp"><b>{lesson.code}</b><span>九上　{lesson.ref}</span></div>
      <div className="question">{!tall&&question.includes('，')?<>{question.split('，')[0]}，<br/>{question.split('，')[1]}</>:question}</div>
      <div className="steps" aria-hidden="true">
        {Array.from({length:lesson.steps.length+1},(_,i)=><i key={i} className={i<=step?'seen':''}/>)}
      </div>
      <div className="note">{r?.note??lesson.intro}</div>
      <div className="limit">{r?.limit??lesson.limit}</div>
    </div>
    <div className="panel">
      {params?<Panel lesson={lesson} params={params} r={r}/>:<Illustration lesson={lesson} images={images} Picture={Picture}/>}
    </div>
  </div>;
}
