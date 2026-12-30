import {labKit} from './electricity.js';
const {experiment,range,pick,result,bars,curve,n,unit,same,mountReadingLab} = labKit;

// 10 g ice at −10 °C, 21 J/K before melting, 42 J/K afterwards.
export function melting(q) {
  if (q<210) return {t:-10+q/21,ice:10};
  if (q<3550) return {t:0,ice:(3550-q)/334};
  return {t:(q-3550)/42, ice:0};
}

export const investigations = {
  7: experiment('声呐 · 从回波测深','探头在同一位置发射和接收。改变声速和往返时间，观察同一个计时值怎样对应不同深度。',
    [pick('v','水中声速',['1450 m/s','1500 m/s','1550 m/s']), range('t','回波时间',20,200,60,'ms',10),
     range('guess','估测深度',0,160,30,'m')],
    '在声速 1500 m/s、往返时间 120 ms 时，给出正确深度。',
    '模拟垂直测深，忽略设备延迟和水温分层。图中为距离探头的垂直距离。',
    ({v,t,guess})=>{
      const speed=1450+v*50, depth=speed*t/2000;
      return result([['声波总路程',unit(2*depth,'m')],['单程用时',unit(t/2,'ms')]],
        curve('波前离探头的距离','m','时间 / ms',0,t,t/2,x=>speed*Math.min(x,t-x)/1000),
        v===1 && t===120 && same(guess,depth),'先对齐指定条件。毫秒换算成秒后，用总路程的一半核对。','1500 × 0.120 ÷ 2 = 90 m。');
    }),
  8: experiment('噪声治理 · 选对位置','机器旁、窗外和室内座位各设一个观测点。切换方案，比较哪里出现了变化。',
    [pick('action','干预措施',['保持原状','机器减振','增加隔声窗','个人耳罩']),pick('where','作用位置',['声源','传播路径','接收者'])],
    '使室内仪器读数下降，窗外读数不变，并选对作用位置。',
    '给出特定情境的模拟声级，非材料性能保证。耳罩改变佩戴者的暴露，不能改变旁边的仪器读数。分贝不能按普通倍数解释。',
    ({action,where})=>{
      const [source,outside,inside]=[[85,76,68],[79,70,62],[85,76,56],[85,76,68]][action];
      return result([['窗外变化',unit(outside-76,'dB')],['室内变化',unit(inside-68,'dB')]],
        bars('同一时段的声级记录','dB',[['机器旁',source],['窗外',outside],['室内',inside]]),
        action===2&&where===1,'找只改变窗外到室内这段传声条件的方案。','隔声窗作用在传播路径，室内记录降低 12 dB。');
    }),
  9: experiment('隔音房间 · 找到有效对照','给同一纸盒更换内衬。先选择空盒并记录读数，再只更换内衬，对照两次结果。',
    [pick('lining','内衬',['空盒','薄纸','厚毡']),pick('gap','接缝',['闭合','敞开']),pick('pos','测点',['近','远'])],
    '保留空盒基线，找到使外部声级降低至少 6 dB 的内衬，再核对。',
    '同一声源和频率的一组教学模拟。保留基线后调整条件，直接核对，勿把第二次数据保存成基线。',
    (s,last)=>{
      const level=x=>68-[[0,2,9],[0,1,3]][x.gap][x.lining]-5*x.pos;
      const comparable=last?.lining===0 && last.gap===s.gap && last.pos===s.pos;
      const delta=comparable?level(last)-level(s):null;
      return result([['上次',last?unit(level(last),'dB'):'未记录'],['降低',comparable?unit(delta,'dB'):'缺有效对照']],
        bars('盒外声级','dB',[...(last?[['上次',level(last)]]:[]),['当前',level(s)]]),
        comparable&&delta>=6,comparable?'检查缝隙和内衬。改变接缝时要重测空盒。':'应先记录空盒，并保持接缝和测点不变。',
        '闭合接缝后，厚毡与空盒在同一测点相差 9 dB。不能外推到所有频率。');
    }),
  10: experiment('温度计 · 等待稳定','把初始为 20 ℃ 的温度计移入恒温水浴。变化快慢用一条响应曲线表示。',
    [range('bath','水浴温度',0,70,50,'℃',5),range('t','经过时间',0,60,4,'s'),pick('place','玻璃泡位置',['碰加热壁','浸没且不碰壁'])],
    '将水浴调至 40 ℃，位置合规后，找出未舍入示值与水温差小于 0.5 ℃ 的时刻。',
    '简化传热模拟，接触加热壁时等效环境高 5 ℃。时间常数为 8 s，水浴温度固定。',
    ({bath,t,place})=>{
      const env=bath+(place?0:5),val=x=>env+(20-env)*Math.exp(-x/8);
      return result([['示值',val(t).toFixed(2)+' ℃'],['位置',place?'合规':'触壁']],
        curve('温度计示值','℃','时间 / s',0,60,t,val),bath===40&&place===1&&Math.abs(val(t)-bath)<.5,
        '检查玻璃泡和水温，再向右移动时间指示点。','示值逐渐接近水温。先规范放置，再等待稳定。');
    }),
  11: experiment('熔化 · 温度平台','调节 10 g 纯冰累计吸收的热量，观察质量分配和温度曲线。先记录一次冰水共存状态。',
    [range('q','累计吸热',0,4200,0,'J',10)],
    '用两次不同的冰水共存状态，证明吸热时温度可以不变。记录第一组，再增加热量后核对。',
    '常压、忽略环境交换。模型采用冰的比热容 2.1 J/(g·℃)、熔化热 334 J/g、水的比热容 4.2 J/(g·℃)。',
    ({q},last)=>{
      const {t,ice}=melting(q);
      return result([['温度',t.toFixed(1)+' ℃'],['冰',ice.toFixed(2)+' g'],['水',(10-ice).toFixed(2)+' g']],
        curve('温度变化','℃','吸热 / J',0,4200,q,x=>melting(x).t,[210,3550]),
        last?.q>210&&q>last.q&&q<3550,'两次都要同时有冰和液态水，且第二次累计吸热更多。','增加的能量用于熔化，冰减少、水增加，温度维持在 0 ℃。');
    }),
  12: experiment('沸腾 · 调气压看平台','从 80 ℃ 开始，以恒定有效功率加热纯水，观察温度上升到平台的时刻。',
    [pick('alt','环境',['标准大气压','较低气压，此处沸点 95 ℃']),range('t','时间',0,60,10,'s')],
    '在较低气压下，选出刚开始沸腾的时刻。',
    '设有效热功率为 210 W，水为 100 g，未烧干，忽略容器吸热和散热。仅作仿真。',
    ({alt,t})=>{
      const bp=100-5*alt, start=2*(bp-80), temp=x=>Math.min(bp,80+x/2);
      return result([['温度',unit(temp(t),'℃')],['状态', t<start?'升温中':t===start?'开始沸腾':'持续沸腾']],
        curve('水温','℃','时间 / s',0,60,t,temp),alt===1&&t===start,
        '找到曲线由斜线转水平的第一个时刻。','每秒升高 0.5 ℃，30 s 时达到 95 ℃，之后继续吸热汽化。');
    }),
  13: experiment('霜与冰 · 追踪中间状态','同样从水蒸气变成冰，可以经历不同路径。切换观测记录，识别每步变化。',
    [pick('path','观测到的过程',['蒸气先变水滴再结冰','蒸气直接形成冰晶','冰直接变成蒸气']),
     pick('stage','跟踪时刻',['开始','完成第一步','全部完成']),
     pick('answer','直接相变名称',['凝固','凝华','升华','经历两步']),pick('energy','与外部交换',['吸热','放热'])],
    '选择冻衣在冰未熔化时直接变干的路径，判断相变和热量方向。',
    '模型追踪同一份水，完全转化后比较各阶段物态，不代表过程实际时长。图表按阶段列出 10 g 水的三态分配。直接转化时，第一步完成即为终态。',
    ({path,answer,energy,stage=2})=>{
      const phase=[[0,1,2],[0,2,2],[2,0,0]][path][stage];
      return result([['起始',path===2?'冰':'水蒸气'],['液态阶段',path===0?'有':'无'],['终态',path===2?'水蒸气':'冰']],
        bars('所选阶段质量分布','g',['水蒸气','水滴','冰'].map((name,i)=>[name,i===phase?10:0])),path===2&&answer===2&&energy===0,
        '先确定起点是冰、终点是水蒸气。跨过液态直接转化，需要吸收能量。','固态直接变为气态是升华。逆过程为凝华。');
    }),
  14: experiment('锅盖 · 划出称量边界','冷却后比较同一装置。起初有 200 g 液态水，后来一部分离开原液面，部分凝在盖上，其余散到外面。',
    [range('lost','离开原液面的水',10,60,30,'g',5),range('returnPct','凝在盖上的比例',0,100,40,'%',10),range('answer','实际逸出质量',0,60,0,'g')],
    '使锅内水减少 40 g，盖上凝水达到 30 g 或更多，给出逸出装置的质量。',
    '仅做质量账，不涉及实际加热。忽略装置末态残留水蒸气和初始空气中水分变化，不重复计蒸发后回流的水。',
    ({lost,returnPct,answer})=>{
      const lid=lost*returnPct/100;
      return result([['锅内余水',unit(200-lost,'g')],['盖上水',unit(lid,'g')]],
        bars('装置内水的总质量','g',[['开始',200],['冷却后',200-lost+lid]]),
        lost===40&&lid>=30&&same(answer,lost-lid),'先看盖上水是否够多，再从 200 g 中减去锅内和盖上的水。','从原液面减少的水中扣掉盖上的水，才是模型中向外散失的部分。');
    }),
  93: experiment('计时偏差 · 校正回波','用 34 m 外的竖直反射墙校准设备。已知声速 340 m/s，仪器总计时 210 ms。先从校准记录推断固定延迟。',
    [range('d','估计固定延迟',0,20,0,'ms'),pick('route','第二次记录的路径',['直达','同地收发的回声']),range('guess','目标距离',0,150,34,'m')],
    '第二次从同一地点发出并收到回声，总计时 410 ms。选路径，输入推得的固定延迟并估测距离。',
    '假定两次测量声速与设备延迟不变，反射墙静止，发射和接收位置重合。时间为仪器测得的总时长。',
    ({d,route,guess})=>{
      const dist=ms=>.34*(ms-d)/(route+1);
      return result([['校准理论往返','200 ms'],['第二次传播',unit(410-d,'ms')]],
        curve('推断的目标距离','m','总计时 / ms',d,410,410,dist),d===10&&route===1&&guess===68,
        '先计算 210−200，再从第二次计时中扣去延迟。往返路程是目标距离的两倍。','固定延迟 10 ms，声波传播 0.40 s，距离 340×0.40÷2 = 68 m。');
    })
};

investigations[10].scan={key:'t',label:'观察趋稳',delay:110};
investigations[11].scan={key:'q',label:'逐步吸热',delay:40};
investigations[12].scan={key:'t',label:'加热演示',delay:110};

export function mountInvestigation(host,id) {
  if(!investigations[id]) throw new RangeError('未知实验');
  return mountReadingLab(host,investigations[id]);
}
