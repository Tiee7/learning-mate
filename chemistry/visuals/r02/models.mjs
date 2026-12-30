// A numbers follow the original recordings, independently of CH lesson numbers.
import '../../interactive/models.js';
import {evidence} from './evidence.mjs';
import {fps,formats} from '../src/cues.mjs';
export {fps,formats};
export const hold=5*fps;
export const key=id=>'A'+String(id).padStart(2,'0');
const preset=(value,mode=0)=>({value,mode});
const pick=(label,choices)=>({label,choices});
const range=(label,min,max,step,modes)=>({label,min,max,step,modes});
export const lessons=[
  {
    id:6,ref:'2.2 · CH06',title:'氧气',question:'黑色固体能证明什么？',
    photo:'铁丝与黑色样品',intro:'看到黑色固体，能直接判断它的成分吗？',
    limit:'只读教师记录，不点火、不闻气体。',
    control:pick('比较课堂记录',['木炭','硫','细铁丝']),
    steps:[preset(0),preset(1),preset(2)],
    quiz:['铁丝实验中，瓶底防护主要针对什么？','吸收二氧化硫','降低局部过热破裂的风险',1,
      '混淆了两组实验。硫燃烧会生成二氧化硫，铁丝燃烧没有硫源。','高温熔融物可能溅落。水或细沙有助于保护瓶底。'],
  },
  {
    id:7,ref:'2.3 · CH07',title:'制取氧气',question:'先收得多，最终也多吗？',
    photo:'工业空气分离装置外景',intro:'工业上可分离空气得到氧气。换成化学反应，怎样区分速率和总量？',
    limit:'等量过氧化氢，同一反应，无损失。同温同压比较。',
    control:range('模拟经过时间（秒）',0,80,2),
    steps:[0,20,40,80].map(t=>preset(t)),
    quiz:['只知道乙先收满 30 mL，就能证明什么？','这段时间内乙平均产气更快','乙用的一定是催化剂',0,
      '反应变快还可能有别的原因。要检验催化作用，还需控制条件，核查反应前后自身的质量和化学性质。','相同体积用时更短。等量原料沿同一反应充分转化后，总产量仍相同。'],
  },
  {
    id:8,ref:'实验活动 1 · CH07',title:'氧气的实验室制取与性质',question:'压强降低就会倒吸吗？',
    photo:'空集气瓶外观',intro:'瓶子外观不能证明氧气已收满。读安全记录，还要看水路和压差。',
    limit:'虚拟风险判断。压强用相对值，外压取 100。',
    control:range('内压相对值',90,110,1,['水路相通','水路断开']),
    steps:[preset(100),preset(105),preset(97),preset(92),preset(92,1)],
    quiz:['水路相通，内压低于外压，能断言热玻璃立即破裂吗？','一定立即破裂','有风险，结果取决于其他条件',1,
      '把风险说成了必然。还要看水能否到达热端、温差和玻璃情况。','内外压差可能使水回流。若热玻璃局部骤冷，就有破裂风险。'],
  },
  {
    id:9,ref:'3.1 · CH08',title:'分子和原子',question:'一升温，间距就变大吗？',
    photo:'静置的自行车轮胎',intro:'轮胎会形变。先用一定量理想气体，分别固定体积和压强。',
    limit:'无反应，基准 300 K。数值均为相对基准的倍数。',
    control:range('绝对温度（K）',270,360,5,['体积固定','压强固定']),
    steps:[preset(300),preset(330),preset(360),preset(360,1),preset(300,1)],
    quiz:['一定量气体保持体积不变，升温时压强为何升高？','分子运动平均更快，撞壁作用增强','分子数增多，彼此间距增大',0,
      '封闭且不反应，粒子数守恒。体积也固定时，平均数密度不变。','平均每次撞壁的冲量增大，单位面积上碰撞也更频繁。不能据此断言轮胎必然破裂。'],
  },
  {
    id:10,ref:'3.2 · CH09–10',title:'原子结构',question:'中子也算进核电荷吗？',
    photo:'假设气球内充有氦气',intro:'先看一个氦原子。气球的个数不能代表原子里的电子数。',
    limit:'只比较中性原子。格子计数，不表示电子轨道。',
    control:pick('切换中性原子',['氦-4','氢-1','氢-2','钠-23']),
    steps:[0,1,2,3].map(i=>preset(i)),
    quiz:['一个钠-23 原子有 11 个质子，核电荷数是多少？','23','11',1,
      '23 是质量数。中子不带电，不计入核电荷数。','原子核有 11 个质子。中性原子含 11 个电子，该原子的相对原子质量约为 23。'],
  },
].map((lesson,i)=>({...lesson,code:key(lesson.id),duration:(lesson.steps.length+2)*hold,
  steps:[...lesson.steps,{compare:true}],
  crop:i<4?[i%2,Math.floor(i/2)]:null}));
const rows=[
  ['木炭','在空气中发红','在氧气中发出白光','已达到着火条件。氧气支持燃烧，不能当燃料。'],
  ['硫','空气中火焰淡蓝、微弱','氧气中火焰明亮、蓝紫','水可吸收部分二氧化硫，减少逸散。气体有害，不能凑近闻。'],
  ['细铁丝','氧气中燃烧时火星四射','反应后可见黑色固体','本例产物为四氧化三铁，颜色不足以鉴定。水或沙有助于保护瓶底。'],
];
const isotopes=[[2,2],[1,0],[1,1],[11,12]];
const check=(condition)=>{if(!condition)throw new RangeError('超出模型范围')};
export function read(lesson,{value:v,mode:m=0,compare=false}){
  if(compare){
    check(compare===true&&v===undefined&&m===0&&Object.hasOwn(evidence,lesson.id));
    return evidence[lesson.id];
  }
  const c=lesson.control;
  check(Number.isInteger(v)&&Number.isInteger(m)&&m>=0&&m<(c.modes?.length??1));
  check(c.choices?v>=0&&v<c.choices.length:v>=c.min&&v<=c.max&&(v-c.min)%c.step===0);
  switch(lesson.id){
    case 6: {
      const [name,air,oxygen,note]=rows[v];
      return {name,air,oxygen,note};
    }
    case 7: {
      const [slow,fast]=globalThis.chemModels[6].run(v,0).table.map(row=>parseFloat(row[1]));
      const note=!v?'乙组用催化剂加速分解，甲组不加。比较同一体积的收集用时。':
        v<40?'乙此时累计更多，不能据此比较最终总量。':
        v<80?'乙已达终点，甲仍在产气。收集前 30 mL，乙只用甲一半的时间。':
        '都已充分分解，两组最终均为 60 mL。产气快慢与最终总量要分开看。';
      return {slow,fast,note};
    }
    case 8: {
      // Static head only. No losses, capillarity, inertia or gas replenishment.
      const delta=100-v,head=5,connected=m===0;
      const state=!connected?'断开':delta<=0?'无上升驱动力':delta<head?'未达参考高度':delta===head?'恰好平衡':'超过参考压差';
      const note=!connected?'缺少连续水路。即使外压较大，水也不能沿该路径回流。':
        delta<=0?'内压不低于外压。只看两侧压差，水不会被推到外液面以上。':
        delta<head?'水可高于外液面，但压差还不足以支持参考高度的水柱。':
        delta===head?'理想静态模型中压差刚好支持参考水柱，不能推断已越过它。':
        '压差足以支持更高水柱。水若接触热玻璃，有骤冷破裂风险。';
      return {delta,head,connected,state,note};
    }
    case 9: {
      const ratio=v/300,speed=Math.sqrt(ratio),volume=m?ratio:1;
      // Same gas at equilibrium. Flux per area and mean normal impulse are relative values.
      const density=1/volume,flux=density*speed,pressure=ratio/volume;
      const note=v===300?'两种情形从同一状态比较。先改变温度，再切换固定条件。':
        m?'压强保持不变，体积随绝对温度改变。粒子数不变，平均间距会变。':
        v>300?'每单位体积的分子数不变。分子平均更快，撞壁更频繁，压强升高。':
        '每单位体积的分子数不变。分子平均变慢，压强降低。';
      return {volume,speed,density,flux,pressure,note};
    }
    case 10: {
      const [p,n]=isotopes[v],atom=globalThis.chemModels[8].run(p,n);
      const e=Number(atom.value),mass=atom.table[1][1];
      const note=['氦原子的第一层有两个电子，已排满。','普通氢原子核内只有一个质子，没有中子。','与氢-1 相比多一个中子。核电荷数不变，质量数增加 1。','质量数恰为 23。这个原子的相对原子质量约为 23，不写克。'][v];
      return {p,n,e,mass,note};
    }
    default: throw new RangeError('未知课号');
  }
}
export function atFrame(lesson,frame){
  check(Number.isInteger(frame)&&frame>=0&&frame<lesson.duration);
  const step=Math.floor(frame/hold),next=lesson.steps[step-1],prev=lesson.steps[step-2];
  const c=lesson.control;
  if(!next)return {step,params:null};
  if(next.compare||!prev||c.choices||prev.mode!==next.mode)return {step,params:next};
  const fraction=Math.min(1,(frame%hold)/fps/2);
  const value=prev.value+Math.round((next.value-prev.value)*fraction/c.step)*c.step;
  return {step,params:{...next,value}};
}

export function liveReading(lesson,params){
  const r=read(lesson,params);
  if(params.compare)return r.title+' · '+r.first+' / '+r.second;
  switch(lesson.id){
    case 6:return r.name+' · '+r.air+'，'+r.oxygen+'。';
    case 7:return params.value+' 秒 · 甲 '+r.slow+' mL，乙 '+r.fast+' mL';
    case 8:return '外压 − 内压 = '+r.delta+' · '+r.state;
    case 9:return '体积 '+r.volume.toFixed(2)+' 倍 · 压强 '+r.pressure.toFixed(2)+' 倍';
    case 10:return '质子 '+r.p+' · 中子 '+r.n+' · 电子 '+r.e+' · 质量数 '+r.mass;
  }
}
