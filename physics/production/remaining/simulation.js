// Silent numerical sketches. Render an arbitrary normalized frame, without timers or audio.
(() => {
  'use strict';
  const tau = 2*Math.PI, rad = tau/360;
  const fmt=(x,n=1)=>Number(x.toFixed(n)).toString();
  const transitions=[
    ['固','液','熔化',1],['液','固','凝固',-1],['液','气','汽化',1],
    ['气','液','液化',-1],['固','气','升华',1],['气','固','凝华',-1]
  ];
  function model(ep,progress) {
    if (!Number.isFinite(progress)) throw Error('进度须为有限数');
    const p=Math.min(1,Math.max(0,progress));
    const out=(label,note,params)=>({ep,p,label,note,...params});
    switch (ep) {
      case 6: {
        const f=100+300*p;
        return out('频率 '+fmt(f)+' Hz　振幅不变','同一时基与增益。20 ms 内振动 '+fmt(.02*f,3)+' 次。',{f,cycles:.02*f});
      }
      case 7:{
        const x=68*Math.min(p,1-p);
        return out('已用 '+fmt(.2*p,3)+' s　距起点 '+fmt(x)+' m','均匀空气中取声速 340 m/s。固定反射面距收发点 34 m，往返共 68 m。',{x,t:p*.2});
      }
      case 8:{
        const level=80-20*p,ratio=10**(-2*p);
        return out('接收点 '+fmt(level)+' dB','声强级示例，参照声强相同。下降 10 dB 对应声强变为原来的 1/10，不表示主观响度减半。',{level,ratio});
      }
      case 9:{
        const a=.1+.5*p;
        return out('透射 '+fmt(100*(.7-a))+'%','固定频率和入射条件的能量分配示例。吸收、反射和透射合计 100%，不据此推定具体材料。',{r:.3,a,t:.7-a});
      }
      case 10:{
        const current=p<=.5?36+5*p:38.5-3.4*(p-.5);
        return out('当前 '+fmt(current)+' ℃　最高 '+fmt(p<.5?current:38.5)+' ℃','理想瞬时响应与最高读数保持的对照。只看示数，不实操玻璃体温计。',{current,peak:p<.5?current:38.5});
      }
      case 11:{
        // 1 kg, ice 2.1 and water 4.2 kJ/(kg K), latent heat 334 kJ/kg.
        const q=397*p,T=q<21?q/2.1-10:q<=355?0:(q-355)/4.2;
        return out('吸热 '+fmt(q)+' kJ　温度 '+fmt(T)+' ℃','标准大气压下 1 kg 纯冰从 −10 ℃ 加热。模型忽略散热，熔化平台上吸热 334 kJ，水的质量分数 '+fmt(100*Math.min(1,Math.max(0,(q-21)/334)))+'%。',{q,T});
      }
      case 12:{
        const m=10*p;
        return out('液化 '+fmt(m)+' g　放热 '+fmt(2.26*m,2)+' kJ','同一压强下 100 ℃ 饱和水蒸气变为同温水，按 2.26 kJ/g 估算。白雾是液滴，气态水本身不可见。',{m,Q:2.26*m});
      }
      case 13:{
        const i=Math.min(5,Math.floor(6*p)),[from,to,name,sign]=transitions[i];
        return out(name+'　'+(sign>0?'吸热':'放热'),'追踪同一种物质的状态变化。水蒸气直接变成冰晶叫凝华，液态水变冰叫凝固。',{i,from,to,sign});
      }
      case 14:{
        const t=120*p;
        return out('沸腾后 '+fmt(t)+' s　水温约 100 ℃','标准大气压下各有 1 kg 已沸腾的纯水。净功率均用于汽化，取汽化热 2260 J/g。功率越大，相同时间内剩水越少。',{t,a:1000-500*t/2260,b:1000-900*t/2260});
      }
      case 15:{
        const v=6+18*p;
        return out('屏距 '+fmt(v)+' cm　像高 '+fmt(v/3)+' cm','理想小孔，两侧平面平行。物高 4 cm，物距 12 cm。上下两点发出的光交叉至屏，像倒立。',{u:12,v,h:-v/3});
      }
      case 16:{
        const i=60-10*p;
        return out('入射角 = 反射角 = '+fmt(i)+'°','两角从法线量起。光线与镜面的锐角为 '+fmt(90-i)+'°。',{i,r:i});
      }
      case 17:{
        const d=2-.5*p;
        return out('物距 = 像距 = '+fmt(d,2)+' m','竖直平面镜，物高和像高均为 1.70 m。物像间隔 '+fmt(2*d,2)+' m，镜后仅有反向延长线。',{d,separation:2*d});
      }
      case 18:{
        const i=40*p,r=Math.asin(4/3*Math.sin(i*rad))/rad;
        const depth=i?Math.tan(i*rad)/Math.tan(r*rad):.75;
        return out('水中 '+fmt(i)+'°　空气中 '+fmt(r)+'°','水与空气的折射率取 4/3 和 1。虚线反向延长至物点正上方，交点表示该方向的估计视位置。垂直入射时取近轴极限。',{i,r,depth});
      }
      case 19:{
        const i=15+45*p, trans=n=>Math.asin(Math.sin(i*rad)/n)/rad;
        return out('红 '+fmt(trans(1.51),2)+'°　紫 '+fmt(trans(1.53),2)+'°','空气进入普通玻璃的单个界面。取红光 n = 1.51，紫光 n = 1.53。仅示两端色，实际可见光谱连续。',{i,red:trans(1.51),violet:trans(1.53)});
      }
      case 20:{
        const d=5+10*p;
        return out('屏距 '+fmt(d)+' cm　光斑宽 '+fmt(4*Math.abs(1-d/10),2)+' cm','理想近轴平行光束宽 4 cm，焦距 10 cm，忽略衍射和像差。只移动模拟光屏，不聚焦太阳光。',{d,width:4*Math.abs(1-d/10)});
      }
      case 21:case 22:{
        const u=5+25*p,f=10,v=Math.abs(u-f)<1e-9?null:f*u/(u-f);
        return out('物距 '+fmt(u,2)+' cm　'+(v===null?'出射平行':'像距 '+fmt(v,2)+' cm'),'理想凸透镜 f = 10 cm。'+(v===null?'物在焦点，没有有限距离的像。':(v<0?'负号表示同侧正立虚像。':'异侧倒立实像。')+'横向放大率 '+fmt(-v/u,2)+'，越出画面的交点不强行画回。'),{u,f,v,m:v===null?null:-v/u});
      }
      case 23:{
        const power=1.25-.25*p;
        return out(p===1?'焦点落在视网膜上':'焦点在视网膜前','简化近视眼，远处来光平行。眼轴固定，凹透镜与眼等效薄透镜贴合，凹透镜的光焦度逐渐从零变为负值。图示为归一化模型，不能用于配镜。',{focus:1/power});
      }
      case 24:{
        const slope=.01+.04*p;
        return out('角放大率约 −6','开普勒式望远镜调至无焦。物镜与目镜间距 35 cm，同一远物点的出射光平行。负号表明倒像，采用小角度近似。',{slope,exit:-6*slope});
      }
      case 25:{
        const k=Math.round(12*p);
        return out('第 '+k+' 格　游码 '+fmt(k*.2)+' g','空盘调零后物体误放右盘，左盘砝码 60 g。'+(k===12?'此时平衡，物体质量 = 60 − 2.4 = 57.6 g。':'尚未平衡，不能读物体质量。')+'规范操作应左物右码。',{k,mass:k===12?57.6:null});
      }
      case 26:{
        const V=10+40*p;
        return out('体积 '+fmt(V)+' cm³　质量 '+fmt(2.7*V)+' g','同温同压下同一均匀实心样品，质量与体积之比为 2.7 g/cm³，等于图线斜率。',{V,m:2.7*V});
      }
      case 27:{
        const V=50-10*p;
        return out('挂壁 '+fmt(50-V)+' mL　倒出 '+fmt(V)+' mL','原有均匀盐水 55 g、50 mL，忽略蒸发和飞溅。用烧杯前后质量差配倒出体积，避免把未倒出的盐水计入质量。',{V,m:1.1*V,bad:55/V,good:1.1});
      }
      case 28:{
        const V=100+900*p;
        return out('同体积 '+fmt(V)+' cm³','示例密度分别取 2.7 和 7.8 g/cm³。等体积时质量与密度成正比，选材还须考虑强度、刚度和耐腐蚀等。',{V,alloy:2.7*V,steel:7.8*V});
      }
      default:throw RangeError('仅限 EP06–28');
    }
  }
  globalThis.physicsModel=model;
})();
