// Keep the reference as an integer ratio all the way to the final rounding.
// Factors express one selected unit in base units. The last unit tests dimension.
export function quantity(source,question,num,den,units,proof,errors=[]) {
  return {source,question,num,den,units,proof,errors,type:'quantity'};
}
export const dimensions = {
  speed:[['m/s',1,2],['km/h',5,2,18],['m',0]],
  length:[['m',1,2],['cm',1,0,100],['m²',0]],
  heat:[['J',1,0],['kJ',1000,3],['W',0]],
  power:[['W',1,1],['kW',1000,4],['J',0]],
  current:[['A',1,3],['mA',1,0,1000],['V',0]],
  volts:[['V',1,2],['mV',1,0,1000],['A',0]],
  ohms:[['Ω',1,2],['kΩ',1000,5],['A',0]],
  force:[['N',1,2],['mN',1,0,1000],['kg',0]],
  pressure:[['Pa',1,0],['kPa',1000,3],['N',0]],
  duration:[['s',1,3],['ms',1,0,1000],['m/s',0]],
  density:[['g/cm³',1,3],['kg/m³',1,0,1000],['g',0]],
  ratio:[['%',1,1],['小数',100,3],['W',0]],
  electricity:[['kW·h',1,3],['W·h',1,0,1000],['kW',0]],
  frequency:[['Hz',1,1],['kHz',1000,4],['s',0]],
  temperature:[['℃',1,1],['J',0],['J/(kg·℃)',0]],
  angle:[['°',1,0],['cm',0],['m/s',0]],
  volume:[['L',1,2],['mL',1,0,1000],['kg',0]]
};

export function expected(q,unitIndex=0) {
  const unit=q.units[unitIndex];
  if(!unit?.[1]) return null;
  const [,factor,digits,divisor=1]=unit;
  if (![q.num,q.den,factor,divisor,digits].every(Number.isSafeInteger) ||
      q.num<0||q.den<1||factor<1||divisor<1||digits<0||digits>8) throw RangeError('不支持的数值范围');
  const a=BigInt(q.num)*BigInt(divisor)*10n**BigInt(digits);
  const b=BigInt(q.den)*BigInt(factor);
  const ticks=(2n*a+b)/(2n*b);
  const result=String(ticks).padStart(digits+1,'0');
  return digits?result.slice(0,-digits)+'.'+result.slice(-digits):result;
}

export function checkQuantity(q,raw,unitIndex=0) {
  const input=String(raw??'').normalize('NFKC').trim().replace('。','.');
  const unit=q.units[unitIndex];
  const answer=expected(q,unitIndex);
  const issue=(tag,message,gradable=true)=>({ok:false,tag,message,gradable});
  if(!Number.isInteger(unitIndex)||!unit||!input) return issue('empty','填写数值，再选择单位。',false);
  if(!unit[1]) return issue('dimension','检查所求物理量。这个单位的量纲不合适。');
  if(!/^(?:\d{1,12}(?:\.\d{1,8})?|\.\d{1,8})$/.test(input))
    return issue('format','只填非负十进制数值，单位在右侧选。',false);
  const [,fraction='']=input.split('.');
  const value=Number(input);
  const digits=unit[2];
  if(value===Number(answer)) {
    if(fraction.length!==digits) return issue('precision',
      digits?'数值相符。请按要求保留 '+digits+' 位小数，包括末尾的零。':'数值相符。按题目约定写成整数。',false);
    return {ok:true,tag:'ok',message:q.proof,gradable:true};
  }
  if(q.units.some((u,i)=>i!==unitIndex&&u[1]&&Number(expected(q,i))===value))
    return issue('unit','这个数值与另一种单位相符。核对单位或重新换算。');
  const converted=value*unit[1]/(unit[3]||1);
  const trap=q.errors.find(([v])=>Math.abs(v-converted)<1e-8);
  if(trap) return issue('method',trap[1]);
  if(Math.abs(Number(answer)-value)<=1.000001*10**(-digits))
    return issue('round','保留足够的中间位，最后一步再按所选单位四舍五入。');
  return issue('model','回到原始数据，检查适用条件和单位。'+q.proof);
}

const d=dimensions;
export const chapterProblems=[
  quantity(4,'田径场计时门相距 35.0 m，运动员胸前同一标志通过时，计时器分别为 4.20 s 和 9.80 s。这一段平均速度是多少？',350,56,d.speed,
    '用同一标志计时，35.0÷(9.80−4.20) = 6.25 m/s。',[[3.57,'9.80 s 是结束时刻，计时开始前的 4.20 s 要扣除。']]),
  quantity(7,'无人船在湖面同处发收探测脉冲，0.085 s 后收到垂直入射湖底的回波。发收期间船静止，水中声速 1480 m/s，忽略延迟。湖底距探头多远？',1480*85,2000,d.length,
    '0.085 s 含来回，两次通过同一段水路。湖深为 1480×0.085÷2 m。',[[125.8,'声波走过两段相同路程。请把往返总程换成单程。']]),
  quantity(10,'冷链温度计两条相邻标数为 −10 ℃ 和 0 ℃，其间 20 个相同小格。液面从 −10 ℃ 往上移至第 13 格。此后还需升温多少才到 0 ℃？',7*10,20,d.temperature,
    '每格为 0.5 ℃，离零刻度还有 7 格，需要升温 3.5 ℃。',[[6.5,'这是从起点已经升高的温度，问题问还需升高多少。']]),
  quantity(16,'小车后视镜调试时，入射光线和镜面夹 28°。入射光路与反射光路在法线两侧所夹的角是多少？',2*(90-28),1,d.angle,
    '入射角相对法线为 62°，反射角同为 62°，两条光路夹角 124°。',[[56,'题目给的是光线与镜面的夹角，先求余角。'],[62,'62° 只覆盖法线一侧。']]),
  quantity(22,'光具座上一个实物与清晰的倒立等大实像相距 76 cm。薄凸透镜近轴成像，求焦距。',76,400,d.length,
    '等大倒立时物距和像距各为两倍焦距，物屏间距为四倍焦距。',[[0.38,'38 cm 是物距或像距，再对照二倍焦距条件。']]),
  quantity(27,'考古模型石样干燥时质量 53.5 g，完全浸没后水面由 32.0 mL 到 52.0 mL。石样不吸水、无气泡。密度是多少？',535,200,d.density,
    '水的体积增量为 20.0 cm³。密度为 53.5÷20.0 = 2.675 g/cm³。'),
  quantity(30,'测力计已调零，弹簧原长 9 cm。挂 1.5 N 时长 12 cm，换样品后长 14 cm。两次均静止且在同一线性范围，挂钩竖直悬挂，忽略空气浮力。样品重力多大？',15*5,10*3,d.force,
    '先减去原长，两次伸长量为 3 和 5 cm，重力为 1.5×5÷3 N。',[[1.75,'弹力正比于伸长量，不能比较两次总长。']]),
  quantity(35,'滑台沿直线向东移动，水平方向受向东 7.8 N 拉力、向西 2.6 N 摩擦力和向西 1.5 N 阻力。求水平合力大小。',78-26-15,10,d.force,
    '取向东为正，7.8−2.6−1.5 = 3.7 N，合力向东。',[[11.9,'反向的力要带相反符号，不能把所有大小相加。'],[0,'只给了运动方向，并未给匀速条件。']]),
  quantity(37,'水塔中水深 4.6 m，仪表测点位于底面之上 0.8 m，水密度 1000 kg/m³，g = 9.8 N/kg。静水产生的压强为多少？',1000*98*38,100,d.pressure,
    '深度是液面到测点的竖直距离 3.8 m。用 ρgh，不加大气压。',[[45080,'仪表高于底面 0.8 m，读数小于水塔底面处。'],[7840,'深度从水面向下量。']]),
  quantity(43,'模型船原来静止漂浮，装上 0.75 kg 的货后仍漂浮。淡水密度 1 kg/L，忽略空气浮力。排水体积增加多少？',75,100,d.volume,
    '两次浮力都与总重力平衡，排水质量增加 0.75 kg，对应 0.75 L。'),
  quantity(46,'快递员将重 160 N 的包裹送上 3.2 m 高的平台，用时 12 s。只计算克服重力的平均功率。',160*32,120,d.power,
    '有用功 160×3.2 = 512 J。功率为 512÷12 W，换单位后再舍入。',[[512,'512 是焦耳数，求功率还需除以时间。']]),
  quantity(52,'货梯绳端沿拉力方向移动 3 m，恒定拉力 150 N，货物重 360 N 并匀速上升 1 m。忽略其他有用输出，机械效率是多少？',360*100,150*3,d.ratio,
    '有用功 360 J，总功 450 J，效率是有用功与总功之比。',[[125,'效率分母应为总输入。']]),
  quantity(53,'恒温水槽让 0.35 kg 的水从 18 ℃ 升至 31 ℃。水的比热容取 4200 J/(kg·℃)，求水本身吸收的热量。',4200*35*13,100,d.heat,
    '质量取 0.35 kg，温升 13 ℃，Q = cmΔt。',[[45570,'31 ℃ 是末温，不能直接当温升。']]),
  quantity(58,'科普馆热机模型获得 850 J 输入，排气等其他损耗 530 J，余下全为有用功。模型效率是多少？',320*100,850,d.ratio,
    '有用功为 850−530 = 320 J。按 320/850 计算后再舍入。',[[62.4,'这是损耗占比，先从总输入扣除损耗。']]),
  quantity(64,'两盏独立并联的模型灯同时亮，干路电流 0.82 A，甲支路 350 mA。无其他支路，乙支路电流是多少？',820-350,1000,d.current,
    '干路为 820 mA。节点流入与流出平衡，乙支路电流等于 820−350 mA。',[[1.17,'甲支路已包含在干路内，应相减。']]),
  quantity(66,'机器人模型有两个串联模块，电源端电压 9.00 V，甲模块为 3650 mV。忽略导线压降，乙模块两端电压多少？',9000-3650,1000,d.volts,
    '两段电压之和等于端电压，统一为毫伏后相减。',[[4.5,'串联不保证两模块等分电压。']]),
  quantity(73,'恒温传感器的两个理想电阻 15 Ω、25 Ω 并联，求等效电阻。',15*25,15+25,d.ohms,
    '并联时电导相加，R = 15×25/(15+25) = 9.375 Ω。保留两位小数为 9.38 Ω。',[[40,'40 Ω 是串联值。并联等效电阻应小于 15 Ω。']]),
  quantity(77,'风机的直流电机稳定运转，电压 12 V，线圈电阻 2.0 Ω，通过电流 0.50 A。30 s 内线圈产生多少焦耳热？',2*30,4,d.heat,
    '只问线圈热量，用 I²Rt，0.50²×2×30 = 15 J。',[[180,'UIt 是总电功，其中一部分转化为机械能。'],[2160,'不能把运转的电机按纯电阻处理。']]),
  quantity(80,'只读仿真中，三条并联支路同时工作，给定同频同相正弦电流的有效值为 3.1 A、2.8 A 和 0.65 A。相对题设总上限 8 A 尚余多少电流？',800-310-280-65,100,d.current,
    '支路之和为 6.55 A，按题设限值相减。此计算不用于真实配线或安全判定。',[[6.55,'这是已使用的电流，题目问剩余量。']]),
  quantity(86,'科普馆模拟发电机线圈每转产生一个完整周期。转速 1500 转/分，输出频率多少？',1500,60,d.frequency,
    '每分钟 1500 周期，一秒对应 25 周期。',[[1500,'频率以每秒为单位。']]),
  quantity(89,'地面站到中继卫星上行 36000 km，下行到另一地面站 36600 km。单向消息只经这两段，波速取 300000 km/s，忽略处理时间，传播多久？',72600,300000,d.duration,
    '已含一次上行和一次下行，72600÷300000 = 0.242 s。',[[0.484,'未要求返回确认消息，不要再把时间加倍。']]),
  quantity(92,'设日均用电量在各阶段保持不变。一间阅览室改造前 22 个开放日耗电 99 kW·h，改造后 16 个同等服务日用 60 kW·h。按改造前 22 个开放日折算，可节电多少？',99*16-60*22,16,d.electricity,
    '按日均差乘 22 天，(99÷22−60÷16)×22 = 16.5 kW·h。',[[39,'开放天数不同，两个总量不能直接相减。']]),
  quantity(95,'科普馆小型提升机在 8 s 内将 36 kg 展品匀速竖直提升 1.6 m，效率 80%，g = 10 N/kg。平均输入功率是多少？',36*10*16*10,10*8*8,d.power,
    '有用功为 576 J，总输入 576÷0.80 = 720 J，再除以 8 s，得 90 W。',[[72,'这是输出功率，要先考虑 80% 的效率。']])
].map((q,i)=>({...q,key:'D'+(i+1)}));
