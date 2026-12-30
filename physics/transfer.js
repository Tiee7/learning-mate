import {quantity,dimensions as d} from './applied.js';

// Real contexts, synthetic measurements. No household wiring or physical operation.
const choice=(source,question,options,proof)=>({source,question,type:'choice',options,proof});
const design=(source,question,proof)=>({source,question,type:'design',proof});
const fixed=(value,places=2)=>Number(value.toFixed(places)).toString();
const item=(title,value)=>[title,value];
const pick=(key,title,values,initial)=>({key,title,values,initial});
const track=(key,title,min,max,step,unit,initial)=>({key,title,min,max,step,unit,initial});

export function heater({mode,mass,time}){
  const r=[36,12,8][mode];
  const current=12/r;
  const p=12*current;
  const gain=t=>.8*p*t/(mass*4.2);
  const water=.8*p*time;
  return {current,p,water,t:20+gain(time),r,
    stats:[item('总电流',fixed(current,3)+' A'),item('水吸热',fixed(water)+' J'),item('末温',fixed(20+gain(time))+' ℃')],
    record:['串联','仅 12 Ω','并联'][mode]+' · '+mass+' g · '+time+' s',
    chart:{axis:'加热时间 / s',measure:'温升 / ℃',xMax:360,at:time,yMax:13,y:gain,target:4},
    warning:current>1.2?'总电流超过 1.20 A，只显示理论预测，不能选为合格方案。':''};
}

export function pump({motor,h,time}){
  const current=[1,1.25,2][motor], efficiency=[.4,.5,.4][motor],power=12*current;
  // In this ideal model g=10 N/kg, and 1 L of water has mass 1 kg.
  const flow = power*efficiency/(10*h), duration=12/flow, cost=duration*power;
  return {flow,power,current,efficiency,duration,cost,volume:time*flow,
    stats:[item('已提升',fixed(flow*time,3)+' L'),item('累计输入',power*time+' J'),item('运送 12 L',fixed(duration)+' s')],
    record:'泵'+['甲','乙','丙'][motor]+' · '+h+' m · '+time+' s',
    chart:{axis:'运转时间 / s',measure:'累计水量 / L',xMax:150,at:time,yMax:Math.ceil(150*flow),y:t=>t*flow,target:12}};
}

export function station({panel,hours,time}){
  const p=[16,24,32][panel], load=24+3*hours, supply=p*3*.8;
  // The day starts at noon. The lamp starts six hours later.
  const use=t=>t+3*Math.max(0,Math.min(t-6,hours));
  const balance=supply-load;
  return {p,load,supply,balance,
    stats:[item('本日可用电能',fixed(supply)+' W·h'),item('累计耗电',fixed(use(time))+' W·h'),
      item('全天结余',fixed(balance)+' W·h')],
    record:p+' W · 夜灯 '+hours+' h · 已过 '+time+' h',
    chart:{axis:'自中午起 / h',measure:'累计耗电 / W·h',xMax:24,at:time,yMax:80,y:use,target:supply},
    warning:balance<0?'全天电能不足。负值的绝对值是缺口，图上仍显示完整用电需求。':''};
}

function compare(a){
  if(!a) return '先用「记录」保留第一种方案，切换方案后直接核验。';
}
export const scenarios=[
  {
    key:'heat',name:'水样预热',source:77,links:[53,73,75,77],
    title:'水样要在六分钟内升温至少 4 ℃，电流又不能超限，哪种方案可行？',
    background:'实验室为一杯水样设计虚拟预热台。直流电源恒为 12 V，两只定值电阻分别为 12 Ω 与 24 Ω。水初温 20 ℃，质量 200 g，比热容 4200 J/(kg·℃)。热量的 80% 传给水，方案要求总电流不超过 1.20 A。',
    boundary:'只作仿真。忽略电源内阻，电热丝电阻与热效率不随温度变化，水温均匀且无物态变化。橙线表示目标温升。数学模型可越过电流限制作比较。',
    controls:[pick('mode','接入方案',['两电阻串联','只用 12 Ω','两电阻并联'],0),track('mass','水的质量',100,300,25,'g',200),track('time','加热时间',0,360,10,'s',360)],
    read:heater,solve:(before,s)=>{
      const msg=compare(before);
      if(msg) return msg;
      if(before.mass!==200||s.mass!==200||before.time!==360||s.time!==360) return '两次都用 200 g 水、360 s 加热时间。';
      if(before.mode===s.mode) return '请切换为另一种接法后核验。';
      if(heater(s).current>1.2) return '升温达标仍要核对电流限值。并联使总电阻减小。';
      if(heater(s).t<24) return '检查末温是否至少达到 24 ℃，串联会降低总功率。';
      return '';
    },
    tasks:[
      choice(53,'为比较接法对升温效果的影响，第一轮如何控制条件？',[
        ['只换接法，保持质量、初温、时长和效率相同',''],
        ['串联用小杯，并联用大杯','质量也影响温升，无法单独归因。'],
        ['每轮加热到同样温度，再比较温升','把待观察的温升固定住了。']],
        '相同条件下比较同样时长的升温量。'),
      quantity(73,'仅用 12 Ω 时，360 s 内电源的输出功率是多少？',12*12,12,d.power,
        '恒压纯电阻，P = U²/R = 12 W。时间不影响此处的功率。',[[4320,'乘上时间后是电能，问题要的是功率。']]),
      quantity(53,'沿用仅接 12 Ω 的方案，给 200 g 水加热 360 s，理论温升多少？',12*360*8,10*840,d.temperature,
        '电能 4320 J，水吸热 3456 J。只求温升，3456÷(0.2×4200) ≈ 4.1 ℃。',[[5.1,'先扣掉没有进入水的 20% 能量。'],[24.1,'末温含初温，题目问增加了多少。']]),
      choice(77,'并联后总电阻 8 Ω。组员说功率更大就一定合格，哪条证据能否定？',[
        ['总电流 1.50 A，超过题设上限 1.20 A',''],['电流仍是 1 A，功率不变','0.50 A 的支路也会从电源取电。'],
        ['两支路各分得 6 V','并联两端电压相同，均为 12 V。']],
        '比较总电流与上限。并联时升温快，但不符合约束。'),
      design(75,'先在模拟台记录一个不合格方案。仅换接法，保留 200 g 和 360 s，满足温升至少 4 ℃ 且电流不超过 1.20 A，再核验。',
        '只用 12 Ω 时电流 1 A，水温升约 4.11 ℃。串联升温不足，并联电流超限。')
    ]
  },
  {
    key:'water',name:'雨水提升',source:95,links:[31,45,52,75,95],
    title:'要把收集的雨水送上屋顶，最快的泵一定最省电吗？',
    background:'屋顶花园每次需要 12 L 雨水，提升 4 m。三台泵均接 12 V 稳压直流电源。甲 1 A、效率 40%，乙 1.25 A、效率 50%，丙 2 A、效率 40%。水密度 1 kg/L，g 取 10 N/kg。',
    boundary:'模型采用恒定平均效率。水的起止速度相同，出入口气压相同，各项损耗已包含在效率中。图示为连续泵水，橙线为 12 L，达到目标时应停止累计耗电。',
    controls:[pick('motor','泵的规格',['甲 · 1 A','乙 · 1.25 A','丙 · 2 A'],2),track('h','提升高度',2,5,1,'m',4),track('time','运行时间',0,150,1,'s',50)],
    read:pump,solve:(before,s)=>{
      const msg=compare(before);
      if(msg) return msg;
      if(before.h!==4||s.h!==4) return '两台泵都要提升 4 m。';
      if(before.motor!==2||before.time!==50) return '先记录丙泵送到 12 L 的那一刻。';
      if(s.motor===2) return '切换到另一台泵，寻找用电更少的可行方案。';
      if(s.time>90) return '超过规定的 90 s。';
      if(Math.abs(pump(s).volume-12)>1e-7) return '沿时间轴找到累计水量恰为 12 L 的时刻。';
      if(pump(s).cost>=pump(before).cost) return '请比较完成任务所耗电能，而不是单看输入功率。';
      return '';
    },
    tasks:[
      choice(31,'给出的 12 L 雨水重多少？',[['120 N',''],['12 N','把体积换成质量后，还应乘以 g。'],['120 kg','kg 表示质量，不是重力单位。']],'质量为 12 kg，重力为 12×10 N。'),
      quantity(45,'忽略水的动能变化，将这批水提高 4 m 的有用功是多少？',120*4,1,d.heat,
        '有用功为重力与竖直高度的乘积，120×4 = 480 J。',[[48,'先把质量换成重力再乘高度。']]),
      quantity(75,'乙泵完成一次任务需要多长时间？',480*2,15,d.duration,
        '乙输入功率 12×1.25 = 15 W，有用功率 7.5 W，需要 480÷7.5 = 64 s。',[[32,'15 W 是电输入，只有一半成为有用功率。']]),
      choice(52,'甲与丙效率相同，但甲更慢。完成相同任务，若没有待机耗电，谁用电更多？',[
        ['两者相同，都是 1200 J',''],['甲工作时间长，必定更多','甲的输入功率仅为丙的一半。'],['丙输入功率大，必定更多','丙所需时间也更短。']],
        '完成同样的 480 J 有用功，分别除以 40%，两者耗电相同。'),
      design(95,'在 4 m 高度先记录丙泵刚送完 12 L 的时刻。再换泵，停在恰好送完 12 L 的时刻，用时不超过 90 s 且耗电更少。',
        '丙需 50 s，输入 1200 J。乙需 64 s，输入 960 J，省 240 J。甲需 100 s，超时。')
    ]
  },
  {
    key:'light',name:'观测站供电',source:92,links:[62,73,74,91,92],
    title:'夜间照明与全天通信共用电源，怎样核算一天的缺口？',
    background:'山地观测站由 6 V 稳压直流电源供电。模型灯等效为 12 Ω，每晚开启 10 h。通信模块等效为 36 Ω，全天运行。二者并联。每天有 3 h 等效满功率日照，发电到负载可用能量的综合效率为 80%。',
    boundary:'负载按定值电阻计算，储能容量足够，忽略额外待机消耗。图中橙线为全天能量预算，不能据此判断瞬时供电安全。时间从中午算起，灯在第 6 小时开启。',
    controls:[pick('panel','组件额定功率',['16 W','24 W','32 W'],0),track('hours','夜灯开启',6,12,1,'h',10),track('time','自中午起',0,24,1,'h',24)],
    read:station,solve:(before,s)=>{
      const msg=compare(before);
      if(msg) return msg;
      if(before.hours!==10||s.hours!==10||before.time!==24||s.time!==24) return '统一夜灯 10 h，观察至第 24 小时。';
      if(before.panel!==0) return '请记录 16 W 组件的全天缺口作基线。';
      if(station(s).balance<0) return '供电依然不足，检查综合效率。';
      if(s.panel===2) return '32 W 够用。试试有没有额定功率更小也达标的候选方案。';
      return '';
    },
    tasks:[
      choice(62,'灯关闭后通信模块仍正常工作，已知电源始终稳压。该模块两端电压怎样？',[
        ['仍为 6 V',''],['变为 0 V','只有灯支路断开，另一条支路仍然闭合。'],['从 3 V 上升到 6 V','并联时电压不会被平分。']],
        '并联两个支路接在同一对节点上，灯开关不改变通信模块的端电压。'),
      quantity(73,'夜灯开启、通信模块工作时，干路电流是多少？',6*36+6*12,12*36,d.current,
        '两支路分别为 1/2 A 和 1/6 A。相加得 2/3 A，最后按所选单位舍入。',[[0.5,'还要加上全天工作的通信模块电流。']]),
      quantity(74,'每天开灯 10 h，通信模块运行 24 h，两者每天共需多少电能？',3*10+24,1000,d.electricity,
        '灯与通信模块的功率分别是 3 W 和 1 W。一天消耗 30+24 = 54 W·h。',[[0.04,'不要只计算开灯期间的通信耗电。']]),
      choice(91,'用 16 W 组件，认为每天能向负载提供 48 W·h，有什么遗漏？',[
        ['没有计入转换损耗，实际可用 38.4 W·h',''],['应改为乘 24 h','全天并不都相当于满功率日照。'],['应除以效率，得到 60 W·h','已知输入求输出，要乘效率。']],
        '16×3×0.8 = 38.4 W·h，少于一天所需 54 W·h。'),
      design(92,'先记录 16 W、开灯 10 h、观察至第 24 小时的基线。再选能满足全天能量预算的最小候选组件。',
        '24 W 组件可供 57.6 W·h，结余 3.6 W·h。32 W 也能满足需求，但不符合最小规格要求。')
    ]
  }
];
for (const scenario of scenarios) scenario.tasks.forEach((q,i)=>{
  q.key=scenario.key+(i+1);
  q.level=i+1;
  q.scenario=scenario.key;
});
export function initial(scenario){
  return Object.fromEntries(scenario.controls.map(c=>[c.key,c.initial]));
}
export function validate(scenario,state){
  for (const {key,min,max,step,values} of scenario.controls){
    const v=state?.[key];
    if(!Number.isInteger(v)||(values ? !Object.hasOwn(values,v) : v<min||v>max||(v-min)%step!==0))
      throw new RangeError('控制值超出实验范围');
  }
  return state;
}
