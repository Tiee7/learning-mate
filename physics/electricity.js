// Each lesson is a deterministic model. read() is shared by the page and Node tests.
// The chart is generated from the same quantities as the numerical readout.
const range = (key, label, min, max, initial, unit = '', step = 1) =>
  ({ key, label, min, max, initial, unit, step });
const pick = (key, label, options, initial = 0) => ({ key, label, options, initial });
const topology = pick('parallel', '连接方式', ['串联', '并联']);
const switchOf = (key, label, initial = 0) => pick(key, label, ['断开', '闭合'], initial);
const ohms = (key, label, initial = 10) => range(key, label, 5, 30, initial, 'Ω', 5);
const volts = (initial = 3) => range('u', '电源电压', 1, 6, initial, 'V');
const fixed = '理想直流电源，导线电阻忽略，电阻不随温度变化。';
const virtual = '只作虚拟判断。不要接触或改动真实家庭线路，涉及检修须由专业人员处理。';
const n = value => String(+value.toFixed(4));
const unit = (value, symbol) => `${n(value)} ${symbol}`;
const signed = value => value > 0 ? '+' + n(value) : n(value);
const same = (a,b) => Math.abs(a - b) < 1e-9;
const bars = (title, unit, entries) => ({ title, unit, entries });
// Plot y=f(x), with explicit domain, units, and a marker at the selected abscissa.
function curve(title, unit, xLabel, min, max, at, f, corners=[]) {
  const points = Array.from({ length: 121 }, (_, i) => {
    const x = min + (max - min) * i / 120;
    return [x, f(x)];
  });
  for(const x of corners) if(x>min&&x<max&&!points.some(([n])=>n===x)) points.push([x,f(x)]);
  if(corners.length) points.sort((a,b)=>a[0]-b[0]);
  return { title, unit, xLabel, min, max, at, y: f(at), points };
}
const result = (stats, chart, pass, hint, proof) => ({ stats, chart, pass: !!pass, hint, proof });
const experiment = (title, guide, controls, goal, boundary, read) =>
  ({ title, guide, controls, goal, boundary, read });

export function network({ parallel, u = 6, a, b, cut = 0 }) {
  // 正的定值电阻，开关在甲所在路径中。断开时电源电压落在断点上。
  // 直接由电阻求等效值，避免电源电压为零时误用 0/0。
  const us = cut ? u : 0;
  if (parallel) {
    const ia = cut ? 0 : u / a;
    const ib = u / b;
    return { ia, ib, i: ia + ib, ua: cut ? 0 : u, ub: u, us, r: cut ? b : a*b/(a+b) };
  }
  const i = cut ? 0 : u / (a + b);
  return { i, ia: i, ib: i, ua: a * i, ub: b * i, us, r: cut ? Infinity : a + b };
}

function meter(isA) {
  const label = isA ? '电流' : '电压';
  const symbol = isA ? 'A' : 'V';
  const limits = isA ? [0.6, 3] : [3, 15];
  const connection = isA ? '串入甲支路' : '并在甲负载两端';
  const pairs = isA ? [[7.5,30],[15,30]] : [[25,5],[15,15]];
  const setup = isA ? '甲乙并联在 3 V 直流电源上。' : '甲乙串联在 3 V 直流电源上。';
  const target = isA ? '甲支路电流' : '甲端电压';
  const other = isA ? '干路电流' : '电源电压';
  return experiment(label + '表的三十格',
    setup+'先判断接法与极性，再比较两档的分度值。从零开始数格，换一组电阻后复测。',
    [pick('wiring', '表的接法', [connection, isA ? '并在电源两端' : '串入回路',isA ? '串入干路' : '并在电源两端'], 2),
      pick('reverse', '极性', [isA ? '电流从正端流入' : '正端接高电势侧', '两端接反']),
      pick('pair','甲、乙电阻',pairs.map(([a,b])=>`甲 ${a} Ω，乙 ${b} Ω`)),
      pick('scale', '量程', limits.map(x => `0–${x} ${symbol}`), 1),
      range('answer', '我的读数', 0, limits[0], 0, symbol, limits[0] / 30)],
    (isA ? '测并联电路中甲支路的电流。' : '测串联电路中甲负载两端的电压。') +
      '使用能容纳示数的小量程，调出你的读数并核对。',
    '仅模拟理想表和定值电阻，不模拟器材损坏。正常测量时均在小量程内，每档 30 小格，答题滑块覆盖小量程。',
    ({ wiring, reverse, scale, answer, pair = 0 }) => {
      const limit = limits[scale], step = limit / 30;
      const [a,b] = pairs[pair];
      const problem = wiring===1
        ? (isA ? '理想电流表内阻为零，跨接电源会短路。仿真停止计算，切勿实物尝试。'
          : '理想电压表内阻无穷大，串入后电流为零。3 V 全部落在表两端，甲负载两端变成 0 V。')
        : reverse ? '正负端接反，指针可能反偏。请先检查极性。' : '';
      const stats = [['每小格', unit(step, symbol)]];
      const chart = { title: label + '表刻度', count:null, limit, unit: symbol, problem };
      if(problem) {
        stats.push(['表头','测量无效'], ['原因',wiring===1 ? (isA?'电源短路':'串入后断路') : '极性接反']);
        return result(stats, chart, false, problem, '');
      }
      const {i, ia, ua, ub} = network({parallel:isA, u:3, a, b});
      const value = isA ? (wiring===2 ? i : ia) : (wiring===2 ? ua+ub : ua);
      // 两组题设在任意量程下均落在整格刻线上。
      chart.count = Math.round(value / step);
      stats.push(['测量对象',wiring===2 ? other : target]);
      return result(stats, chart, !wiring && !scale && same(answer, value),
        wiring===2 ? `现在测的是${other}，请选择${target}。` :
          scale ? '同一示数用小量程，指针偏转格数更多。' : '先数整格，再乘每小格代表的量。',
        `${chart.count} 格 × ${n(step)} ${symbol}/格 = ${unit(value,symbol)}。表应${connection}。`);
    });
}

const circuits = {
  60: experiment('追踪电子的去向', '两个原本中性的导体小球各自与外界交换电子。先改一个，再看净电荷的符号。',
    ['a','b'].map((key,i) => pick(key, '甲乙'[i] + '与外界交换的电子',
      ['得到 3 个','得到 1 个','失去 1 个','失去 3 个','不交换'], i + 1)),
    '让两物体都带负电且带电量不同，再判断相互作用。', '单位 e 指元电荷的大小。带电时按相距足够远的小球判断电性。若一球中性，电荷重新分布也可使它被吸引。',
    ({a,b}) => {
      const x = [-3,-1,1,3,0][a], y = [-3,-1,1,3,0][b];
      const force = !x&&!y?'无静电力':!x||!y?'也可吸引':x*y>0?'排斥':'吸引';
      return result([['甲',signed(x)+' e'],['乙',signed(y)+' e'],['相互作用',force]],
        bars('净电荷','e',[['甲', x],['乙', y],['甲乙和',x+y],['外界变化',-x-y]]), x < 0 && y < 0 && x !== y,
        '得到电子使净电荷变负。别把电子个数当成正电荷数。','两者都得到电子，净电荷同号，互相排斥。');
    }),
  61: experiment('电流有完整路径吗', '虚拟电路中放入 10 Ω 的定值负载和 3 V 电源，比较通路、断路与短路。',
    [switchOf('on','开关'), pick('path','回路状态',['经过负载','导线断开','导线旁路负载'])],
    '让电流正常流过负载。', fixed + ' 短路时模型停止计算，绝不可用真实电源试验短路。',
    ({on, path}) => {
      const fault = on && path === 2, ok = on && path === 0;
      return result([['状态', fault ? '短路 · 停算' : ok ? '通路' : '断路'],['负载电流', fault ? '不显示' : ok ? '0.3 A' : '0 A']],
        fault ? null : bars('负载电流','A',[['当前',ok?0.3:0],['正常',0.3]]),
        ok, fault ? '旁路使电源两端被导线直接连通。' : '开关闭合且其余路径连续，电流才能通过负载。',
        '闭合路径经过负载，电流为 3 V ÷ 10 Ω = 0.3 A。');
    }),
  62: experiment('哪条路还能通过', '两个相同的 10 Ω 负载接在 6 V 电源上。只断开甲所在的那一段，比较乙的电流。',
    [topology, pick('cut','甲所在路径',['连通','断开'])],
    '让甲没有电流，乙仍有电流。', fixed+' 开关和甲负载串联。开关断开后，断点两端仍可有电压。',
    state => {
      const {ia,ib,us} = network({...state,a:10,b:10});
      return result([['甲',unit(ia,'A')],['乙',unit(ib,'A')],['完整路径',state.parallel?2-state.cut:1-state.cut],['开关两端',unit(us,'V')]],bars('两处电流','A',[['甲',ia],['乙',ib]]),
        !ia && ib,'串联只有一条路径，想想怎样才能让乙保留通路。','并联时，乙有自己通向电源的路径，电流仍为 0.6 A。');
    }),
  63: meter(true),
  64: experiment('查一查电流的去向', '固定 6 V 电源，比较电源出口以及电阻甲、乙中的电流。',
    [topology,ohms('a','甲电阻'),ohms('b','乙电阻',20)],
    '使甲的电流是乙的两倍，并验证两者的和等于总电流。',fixed,
    state => {
      const {i,ia,ib} = network(state);
      return result([['总电流',unit(i,'A')],['甲',unit(ia,'A')],['乙',unit(ib,'A')]],
        bars('三处读数','A',[['总',i],['甲',ia],['乙',ib]]),same(ia,2*ib) && same(i,ia+ib),
        state.parallel ? '并联电压相同。让甲电阻为乙的一半。' : '串联各处电流相等，支路须在并联中寻找。',
        '并联电路中，流入节点的电流等于各支路流出电流之和。');
    }),
  65: meter(false),
  66: experiment('电压如何分配', '虚拟电压表依次测电源与两个电阻两端的电压。先固定电源，再换连接方式。',
    [topology,volts(),ohms('a','甲电阻'),ohms('b','乙电阻',10)],
    '用 6 V 电源让甲分得 2 V，乙分得 4 V。',fixed,
    state => {
      const {ua,ub} = network(state);
      return result([['甲',unit(ua,'V')],['乙',unit(ub,'V')],['电源',unit(state.u,'V')],['测量节点',state.parallel?'甲乙均跨 P、Q':'甲跨 P、M，乙跨 M、Q']],
        bars('电压对照','V',[['电源',state.u],['甲',ua],['乙',ub]]),same(ua,2)&&same(ub,4)&&state.u===6,
        state.parallel ? '并联两端的电压相同。' : '串联时，电阻较大的那部分分得的电压也较大。',
        '甲乙电阻之比是 1∶2，流过它们的电流相同，分压之和为 6 V。');
    }),
  67: experiment('只改变导线的一项', '以材料甲、长 1 m、横截面积 1 mm² 的导线为基准。比较不同导线的电阻。',
    [pick('material','导线材料',['甲','乙']),range('length','长度',1,4,1,'m'),range('area','横截面积',1,4,1,'mm²')],
    '用材料甲，长度加倍的同时保持原电阻。', '温度固定，粗细均匀。乙的电阻率假设为甲的两倍，图示为相对值。',
    ({material,length,area}) => {
      const k = (1+material)*length/area;
      return result([['电阻比',n(k)+' 倍']],bars('相对基准电阻','倍',[['基准',1],['本次',k]]),
        !material&&length===2&&k===1,'同材料同温度，长度增加使电阻增大，增大横截面积会怎样？',
        '长度和横截面积同比例增大，两种影响抵消。');
    }),
  68: experiment('滑片向哪端移动', '从左到右是一段均匀的 20 Ω 电阻丝。滑片位置从左端起算。',
    [pick('terminals','选定的两端',['左端与滑片','右端与滑片','左端与右端']),range('pos','滑片位置',0,100,50,'%',5)],
    '选择右端与滑片，把接入电阻调到 5 Ω。', '滑片及连接线电阻忽略不计。没有模拟电路中的电流与额定值。',
    ({terminals,pos}) => {
      const r = x => [x/5,(100-x)/5,20][terminals];
      return result([['接入长度占比',n(r(pos)*5)+'%'],['接入电阻',unit(r(pos),'Ω')]],curve('接入电阻','Ω','从左起 / %',0,100,pos,r),
        terminals===1&&r(pos)===5,'观察滑片和右端之间还剩多长的电阻丝。','从左起 75%，右侧剩四分之一，接入 5 Ω。');
    }),
  69: experiment('让台灯在限制内调光', '6 V 电源给 12 Ω 的模拟灯供电，允许电流上限为 0.30 A。从串联电阻最大处开始试调。',
    [range('r','串联电阻',0,36,36,'Ω')], '把电流调至 0.25 A，并判断电流是否在限制内。',
    '用定值电阻模拟灯，超限时只做数值预警。实际灯丝电阻会随温度改变，不能仅从亮度读电流。',
    ({r}) => {
      const current = x => 6/(12+x);
      return result([['灯两端电压',unit(72/(12+r),'V')],['电流',unit(current(r),'A')],['状态',current(r)>0.3?'超限':'限制内']],
        curve('模拟电流','A','接入电阻 / Ω',0,36,r,current),same(current(r),0.25),
        current(r)>0.3?'电流超过限制。增大串联电阻。':'比较电流与目标，电流偏小可逐步减小接入电阻。',
        '接入 12 Ω 时，电流为 0.25 A，小于 0.30 A。试着找出允许电流对应的最小接入电阻。');
    }),
  70: experiment('留下能比较的两行数据','记录一次读数，再只改一个量。图上每条直线只适用于当前选定的电阻。',
    [volts(2),ohms('r','定值电阻')], '先点“记录读数”。只将电压或电阻中的一个加倍，再核对。',fixed+' 电阻直接接在电源两端。',
    ({u,r},previous) => result([['电流',unit(u/r,'A')],['电压',unit(u,'V')],['电阻',unit(r,'Ω')]],
      curve('电流','A','电压 / V',0,6,u,x=>x/r),previous && ((previous.u*2===u && previous.r===r)||(previous.u===u && previous.r*2===r)),
      !previous?'请先记录不超过 3 V 的起始读数。':r!==previous.r&&u!==previous.u?'两次电阻和电压都不同，无法单独判断影响。':
        '与最后一次记录相比，选择其中一项加倍。若起始值过大，先用较小值重新记录。',
      r===previous?.r?'电阻不变，电压加倍，电流也加倍。记录的是同一电阻的两组数据。':'电压不变，电阻加倍，电流减半。')),
  71: experiment('给电流设一个目标','先选电阻，再改变其两端电压。用 I = U/R 检查预测。',[volts(),ohms('r','电阻')],
    '在不低于 4 V 的电压下，得到 0.2 A 电流。',fixed,
    ({u,r}) => result([['电流',unit(u/r,'A')]],curve('电压固定时的电流','A','电阻 / Ω',5,30,r,x=>u/x),
      u>=4 && same(u/r,0.2),'先把电压设在 4–6 V，再用电压除以目标电流。',`${u} V ÷ ${r} Ω = 0.2 A。`)),
  72: experiment('找出未知电阻','调节待测电阻两端的电压。用两组不同的读数交叉检验你的计算。',
    [pick('part','待测元件',['定值电阻','模拟灯丝']),volts(),range('answer','估算电阻',1,30,10,'Ω')],
    '记录定值电阻的一组读数后换一个电压，求同一电阻的阻值。再换灯丝比较。',
    '理想电表。灯丝曲线只模拟热稳态时电阻随电压增大的趋势，没有使用实测数据。',
    ({part,u,answer},previous) => result([['电压表',unit(u,'V')],['电流表',unit(u/(part?8+2*u:20),'A')]],
      curve('电流表','A','电压 / V',0,6,u,x=>x/(part?8+2*x:20)),previous && !part && !previous.part && previous.u!==u && answer===20,
      part?'灯丝在不同温度下的电阻可能不同，不能直接求平均。':!previous||previous.part?'请先记录定值电阻第一组读数。':previous.u===u?'第二次测量须换一个电压。':'同次测量的电压除以电流，单位为欧姆。',
      '两次 U/I 相同。改变电压没有改变这个定值电阻。')),
  73: experiment('两只电阻合起来多大','把两只电阻看作一个整体，利用 6 V 电源和总电流推算等效电阻。',
    [topology,ohms('a','甲电阻'),ohms('b','乙电阻',20)], '用两个相同的电阻得到 5 Ω 的等效电阻。',fixed,
    state => {
      const {i,r} = network(state);
      return result([['总电流',unit(i,'A')],['等效电阻',unit(r,'Ω')]],
        bars('电阻比较','Ω',[['甲',state.a],['乙',state.b],['等效',r]]),state.a===state.b&&same(r,5),
        '两个相同的电阻并联，总电流为单个的两倍。','两个 10 Ω 电阻并联，总电流 1.2 A，等效电阻 5 Ω。');
    })
};

const energy = {
  74: experiment('一度电能用多久','比较同一台设备运行不同时长时的电能消耗。电能表示数从 38.5 kW·h 开始。',
    [range('p','电功率',100,1000,300,'W',100),range('h','运行时长',0,10,1,'h',0.5)],
    '选用功率小于 1 kW 的设备，恰好消耗 1 度电。','假设运行中电功率恒定，不计其他设备的耗电量。',
    ({p,h}) => {
      const e = p*h/1000;
      return result([['电能表',unit(38.5+e,'kW·h')],['耗电量',unit(e,'kW·h')],['折合焦耳',unit(e*3.6e6,'J')]],
        curve('累计用电量','kW·h','运行时间 / h',0,10,h,x=>x*p/1000),p<1000&&e===1,
        '度数看末、初示数之差。把瓦换成千瓦，再乘小时数。','1 kW·h 对应 3 600 000 J。同样耗一度电，功率越小时长越长。');
    }),
  75: experiment('铭牌上写的就是实际功率吗','一个纯电阻元件标着“6 V  3 W”。在不超过额定电压的范围内调节电压。',
    [volts(4)],'把实际功率降到 0.75 W。','假定阻值固定，不能推广到所有电子设备。',
    ({u})=>result([['阻值','12 Ω'],['实际电流',unit(u/12,'A')],['实际功率',unit(u*u/12,'W')]],
      curve('实际功率','W','实际电压 / V',0,6,u,x=>x*x/12),u===3,
      '电压降为原来一半时，电流也减半。再比较两者的乘积。','额定电压下功率为 3 W。电压减半后实际功率变为原来的四分之一。')),
  76: experiment('同样照明，哪种方案省电','某活动室有 10 盏 40 W 灯，每天需要 5 小时照明。选择同等照度的新灯，并安排每天的照明时间。',
    [pick('lamp','单灯功率',['40 W','24 W','16 W']),range('h','每天照明',1,8,6,'h')],
    '满足每天 5 小时的需求，30 天至少节省 30 度电。','同等照度是题设。只估算照明耗电量，不计采购费用和待机。',
    ({lamp,h})=>{
      const e = [40,24,16][lamp]*h*0.3;
      return result([['每月节省',unit(60-e,'kW·h')],['照明时间',h<5?'不足':'达标']],
        bars('30 天耗电量','kW·h',[['原方案',60],['新方案',e]]),h>=5&&60-e>=30,
        h<5?'缩短到不足 5 小时，无法满足需求。':'比较单灯功率 × 数量 × 时长，注意千瓦和瓦的换算。',
        '用满足照度需求的低功率灯具，能在保证照明时间的同时降低耗电量。');
    }),
  77: experiment('电流加倍，电热怎样变','选择恒定电流通过电阻的时长。记录第一组后，只改电流。',
    [range('i','电流',0.5,3,1,'A',0.5),ohms('r','电阻'),range('t','通电时间',5,30,10,'s',5)],
    '保持电阻和时间不变，让第二次产生的电热为最后一条记录的 4 倍。',
    'Q = I²Rt，电流与电阻不随时间改变。电热不能直接代替温升。',
    ({i,r,t},previous)=>result([['电热',unit(i*i*r*t,'J')],['发热功率',unit(i*i*r,'W')]],
      curve('电热','J','电流 / A',0,3,i,x=>x*x*r*t),previous && r===previous.r && t===previous.t && i===2*previous.i,
      !previous?'先记录一组电流不大于 1.5 A 的数据。':previous.r!==r || previous.t!==t?'电阻或时间变了，无法单独比较电流的影响。':
        '电热与电流的平方成正比。若原电流过大，可从较小的电流重新记录。',
      '同一电阻、相同时间，电流加倍时电热变成 4 倍。')),
  78: experiment('两种报警有什么区别','阅读故障记录中的一组模拟数据。比较流入与返回电流的大小，并观察是否出现过载标记。',
    [pick('caseId','数据组',['甲','乙','丙']),pick('answer','我发现的异常',['尚未判断','电流不平衡','负荷过大','上述两者都有'])],
    '找出存在电流不平衡、却没有过载标记的那组数据，并作出判断。',
    '此处仅识别异常类型，不给出保护器动作条件。' + virtual,
    ({caseId,answer})=>{
      const [a,b] = [[12,12],[5,4.9],[12,11.9]][caseId];
      return result([['流入',unit(a,'A')],['返回',unit(b,'A')],['两者之差',unit((a-b)*1000,'mA')],['过载标记',caseId===1?'无':'有']],
        bars('电流大小','A',[['流入',a],['返回',b]]),caseId===1&&answer===1,
        caseId!==1?'再找一组没有过载标记的数据。':'流入与返回的电流大小不同，需要关注漏电风险。',
        '过载和漏电是不同的风险。没有过载标记也不能排除漏电风险。');
    }),
  79: experiment('一处断开，谁会停下','在抽象的并联模型中，改变总开关、照明开关和风扇开关的状态。',
    [switchOf('main','总开关'),switchOf('light','照明开关',1),switchOf('fan','风扇开关',1)],
    '只让风扇运行，保持照明关闭。','只讨论电路的逻辑关系，不表示实际布线。' + virtual,
    ({main,light,fan})=>result([['照明',main&&light?'亮':'灭'],['风扇',main&&fan?'转动':'停止']],
      bars('开关的逻辑状态','1 表示闭合',[['总',main],['灯',light],['扇',fan]]),
      main&&!light&&fan,main?'照明和风扇所在支路能分别控制。':'总开关断开时两条支路都没有完整路径。',
      '并联的支路互不依赖，但都受总开关控制。')),
  80: experiment('把负荷分到两个区域','一份纸面方案中，甲区已分配 1200 W，乙区已有 600 W。给余下两项分配区域。',
    [pick('a','设备一 · 1000 W',['甲区','乙区']),pick('b','设备二 · 600 W',['甲区','乙区'])],
    '使两区同时使用时都不超过本题的 2000 W 预算。',
    '预算是练习设定，不是线路安全限值。仅做需求清单，不构成电路设计规范。' + virtual,
    ({a,b})=>{
      const left = 1200+(a?0:1000)+(b?0:600), right=3400-left;
      return result([['甲区余量',unit(2000-left,'W')],['乙区余量',unit(2000-right,'W')]],
        bars('同时运行时的功率','W',[['甲区',left],['乙区',right],['预算',2000]]),
        left<=2000&&right<=2000,'余量为负的区域已经超过预算。先给大功率设备找余量充足的区域。',
        '甲区共 1800 W，乙区共 1600 W。检查每个区域，不能只看总和。');
    })
};

const signedDirection = (key,label,a,b) => pick(key,label,[a,b]);
const sign = index => index ? -1 : 1;
const magnetism = {
  81: experiment('用小磁针判断方向','在条形磁体轴线上，分别考察左端外侧与右端外侧的磁场。也可移开磁体，观察地磁场的作用。',
    [pick('left','磁体左端',['N 极','S 极','移开磁体']),pick('point','观察位置',['左端外侧','右端外侧']),
      pick('guess','小磁针 N 极朝向',['尚未判断','向左','向右'])],
    '让磁体的 S 极位于左边，在它外侧预测小磁针的指向。',
    '桌面右侧为地理北方。方向图 +1 表示向右，−1 表示向左，只表示方向，不表示强弱。磁体附近忽略地磁场影响，移开磁体后只看地磁场的水平分量，忽略磁偏角。',
    ({left,point,guess})=>{
      const directions = bars('轴线上的方向约定','右为正',[
        ['预测',guess===0 ? 0 : guess===1 ? -1 : 1],
        ['实际',left===0 ? -1 : 1]
      ]);
      if(!guess) directions.entries.shift();
      if(left===2) return result([['磁场来源','地球'],['N 极朝向','大致向右']],directions,false,
        '移开磁体后，指南针仍能指示大致南北。请再放回条形磁体。','');
      const near=left===point?'N':'S';
      return result([['最近的极',near+' 极'],['外部磁场',near==='N'?'离开该极':'指向该极']],
        directions,left===1&&point===0&&guess===2,left!==1||point!==0?'选择左 S、右 N，并把小磁针放在左端外侧。':'外部磁场指向 S 极。小磁针 N 极静止时沿当地磁场方向。',
        '在 S 极左侧，指向 S 极就是向右。再换到另一端，比较两处。');
    }),
  82: experiment('电流反向，哪一极翻转','从螺线管左端向里看，改变绕线中的电流方向。图中正值表示内部磁场向左。',
    [signedDirection('clock','原绕法下从左端看电流','逆时针','顺时针'),
      pick('winding','绕线方式',['原绕法','保持进出端，反向绕线']),range('i','电流',0,3,1,'A'),range('turns','线圈匝数',100,400,200,'匝',100)],
    '让左端成为 S 极，同时使磁场强弱指标为起始值的两倍。',
    '只比较等长的理想长空心螺线管。以匝数乘电流作相对指标，图中单位为百安匝，不是磁感应强度的单位。',
    ({clock,winding,i,turns})=>{
      const k = sign(clock)*sign(winding)*i*turns/100;
      return result([['左端',!i?'无电流':k<0?'S 极':'N 极'],['实际绕向',!i?'无电流':k<0?'顺时针':'逆时针'],
        ['左端外侧磁针 N 极',!i?'不判断':k<0?'向右':'向左'],['相对起始强度',n(Math.abs(k)/2)+' 倍']],
        bars('方向与相对强弱','百安匝',[['起始',2],['当前',k]]),k===-4,
        '从左端看，电流顺时针流动时左端为 S 极。比较匝数与电流的乘积。',
        '反向改变磁极，电流与匝数的乘积从 200 安匝增到 400 安匝。');
    }),
  83: experiment('控制回路能决定触点状态吗','继电器的线圈和负载分别处于两个回路。此模型在 300 安匝及以上吸合。',
    [range('i','线圈电流',0,2,1,'A',0.5),range('turns','线圈匝数',100,600,200,'匝',100),
      pick('contact','负载接入的触点',['常开','常闭'])],
    '让线圈电流不超过 1 A，吸合后使常开触点上的负载工作。',
    '假定负载电源始终正常。吸合阈值为虚构实验参数，忽略释放滞后和铁芯饱和。',
    ({i,turns,contact})=>{
      const closed = i*turns>=300;
      return result([['衔铁',closed?'吸合':'释放'],['负载',(contact?!closed:closed)?'工作':'停止']],
        bars('线圈激励','安匝',[['当前',i*turns],['吸合值',300]]),closed&&i<=1&&!contact,
        '常开触点在吸合后接通。若限制电流，试试改变线圈匝数。','小电流控制回路改变触点状态，负载所需的能量由另一个电源提供。');
    }),
  84: experiment('只换一个方向','直导线与磁场垂直。规定电流向右、磁场向上时，力垂直屏幕向外。',
    [signedDirection('current','电流方向','向右','向左'),signedDirection('field','磁场方向','向上','向下'),range('i','电流大小',0,3,1,'A')],
    '保持磁场方向及电流大小不变，仅让力转为向屏幕内。',
    '仅比较磁场对通电直导线的作用。导线有效长度、磁场强度不变，正号表示向外。',
    ({current,field,i})=>{
      const f = sign(current)*sign(field)*i;
      return result([['受力方向',!i?'磁场力为零':f>0?'向屏幕外':'向屏幕内']],
        bars('相对起始力','倍',[['起始',1],['当前',f]]),f===-1&&!field,
        '只改变电流方向。两个方向都反转时，力的方向反而不变。','反转电流或磁场中的一个，导线的受力方向随之反转。');
    }),
  85: experiment('线圈转过半圈以后','改变线圈初始角度，比较三种供电方式下的驱动作用。试着解释为什么线圈从某些位置无法自行启动。',
    [pick('mode','供电方式',['始终同一方向','每半圈换向','只在前半圈通电']),
      range('angle','从平衡位置起转过',0,360,90,'°',15),range('friction','最大静摩擦力矩占峰值',0,100,25,'%',25)],
    '在半周通电模式的 90° 处记录一次可启动状态，保持阻力条件不变，转到 270° 再核对。',
    '匀强磁场中的理想单线圈，换向瞬间显示切换后的供电状态。正负号表示驱动力矩方向。仅判断能否从静止起动，转动中可靠惯性通过断电区。',
    ({mode,angle,friction},previous)=>{
      const torque = x => {
        const s = x%180===0?0:Math.sin(x*Math.PI/180);
        return [s,Math.abs(s),Math.max(0,s)][mode];
      };
      const t = torque(angle);
      const current = angle%360<180 ? '正向通电' : ['正向通电','反向通电','断电'][mode];
      const valid=previous?.mode===2 && previous.angle===90 && previous.friction<100;
      return result([['线圈供电',current],['转动作用',!t?'为零':t>0?'正向':'反向'],['相对峰值',n(t*100)+'%'],
        ['静止起动',Math.abs(t)*100>friction+1e-9?'可以':'不能']],
        curve('相对转动作用','倍','转过角度 / °',0,360,angle,torque),
        valid&&mode===2&&angle===270&&previous.friction===friction,
        valid?'只改变角度到 270°，不要同时改变摩擦和接触方式。':'选择只在前半圈通电，90° 时把阻力降至峰值以下并记录。',
        '后半圈断电，没有驱动力矩，无法自行起动。换向器则能反转电流，保持两半圈的驱动方向一致。');
    }),
  86: experiment('什么情况下会有感应电流','闭合回路的一段导体沿导轨运动。磁场垂直导轨平面，向右运动时回路面积增大。',
    [switchOf('on','回路开关',1),signedDirection('field','磁场方向','向屏幕内','向屏幕外'),range('v','向右为正的速度',-3,3,1,'m/s')],
    '磁场保持向屏幕内，使感应电流逆转为顺时针方向。',
    '匀强磁场中单根滑杆，电阻及有效长度固定，忽略自感。正号表示从屏幕前看为逆时针。读数相对闭合、向内、向右 1 m/s 时的值。',
    ({on,field,v})=>{
      const y = sign(field)*v*on;
      return result([['感应电流',!y?'无':y>0?'逆时针':'顺时针'],['切割运动',v?'有':'无']],
        bars('相对电流','倍',[['参考',1],['当前',y]]),y<0&&!field,
        !on?'断路即使有感应电压，也没有持续的感应电流。':'保持磁场向内，改变导体切割磁感线的运动方向。',
        '闭合电路中，运动方向反转、磁场不变，感应电流的方向随之反转。');
    })
};

const transmission = {
  87: experiment('在同一段空间数波峰','观察真空中同一时刻的电场分布。移动探测点，再调频率，比较相邻波峰的距离。',
    [range('f','频率',50,300,100,'MHz',25),range('x','探测点',0,6,1,'m',0.05)],
    '让 6 m 长度上正好容纳三个完整波长，再把探测点放在原点右侧第一个波峰。',
    '取真空中光速约为 3×10⁸ m/s，原点设为波峰，图中正负表示电场方向。曲线为空间快照。',
    ({f,x})=>{
      const wavelength=300/f;
      return result([['波长',unit(wavelength,'m')],['6 m 内的周期数',n(6/wavelength)]],
        curve('相对电场','倍','距原点 / m',0,6,x,t=>Math.cos(2*Math.PI*t/wavelength)),
        f===150&&same(x,2),'波长等于波速除以频率。相邻波峰恰好相距一个波长。',
        '频率 150 MHz 对应 2 m 波长，6 m 长度内有三个完整周期。');
    }),
  88: experiment('在频段里找到目标频道','甲、乙、丙三路模拟广播分别占用 90、92 和 94 MHz 附近的窄频带。改变接收中心和接收范围。',
    [range('f','接收中心',89,95,91,'MHz',0.5),pick('width','接收半宽',['0.2 MHz','1.2 MHz','2.2 MHz'],1),
      range('step','数字广播处理阶段',1,5,5,'步')],
    '把接收中心放在 92 MHz，选最窄的可用接收范围，只让乙通过。再移到还原声音的阶段。',
    '各路信号半宽均为 0.1 MHz，理想矩形滤波。五步只表示顺序，不代表真实耗时。电视和移动通信并非都只靠频率区分信号。',
    ({f,width,step})=>{
      const w = [0.2,1.2,2.2][width];
      const strengths = [90,92,94].map((a,i)=>['甲乙丙'[i],Number(Math.abs(a-f)+0.1<=w)]);
      const received = strengths.filter(([,x])=>x).map(([s])=>s).join('、');
      const phase=['话筒采集声音','编码与调制','无线电波传输','选台、解调与解码','扬声器还原声音'][step-1];
      return result([['接收范围',`${n(f-w)}–${n(f+w)} MHz`],['完整通过',received||'无'],['所选阶段',phase]],
        bars('通过情况','1 表示通过',strengths),f===92&&!width&&step===5,
        step!==5?'无线段传递的是电磁波，接收后还需把信号还原为声音。':'范围太宽会同时接收其他信号。先对准乙，再缩小接收范围。',
        '91.8–92.2 MHz 能容纳乙的整个频带，同时排除甲和丙。最后由扬声器把电信号变回声音。');
    }),
  89: experiment('同一条消息多久到达','比较一条经卫星转发的链路和一条光纤链路。卫星两段总路程设为 72 000 km。',
    [range('length','光纤单程长度',2000,16000,6000,'km',1000),pick('round','计时方式',['单程','往返']),
      range('processing','光纤单程设备处理时间',0,100,0,'ms',5)],
    '让光纤往返传播时间为 100 ms，比较卫星链路的往返值。',
    '近似取空间传播速度 30 万 km/s，光纤中为 20 万 km/s。两条路线都是示例，图中只比较传播时间。设备延迟单独计入光纤总耗时。',
    ({length,round,processing})=>{
      const a=240*(1+round), b=length*(1+round)/200;
      return result([['卫星链路',unit(a,'ms')],['光纤',unit(b,'ms')],['光纤含处理',unit(b+(1+round)*processing,'ms')]],
        bars('传播时间','ms',[['卫星',a],['光纤',b]]),round&&b===100,
        round?'光纤中传播 1 ms 约前进 200 km。往返路程是单程的两倍。':'请比较往返耗时。卫星上行加下行仍只算一次单程传输。',
        '光纤单程 10 000 km，往返 100 ms。卫星示例的往返时间为 480 ms，路径长度也会影响延迟。');
    })
};

export function storageBalance({sun,capacity}) {
  const stored=Math.min(capacity,Math.max(0,sun-6));
  const delivered=Math.min(stored*0.8,4);
  return {stored, delivered, curtail:Math.max(0,sun-6-stored), loss:stored*0.2,
    remaining:stored*0.8-delivered, external:Math.max(0,6-sun)+4-delivered};
}

const sustainability = {
  90: experiment('低碳就等于可再生吗','某地一天发电 100 个单位。先分配核电和风电，剩余按煤电计。只比较这三类能源。',
    [range('nuclear','核电份额',0,40,20,'%',5),range('wind','风电份额',0,60,30,'%',5)],
    '让非化石能源占 70%，其中风电占全部发电量的 45%。',
    '题设结构是模拟值，不是统计数据。核电按使用有限铀资源的常规核裂变发电考虑。',
    ({nuclear,wind})=>result([['非化石',nuclear+wind+'%'],['可再生',wind+'%'],['不可再生',100-wind+'%']],
      bars('发电量占比','%',[['煤电',100-nuclear-wind],['核电',nuclear],['风电',wind]]),
      wind===45&&nuclear===25,'核电不属于化石能源，但常规铀燃料不可再生。注意两项分类依据不同。',
      '煤电 30%，核电 25%，风电 45%。其中非化石能源为 70%，可再生能源只有 45%。')),
  91: experiment('白天的富余能补上夜间吗','白天用电 6 度、夜间用电 4 度。光伏只在白天发电，余电可送入初始为空的储能装置。',
    [range('sun','白天光伏发电',4,14,10,'kW·h'),range('capacity','最多可充入',0,5,2,'kW·h')],
    '让全天无需外部供电，也没有多余电量被弃用。',
    '假定充入的电能只有 80% 可用于夜间，忽略功率限制。此模型只做一天的能量收支，不代表实际供电可靠性。',
    state=>{
      const {stored,delivered,curtail,loss,external}=storageBalance(state);
      return result([['充入',unit(stored,'kW·h')],['损耗',unit(loss,'kW·h')],['夜间释放',unit(delivered,'kW·h')]],
        bars('当天电量','kW·h',[['需外供',external],['弃用',curtail],['损耗',loss]]),same(external,0)&&same(curtail,0),
        '夜间要得到 4 度，充入时需除以 80%。白天发电还得先满足 6 度需求。',
        '发电 11 度，白天用 6 度，充入 5 度。损耗 1 度，夜间得到 4 度。');
    }),
  92: experiment('给节能计划留一份证据','阅览室每天开放 6 小时。旧设备运行功率合计 500 W，每天运行 8 小时。改变功率或时长，比较 25 天的数据。',
    [range('p','新方案总功率',300,500,500,'W',25),range('h','每天运行时长',4,8,8,'h'),
      range('days','新方案试行天数',10,25,15,'天',5)],
    '保证整个开放时段都能使用设备，同时让耗电量相对原计划减少至少 40%。',
    '假定新旧设备提供同等服务，运行时间覆盖开放时段时才达标。试行后还要按相同开放天数复查电表差值。',
    ({p,h,days})=>{
      const e = p*h/40;
      return result([['试行用电',unit(e*days/25,'kW·h')],['日均节电率',n(100-e)+'%'],['服务时间',h>=6?'达标':'不足']],
        bars('统一折算 25 天','kW·h',[['原计划',100],['新计划',e]]),h>=6&&e<=60,
        h<6?'先保证营业时间内的服务。':'基准为 100 度。节省 40% 意味着新方案最多消耗 60 度。',
        '比较相同服务需求下的总耗电量。预计节电量应在试行后用实际读数检验。');
    })
};

export const experiments = { ...circuits, ...energy, ...magnetism, ...transmission, ...sustainability };
// Explicitly learner-started scans, not real-time physical clocks.
experiments[85].scan = {key:'angle',label:'逐步转动',delay:180};
experiments[87].scan = {key:'x',label:'扫描位置',delay:45};
const defaults = lab => Object.fromEntries(lab.controls.map(c => [c.key,c.initial]));
export const initialState = id => defaults(experiments[id]);


// Chart text is additionally supplied in the accessible name. Values come only from the
// local lesson definitions and numeric controls, never from free-form user input.
function plotLine({title, unit, xLabel, min, max, at, y, points,ceiling=0,downward=false}) {
  const values = points.map(p=>p[1]);
  const low = Math.min(0,...values), high = Math.max(ceiling,...values);
  const X = x => 49+217*(x-min)/(max-min);
  const Y = v => (downward?17:112)+(downward?95:-95)*(v-low)/(high-low || 1);
  const ticks = [low,(low+high)/2,high];
  return `<figure><figcaption>${title} · ${unit}</figcaption>
    <svg viewBox="0 0 280 157" role="img"
      aria-label="${title}，${xLabel}为 ${n(at)} 时，纵坐标 ${n(y)} ${unit}">
      ${ticks.map(v=>`<path class="ec-grid" d="M49 ${Y(v)}h217"/>
        <text x="44" y="${Y(v)+4}" text-anchor="end">${n(v)}</text>`).join('')}
      <path class="ec-axis" d="M49 17V112 M49 ${Y(0)}H266"/>
      <polyline class="ec-line" points="${points.map(([x,v])=>`${X(x).toFixed(2)},${Y(v).toFixed(2)}`).join(' ')}"/>
      <path class="ec-marker" d="M${X(at)} 17V112"/>
      <circle cx="${X(at)}" cy="${Y(y)}" r="4" class="ec-dot"/>
      ${[min,(min+max)/2,max].map(x=>`<text x="${X(x)}" y="128" text-anchor="middle">${n(x)}</text>`).join('')}
      <text x="157" y="149" text-anchor="middle">${xLabel}</text>
    </svg>
  </figure>`;
}
function plotScale({title, count, limit, unit, problem}) {
  if (problem) return `<p class="ec-error">${problem}</p>`;
  const at = i=>20+8*i;
  return `<figure><figcaption>${title} · ${unit}</figcaption>
    <svg viewBox="0 0 280 91" role="img" aria-label="从零开始共 30 格，指针在第 ${count} 格，满量程 ${limit} ${unit}">
      <path class="ec-axis" d="M20 51H260"/>
      ${Array.from({length:31},(_,i)=>`<path class="ec-axis" d="M${at(i)} 51v-${i%5 ? 10 : 18}"/>
        ${i%5===0 ? `<text x="${at(i)}" y="70" text-anchor="middle">${n(limit*i/30)}</text>` : ''}`).join('')}
      <path class="ec-pointer" d="M${at(count)} 11V48"/>
      <circle cx="${at(count)}" cy="11" r="4" class="ec-dot"/>
    </svg>
  </figure>`;
}
function plotBars({title,unit,entries}) {
  const values = entries.map(pair=>pair[1]);
  const lo = Math.min(0,...values), hi = Math.max(0,...values);
  const pos = x=>(x-lo)*100/(hi-lo||1);
  return `<figure><figcaption>${title} · ${unit}</figcaption>
    ${entries.map(([label,value],index)=>`<div class="ec-bar">
      <span>${label}</span><span class="ec-track" aria-hidden="true">
        <i class="ec-fill ${index%2?'ec-alt':''}" style="left:${Math.min(pos(0),pos(value))}%;width:${Math.abs(pos(value)-pos(0))}%"></i>
        <i class="ec-origin" style="left:${pos(0)}%"></i></span>
      <b>${n(value)}</b></div>`).join('')}
  </figure>`;
}
function plot(data) {
  if (!data) return '';
  if (data.entries) return plotBars(data);
  if (data.points) return plotLine(data);
  return plotScale(data);
}
const describe = (c,state)=>c.options ? c.options[state[c.key]] : unit(state[c.key],c.unit);
function control(c) {
  const input = c.options ?
    `<select name="${c.key}">${c.options.map((label,i)=>`<option value="${i}">${label}</option>`).join('')}</select>` :
    `<input type="range" name="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}">`;
  return `<label><span>${c.label}${c.options ? '' : '<b aria-hidden="true"></b>'}</span>${input}</label>`;
}
export function mountElectricity(host,id) {
  const lab = experiments[id];
  if (!lab) throw new RangeError('未知电学实验编号');
  return mountReadingLab(host,lab);
}
function mountReadingLab(host,lab,theme='') {
  const root = host.ownerDocument.createElement('section');
  root.className = ('ec-lab '+theme).trim();
  root.setAttribute('aria-label', lab.title);
  root.innerHTML = `<header><span>虚拟实验</span><h3>${lab.title}</h3></header>
    <p>${lab.guide}</p>
    <p class="ec-goal"><strong>挑战</strong>${lab.goal}</p>
    <div class="ec-work">
      <div class="ec-controls">${lab.controls.map(control).join('')}</div>
      <div class="ec-view"></div>
    </div>
    <div class="ec-actions">
      <button type="button" data-action="save">记录读数</button>
      <button type="button" data-action="check">核对结果</button>
      <button type="button" data-action="reset">重置</button>
      ${lab.scan?`<button type="button" data-action="scan">${lab.scan.label}</button>`:''}
    </div>
    <div class="ec-feedback" role="status"></div>
    <div class="ec-log"></div>
    <p class="ec-limit"><strong>模型边界</strong>${lab.boundary}</p>`;
  host.replaceChildren(root);
  const view = root.querySelector('.ec-view');
  const log = root.querySelector('.ec-log');
  const feedback = root.querySelector('.ec-feedback');
  const controls = [...root.querySelectorAll('input,select')];
  const scanButton = root.querySelector('[data-action="scan"]');
  let timer=null;
  let state = defaults(lab);
  const records = [];
  function syncInputs() {
    controls.forEach(el=>{el.value=String(state[el.name]);});
  }
  function render() {
    controls.forEach((el,index)=>{
      if(el.type==='range') {
        const value = describe(lab.controls[index],state);
        el.parentElement.querySelector('b').textContent=value;
        el.setAttribute('aria-valuetext',value);
      }
    });
    const data = lab.read(state,records.at(-1));
    view.innerHTML = plot(data.chart) + `<dl>${data.stats.map(([key,value])=>
      `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
    return data;
  }
  function showLog() {
    log.innerHTML = !records.length ? '' :
      `<div><b>最近读数 · ${records.length}/4</b><button type="button" data-action="undo">撤回末条</button></div>
      <ol>${records.map((snapshot,index)=>{
        const {stats,chart}=lab.read(snapshot,records[index-1]);
        const rows=[...stats];
        if(chart?.count!=null) rows.push(['指针偏转',chart.count+' 格']);
        for(const [k,v] of chart?.entries || []) {
          if (!stats.some(([label])=>label===k)) rows.push([k,unit(v,chart.unit.startsWith('1 ')?'':chart.unit)]);
        }
        const values = rows.map(([k,v])=>k+' '+v).join('，');
        return `<li>${lab.controls.map(c=>c.label+' '+describe(c,snapshot)).join(' · ')}
          <br><strong>${values}</strong></li>`;
      }).join('')}</ol>`;
  }
  function say(text,style='') {
    feedback.textContent=text;
    feedback.dataset.style=style;
  }
  function stopScan() {
    if(timer===null) return;
    clearInterval(timer);
    timer=null;
    scanButton.textContent=lab.scan.label;
  }
  function startScan() {
    const {key,delay}=lab.scan;
    const {min,max,step}=lab.controls.find(c=>c.key===key);
    if(state[key]>=max) state[key]=min;
    say('按刻度逐步演示，播放时间不代表真实时长。');
    scanButton.textContent='暂停演示';
    syncInputs();
    render();
    timer=setInterval(()=>{
      if(!root.isConnected) return stopScan();
      state[key]=Math.min(max,+(state[key]+step).toFixed(8));
      syncInputs();
      render();
      if(state[key]>=max) stopScan();
    },delay);
  }
  function onInput(event) {
    const el=event.target;
    if (!controls.includes(el)) return;
    stopScan();
    state[el.name]=Number(el.value);
    say('');
    render();
  }
  function onClick(event) {
    const action = event.target.closest('button')?.dataset.action;
    if(action==='scan') return timer===null ? startScan() : stopScan();
    if(!action) return;
    stopScan();
    if (action==='check') {
      const data=render();
      say(data.pass ? '已达成。'+data.proof : '再试一次。'+data.hint,data.pass?'ok':'try');
    } else if (action==='save') {
      records.push({...state});
      if(records.length>4) records.shift();
      showLog();
      render();
      say('已记录。改变条件后再核对，保留最近四组读数。');
    } else if (action==='undo') {
      records.pop();
      showLog();
      render();
      (log.querySelector('button') || root.querySelector('[data-action="save"]')).focus();
      say('已撤回最后一条记录。');
    } else if (action==='reset') {
      state=defaults(lab);
      records.length=0;
      syncInputs();
      render();
      showLog();
      say('已恢复初始条件并清空本次记录。');
    }
  }
  syncInputs();
  render();
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  root.addEventListener('click', onClick);
  return ()=>{
    stopScan();
    root.removeEventListener('input', onInput);
    root.removeEventListener('change', onInput);
    root.removeEventListener('click', onClick);
    root.remove();
  };
}
// Reused by the thermal activities without duplicating controls, logging or chart code.
export const labKit = Object.freeze({
  experiment,range,pick,result,bars,curve,n,unit,same,defaults,mountReadingLab
});
