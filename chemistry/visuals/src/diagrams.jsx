import React from 'react';
import {Img,staticFile} from 'remotion';

const span=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const tween=(a,b,t)=>a+(b-a)*t;
const plus=n=>n>0?'+'+n:String(n);

function Photo({scene,i,images}){
  const ice=scene.photo==='ice';
  return <div className="cv-photo">
    <Img src={images?.[scene.photo]??staticFile(scene.photo+'.png')}
      alt={ice?'冰块边缘有一圈液态水':'左边是层状的石墨，右边是切磨过的金刚石'}/>
    <div className="cv-photo-labels">
      {(ice?['冰 · H₂O','水 · H₂O']:['石墨 · C','金刚石 · C']).map((label,k)=>
        <span key={label} className={i===0||ice||k===i-1?'focus':''}>{label}</span>)}
    </div>
  </div>;
}

function Dissolving({now}){
  const {metrics,headline,values:v}=now.read;
  const control=metrics[0][1].split('、').map(Number);
  const average=control.reduce((a,b)=>a+b)/control.length;
  return <div className="cv-stack">
    <strong>三次用时 / 秒</strong>
    {['凉水 · 慢搅 · 粗粒',headline].map((label,k)=>
      <div key={k} className="cv-trial">
        <b>{k?'乙':'甲'}　{label}</b>
        <div className="cv-cells">{span(3,j=><span key={j}>{(k?v.times[j]:control[j])??'—'}</span>)}</div>
        <div>平均用时　{k?metrics[2][1]:average+' 秒'}</div>
      </div>)}
  </div>;
}

function Phase({prev,now,mix}){
  const row=now.read.values;
  const contains=(r,id)=>r.read.values.inGas.includes(id+'·H₂O');
  return <div className="cv-motion">
    <strong>水分子总数　{row.liquid+row.vapor}</strong>
    <div className="cv-phase" style={{top:155}}>气相</div>
    <div className="cv-phase lower" style={{top:472}}>液相</div>
    {['甲','乙','丙','丁'].map((tag,k)=>{
      const y=r=>contains(r,tag)?286:583;
      return <div className="cv-water" key={tag} data-token={tag}
        style={{left:164+182*k,top:tween(y(prev),y(now),mix)}}>{tag}<b>H₂O</b></div>;
    })}
  </div>;
}

function Electrons({now,prev,mix}){
  const v=now.read.values;
  const charges=[12-v.mg,17-v.cl1,17-v.cl2];
  const moving=mix<1&&prev.read.values.mg!==v.mg;
  return <div className="cv-stack">
    <strong>电子总数　{v.mg+v.cl1+v.cl2}</strong>
    <div>只追踪其中两个电子</div>
    <div className="cv-ion-grid">
      {['镁','氯甲','氯乙'].map((sym,k)=>
        <div key={sym}><b>{sym}</b><p>{[12,17,17][k]} 质子</p><p>{moving?'…':[v.mg,v.cl1,v.cl2][k]} 电子</p><b>电荷 {moving?'…':plus(charges[k])}</b></div>)}
      {['a','b'].map((key,k)=>{
        const pos=r=>r.state[key]?357+276*k:82;
        return <span key={key} style={{left:tween(pos(prev),pos(now),mix),top:k===1?405:313}}>e⁻</span>;
      })}
    </div>
    <div>净电荷　{v.net}（单位电荷）</div>
  </div>;
}

function Formula({now}){
  const {values:v,headline}=now.read;
  const g=now.state.groups;
  return <div className="cv-stack">
    <strong style={{fontSize:94}}>{headline}</strong>
    <div className="cv-radicals">{span(3,j=><b key={j}>SO₄²⁻</b>)}</div>
    <div>每组 3 个硫酸根，共 {g} 组</div>
    {now.state.expanded?<div className="cv-sums">
      <span>硫　{g} × 3 ＝ {v.s}</span>
      <span>氧　{g} × 3 × 4 ＝ {v.o}</span>
      <b>硫和氧原子共 {v.s+v.o} 个</b>
    </div>:<div className="cv-sums">先读下标，再乘前置系数。</div>}
  </div>;
}

function Chambers({prev,now,mix}){
  const {values:v,headline,metrics}=now.read;
  const pick=mix<1?prev.read.values:v;
  return <div className="cv-motion">
    <strong>{mix<1?'核对气体去向':headline}</strong>
    <div className="cv-vessels">
      {['主室','接收室'].map((label,k)=><div key={label} className={k&&!now.state.both?'':'selected'}>
        {label}<b>{mix<1?'…':(k?v.moved:v.main)+' g'}</b>
      </div>)}
    </div>
    {span(v.formed,k=>{
      const x=s=>s.moved>k?564:133;
      return <div className="cv-gram" key={k} style={{top:360+k*97,left:tween(x(pick),x(v),mix)}}>气体 1 g</div>;
    })}
    <div className="cv-txtfoot">主室非气态物 {metrics[0][1]}<br/>两室始终共 {v.total} g</div>
  </div>;
}

// Each of the 12 tokens has a stable key. These are accounting positions,
// deliberately not a diagram of bond angles, apparatus or a reaction pathway.
export function Balance({now,prev,mix}){
  const v=now.read.values;
  const form=now.state.reduced;
  const [left,right]=now.read.headline.split(' → ');
  const change=prev.read.values.h!==v.h&&mix<1;
  return <div className="cv-motion">
    <strong style={{fontSize:64}}>{right&&!change
      ?<>{left}<span className="cv-electric">通电</span>{right}</>
      :'原子清点　4H₂O'}</strong>
    <div className="cv-line" style={{top:162}}>氢　8 个　　　氧　4 个</div>
    {span(4,k=>['H','O','H'].map((el,j)=>{
      const oxygen=el==='O';
      const dest=r=>oxygen?Math.floor(k/2)<r.read.values.o:k<r.read.values.h;
      const cx=154+210*k;
      const x=r=>oxygen?(dest(r)?(k<2?245:665)+(k%2?45:-45):cx):cx+(j===0?-45:45);
      const y=r=>oxygen?(dest(r)?576:451):(dest(r)?280:363);
      return <b key={k+'-'+j} data-token={el} className={'cv-atom '+el}
        style={{left:tween(x(prev),x(now),mix)-41,top:tween(y(prev),y(now),mix)}}>{el}</b>;
    }))}
    {!change&&v.h>0&&<div className="cv-line" style={{top:684}}>已配出　{v.h} 个 H₂　{v.o} 个 O₂</div>}
    <div className="cv-txtfoot">{form?'约简比例，不减少模型中的分子':change?'重新分组，逐个核对原子':'待分配　H '+v.leftH+' 个　O '+v.leftO+' 个'}</div>
  </div>;
}

function Scale({label,amount,max,unit=' g',tone='mint',start=amount,mix=1}){
  // Length and text always refer to the very same endpoint.
  // Only the previous mark dissolves. No fictitious intermediate measurements.
  const width=100*amount/max;
  return <div className="cv-scale">
    <div><span>{label}</span><b>{amount}{unit}</b></div>
    <div className="cv-track">
      <div className={tone} style={{width:width+'%'}}/>
      {mix<1&&start>0&&start!==amount&&
        <div className="cv-before" style={{width:100*start/max+'%',opacity:(1-mix)*.6}}/>}
    </div>
  </div>;
}

function Metal({prev,now,mix}){
  const v=now.read.values,a=prev.read.values;
  return <div className="cv-stack">
    <strong>铁和铜的质量去向</strong>
    <Scale label="铁进入溶液" amount={v.fe} start={a.fe} mix={mix} max={16}/>
    <Scale label="铜析出" amount={v.cu} start={a.cu} mix={mix} max={16} tone="gold"/>
    <div className="cv-sums">
      <span>固体 {v.solid} g　溶液 {v.solution} g</span>
      <b>合计 {v.solid+v.solution} g</b>
      <span>固体净增 {v.cu-v.fe} g</span>
    </div>
  </div>;
}

function Cooling({now,prev,mix}){
  const v=now.read.values,a=prev.read.values;
  return <div className="cv-stack">
    <strong>{now.read.headline}</strong>
    <span>此温度下最多溶 {v.capacity} g</span>
    {[['dissolved','已溶','mint'],['crystal','杯底晶体','gold'],['out','滤走的晶体','lilac']].map(([key,label,tone])=>
      <Scale key={key} label={label} amount={v[key]} start={a[key]} max={40} tone={tone} mix={mix}/>)}
    <b>甲的总质量　{v.dissolved+v.crystal+v.out} g</b>
  </div>;
}

function Residue({now,prev,mix}){
  const v=now.read.values,a=prev.read.values;
  return <div className="cv-stack">
    <strong>{now.read.headline}</strong>
    <span>水　{v.water} g</span>
    <Scale label="已溶的甲" amount={v.dissolved} start={a.dissolved} mix={mix} max={15}/>
    <Scale label="余固" amount={v.residue} start={a.residue} mix={mix} max={15} tone="gold"/>
    <div className="cv-sums">
      <span>溶液质量　{v.solution} g</span>
      <b>{v.dissolved} ÷ {v.solution} × 100%</b>
    </div>
  </div>;
}

function Indicator({now}){
  const {metrics}=now.read;
  return <div className="cv-stack">
    <strong>{now.read.headline}</strong>
    {[0,1].map(k=>{
      const value=metrics[k][1];
      return <div className="cv-meter" key={k}>
        <div>{metrics[k][0]}　<b>{value}</b></div>
        <div>{span(5,j=><span key={j} className={Number(value)===j+5?'mark':''}>{j+5}</span>)}</div>
      </div>;
    })}
    <b>25 ℃ 时　pH = 7 为中性</b>
  </div>;
}

function Ions({now}){
  const {metrics,headline,values:v}=now.read;
  return <div className="cv-stack">
    <strong>新生成　{headline}</strong>
    <div className="cv-ions">
      {[0,1,3,4].map(k=>{
        const [label,value]=metrics[k];
        return <div key={k}>
          <span>{label.split(' ')[0]}</span>
          <span>{span(value,j=><i key={j} className={k>1?'lilac':k===1?'gold':'mint'}/>)}</span>
          <span>{value} 份</span>
        </div>;
      })}
    </div>
    <span>份数核算 · 下两行是旁观离子</span>
    <b>{now.state.mispaired?'Na⁺ 和 Cl⁻ 未被消耗':'溶液净电荷　'+v.net}</b>
  </div>;
}

const diagrams={'01':Photo,'03':Dissolving,'08':Phase,'10':Electrons,'14':Formula,'17':Chambers,'18':Balance,'20':Photo,'30':Metal,'34':Cooling,'35':Residue,'38':Indicator,'40':Ions,'42':Ions};
export function Diagram(props){
  const View=diagrams[props.scene.id];
  return <View {...props}/>;
}
