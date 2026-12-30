// Neither this timeline nor the preview owns a second set of chemistry data.
// Every numerical snapshot replays actions from the independent textbook.
import '../../interactive/investigations.js';

export const fps = 25;
export const beat = 85;
export const motion = 19;
export const settle = 24;
export const compositionId=(id,format)=>'Ch'+id+'-'+format;
export const formats = {
  tall: {width: 1080, height: 1920},
  wide: {width: 1920, height: 1080},
};

// A cue contains the model actions since the last pause, then a short screen note.
// The first identifier always means a textbook CH number, never an audio file.
const cue = (id, reference, title, limit, steps, photo) =>
  ({id, reference, title:title.replace('|',''), lines:title.split('|'), limit, steps, photo});
const definitions = [
  cue('01','九上 1.1','冰化成水，|变了什么？','生成情境图 · 仅比较物态',[
    [[], '冰块边缘出现液态水。'],
    [[], '固态和液态的水|都由水分子构成。'],
    [[], '熔化没有生成新物质，属于物理变化。'],
  ], 'ice'),
  cue('03','九上 1.2','水温怎样影响|糖溶解的快慢？','模拟用时 · 水量和糖量相同',[
    [[], '乙组同时变了三个条件。'],
    [[1], '先让两组搅拌速度相同。'],
    [[2], '糖的粒度也相同，只差水温。'],
    [[3,3,3], '此例中，温水组平均少用 12 秒。'],
    [[], '溶解用时不能说明|最多能溶多少。'],
  ]),
  cue('08','九上 3.1','汽化时分子|会拆开吗？','只追踪四个水分子的去向',[
    [[], '甲、乙、丙、丁都在液相。'],
    [[0,2], '甲和丙进入气相。'],
    [[1,3], '四个分子都进入气相。'],
    [[2,0], '两个分子回到液相，组成始终不变。'],
  ]),
  cue('10','九上 3.2','电子转移，|电荷怎么变？','电荷计数 · 不表示反应历程',[
    [[], '核内质子数|与核外电子数相等。'],
    [[0], '转移一个电子，正负电荷仍相抵。'],
    [[1], '镁原子失去两个电子，两个氯原子各得一个。'],
  ]),
  cue('14','九上 4.3','括号外的数字|管到哪？','按化学式计数 · 不按分子计数',[
    [[], '下标 3 作用于|整个硫酸根。'],
    [[0], '一个硫酸根中|有四个氧原子。'],
    [[1], '系数作用于整个化学式。'],
    [[1], '分别求硫和氧的原子数，再相加。'],
  ]),
  cue('17','九上 5.1','气体转走，|质量去哪了？','虚拟双室 · 已扣除容器质量',[
    [[], '两室整体与外界|没有物质交换。'],
    [[0,0,0], '气体还在主室，主室质量不变。'],
    [[1], '转走多少，主室就减少多少。'],
    [[1,1], '只看主室，读数比初始小。'],
    [[2], '把接收室也计入，总质量没有改变。'],
  ]),
  cue('18','九上 5.2','配平时，|什么不能改？','水通电分解 · 仅示意原子计数',[
    [[], '四个水分子中，氢、氧原子各几个？'],
    [[0,0,1], '把一半原子分给产物，核对余量。'],
    [[0,0,1], '原子数不变，分子数可以改变。'],
    [[2], '同时约简系数，保留化学式的下标。'],
  ]),
  cue('20','九上 6.1','同是碳，|为什么不同？','生成情境图 · 外观不能证明结构',[
    [[], '左侧是石墨，右侧是切磨过的金刚石。'],
    [[], '石墨具有层状结构，层间容易滑动。'],
    [[], '金刚石中碳原子|构成三维网状结构。'],
  ], 'carbon'),
  cue('30','九下 8.2','析出多少，|就增重多少？','反应中途的读数 · 铁取 56，铜取 64',[
    [[], '铁与硫酸铜溶液反应。'],
    [[0], '固体失去铁，同时得到铜。'],
    [[0], '固体净增量等于|铜与铁的质量差。'],
    [[1], '溶液减少的质量|与固体增量相同。'],
  ]),
  cue('34','九下 9.2','回温能找回|滤走的晶体吗？','虚拟甲 · 80 g 水 · 无水晶体',[
    [[], '溶液起初已饱和。'],
    [[0], '降温后，一部分溶质结晶。'],
    [[0], '继续降温，能溶解的质量更小。'],
    [[2], '滤走晶体，假设不损失母液。'],
    [[1,1], '回温后还能再溶，但晶体已经滤走。'],
  ]),
  cue('35','九下 9.3','加水后质量分数|一定下降吗？','恒温 · 每 100 g 水最多溶 10 g 甲',[
    [[], '未溶的甲不计入溶液质量。'],
    [[0], '还有余固，增加的水能继续溶解甲。'],
    [[0], '恰好全部溶解，溶液仍饱和。'],
    [[0], '再加水，已溶的甲不变，|质量分数下降。'],
  ]),
  cue('38','九下 10.1','酚酞无色|就一定中性吗？','25 ℃ · 酚酞变色约在 pH 8.2–10',[
    [[], '两份水样中的酚酞都无色。'],
    [[0], '甲的 pH 小于 7，呈酸性。'],
    [[1], '乙的 pH 大于 7，低于明显变色范围。'],
    [[3], '乙呈碱性。颜色相同，|酸碱性可以不同。'],
  ]),
  ...['40','42'].map(id=>{
    const acid=id==='40';
    return cue(id,acid?'九下 10.2':'九下 10.3',
      acid?'中和后|一定呈中性吗？':'哪些离子|进入了沉淀？',
      acid?'稀盐酸与氢氧化钠 · 忽略水的电离':'满足沉淀条件 · 忽略微量溶解',
      [
        [[1], '看清反应前各离子的|相对份数。'],
        [[2], '钠离子和氯离子|仍分散在溶液里。'],
        [[0], acid?'氢离子与氢氧根一一结合。':'钙离子和碳酸根|形成碳酸钙。'],
        [[0,0], acid?'氢离子有剩余，溶液仍呈酸性。':'剩余碳酸根仍留在溶液中。'],
        [[], acid?'净电荷为零，溶液仍可呈酸性。':'算上旁观离子，溶液整体电中性。'],
      ]);
  }),
];

export const scenes = definitions.map(({steps,...def})=>{
  const panel=globalThis.chemInvestigations[def.id];
  if(!panel&&!def.photo)throw Error('Missing investigation '+def.id);
  let state=panel?.start;
  const stops=steps.map(([ops,note],i)=>{
    for(const index of ops){
      const act=panel.actions[index];
      if(!act.allowed(state))throw Error('Illegal step in CH'+def.id);
      state=act.change(state);
    }
    const lines=note.includes('|')?note.split('|'):note.split(/(?<=，)/u);
    return {state,read:panel?.read(state),note:lines.join(''),lines,frame:i*beat};
  });
  if(panel&&!stops.at(-1).read.done)throw Error('Unfinished CH'+def.id);
  return {...def,stops,duration:stops.length*beat};
});

export function sample(scene,frame) {
  const i=Math.max(0,Math.min(scene.stops.length-1,Math.floor(frame/beat)));
  const elapsed=frame-i*beat;
  const p=Math.min(1,Math.max(0,elapsed/motion));
  return {i,now:scene.stops[i],prev:scene.stops[Math.max(0,i-1)],mix:i?p*p*(3-2*p):1};
}
