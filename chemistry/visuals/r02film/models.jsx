import React from 'react';
import {Img,staticFile} from 'remotion';
import {lessons} from '../r02/models.mjs';
import {Board} from '../r02/Board.jsx';
import {parameters} from './clock.mjs';
export function Model({kind,t,start,rows}){
  const input=parameters(kind,t-start);
  if(input||kind.startsWith('img')){
    const [id,value]=input??[Number(kind.slice(3)),undefined];
    const lesson=lessons.find(l=>l.id===id);
    const params=!input?null:value===null?{compare:true}:{value,mode:0};
    return <Board lesson={lesson} step={0} params={params} Picture={Img}
      images={{observations:staticFile('observations.png'),helium:staticFile('helium.png')}}/>;
  }
  if(kind==='atoms')return <div className="board">
    <small>反应前后核对　·　分子计数</small>
    <b>2 H₂O₂</b><div className="pair"><div>氢原子<strong>4</strong></div><div>氧原子<strong>4</strong></div></div>
    <b style={{opacity:t>=80.55?1:0}}>2 H₂O + O₂</b>
    <small>只看数量关系，不表示反应历程</small>
  </div>;
  const [title,...lines]=kind.split('|');
  return <div className="board"><small>{title}</small>
    {lines.map((l,i)=><div key={i} className={'tag '+(rows.findLastIndex(([a])=>t>=a)===i?'current':'')}>{l}</div>)}
  </div>;
}
