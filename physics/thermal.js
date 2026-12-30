// Six-three curriculum, grade 9. All observations below are explicitly simulated.
// The virtual notebook, controls and graph renderer are shared with electricity.js.
import { labKit } from './electricity.js';
const { experiment,range,pick,result,bars,curve,n,unit,same,defaults,mountReadingLab } = labKit;

// Reflecting ends: each interior cell exchanges a fraction of its contents with each
// neighbour. Updating one pair at a time from the OLD state prevents directional bias.
export function diffuse(ticks,rate) {
  if (!Number.isInteger(ticks) || ticks<0 || ticks>40 || !Number.isFinite(rate) || rate<0 || rate>0.5) {
    throw new RangeError('扩散步数或交换比例超出模型范围');
  }
  let cells = Array(41).fill(0);
  cells[20] = 100;
  for(let t=0;t<ticks;t++) {
    const next = cells.slice();
    for(let i=0;i<40;i++) {
      const flux = rate*(cells[i]-cells[i+1]);
      next[i]-=flux;
      next[i+1]+=flux;
    }
    cells=next;
  }
  return cells;
}

const strokes = [
  ['吸气','开','关','向下'],['压缩','关','关','向上'],
  ['做功','关','关','向下'],['排气','关','开','向上']
];
// Slider–crank geometry. Take crank radius = 1, connecting rod = 4; divide by
// the full stroke 2 to give displacement downwards from top dead centre in %.
export function pistonDepth(angle) {
  const a = angle*Math.PI/180;
  return 50*(1-Math.cos(a)+4-Math.sqrt(16-Math.sin(a)**2));
}
export function engine(angle,rpm) {
  const [phase,inlet,outlet,direction] = strokes[Math.floor(angle/180)%4];
  return {phase,inlet,outlet,direction:angle%180===0?'换向点':direction,
    down:pistonDepth(angle),events:rpm/120};
}
export function liftBudget(p,t,trips) {
  const useful = 100*3, input = p*t;
  if(input<useful) return {feasible:false,input,useful};
  return {feasible:true,input,useful,loss:input-useful,efficiency:100*useful/input,
    saving:(500-input)*trips};
}

export const thermalExperiments = {
  53: experiment('相同输入能保证相同吸热吗',
    '两杯液体初温都是 20 ℃，质量相同。给每套装置输入相同能量，再分别扣除容器吸热和向环境散失的部分。',
    [range('mass','每杯质量',100,500,200,'g',50),range('energy','每套输入',2100,8400,4200,'J',2100),
      range('water','水杯未被水吸收的比例',0,40,0,'%',10),range('oil','油杯未被油吸收的比例',0,40,20,'%',10)],
    '让水和油吸收相同热量，水温升高 10 ℃、油温升高 20 ℃。',
    '水、油的比热容分别按 4200、2100 J/(kg·℃) 取值。油的数据是题设值，不适用于所有油。无物态变化。',
    ({mass,energy,water,oil})=>{
      const qw=energy*(1-water/100), qo=energy*(1-oil/100);
      const dw=qw/(4.2*mass), dOil=qo/(2.1*mass);
      return result([['水吸热',unit(qw,'J')],['油吸热',unit(qo,'J')],['水末温',unit(20+dw,'℃')],['油末温',unit(20+dOil,'℃')]],
        bars('相对初温的变化','℃',[['水',dw],['油',dOil]]),same(qw,qo)&&same(dw,10)&&same(dOil,20),
        !same(qw,qo)?'比较液体真正吸收的热量，两套装置的非液体吸热部分还不同。':
          '先把质量换成千克，计算水升温 10 ℃ 需要的热量。注意区分温升和末温。',
        '等质量、等吸热量时，油的比热容只有水的一半，温升是水的两倍。');
    }),
  54: experiment('颜色为何离开中央区域',
    '把一滴染料放入静置的细长容器，初始时所有染料都在中央格。移动观察点，比较各格所占的染料份额。',
    [pick('temp','温度条件',['较低','中等','较高']),range('ticks','扩散时间',0,40,12,'步'),range('probe','观察位置',-20,20,0,'格')],
    '先在较低温度下记录非零时刻的数据，再保持时间与观察位置不变，改为较高温度核对。',
    '一维扩散模型。每步向每个相邻格交换的比例依次设为 10%、20%、30%，两端不漏出。不含对流和搅拌，步数不是实际秒数。',
    ({temp,ticks,probe},previous)=>{
      const cells=diffuse(ticks,[0.1,0.2,0.3][temp]);
      const sample=x=>{
        const i=Math.floor(x+20), k=x+20-i;
        return cells[i]*(1-k)+cells[Math.min(40,i+1)]*k;
      };
      const central=cells[20];
      const comparison=previous?.temp===0 && previous.ticks>0;
      return result([['中央格',n(central)+'%'],['观察格',n(sample(probe))+'%'],['中央格以外',n(100-central)+'%']],
        {...curve('染料份额','%','相对中央位置 / 格',-20,20,probe,sample),ceiling:100},
        comparison&&temp===2&&ticks===previous.ticks&&probe===previous.probe,
        comparison?'做同一时刻的对照，观察位置也应相同。只改变温度。':'先切回较低温度，选取大于零的时间并记录读数。',
        '同一时间，较高温组中央剩得更少。各格总量仍是 100%。模型用交换更快来表示更剧烈的热运动。');
    }),
  55: experiment('两条改变内能的途径',
    '给一份气体记能量账。吸热及外界对气体做功记正，放热及气体对外做功记负。',
    [range('q','传给气体的热量',-100,100,30,'J',10),range('w','外界对气体做功',-100,100,0,'J',10)],
    '把初温 20 ℃ 的气体升到 23 ℃，同时不与外界交换热量。',
    '虚拟理想气体，内能每增加 10 J，温度升高 1 ℃。忽略整体动能和势能变化。仅作能量计算。',
    ({q,w})=>{
      const du=q+w;
      return result([['内能变化',unit(du,'J')],['末温',unit(20+du/10,'℃')]],
        bars('有方向的能量变化','J',[['传热',q],['做功',w],['内能差',du]]),!q&&w===30,
        q!==0?'即使末温相同，传热和做功的份额也可以不同。先取消热交换。':'温度升高需要内能增加，想想应由哪一方做功。',
        '在这个绝热模型里，外界对气体做功 30 J，内能增加 30 J。');
    }),
  56: experiment('给刹车后的能量划边界',
    '一辆车原有 500 J 动能。改变刹车进度，再选择损失的动能中有多少转化为制动部件的内能。',
    [range('fraction','已经减少的动能比例',0,100,60,'%',10),range('retained','其中留在制动部件的比例',50,100,80,'%',5),
      pick('boundary','统计范围',['仅车体','车体和环境'])],
    '让车停下，环境获得 100 J。选取能完整核对 500 J 去向的统计范围。',
    '忽略高度变化和后续散热。环境项包含传给路面、空气等的能量，只跟踪最初这 500 J。',
    ({fraction,retained,boundary})=>{
      const loss=5*fraction, brake=loss*retained/100, out=loss-brake, remain=500-loss;
      return result([['范围内合计',unit(remain+brake+(boundary?out:0),'J')],['转出范围',unit(boundary?0:out,'J')]],
        bars('初始动能的去向','J',[['余动能',remain],['制动件',brake],['环境',out]]),
        !remain&&out===100&&boundary,
        remain?'先观察剩余动能，刹停时它为零。':out!==100?'环境获得的是已减少动能中没有留在制动部件的部分。':'把已获得能量的环境纳入边界。',
        '制动部件增加 400 J 内能，环境获得 100 J。只看车体会遗漏能量跨越边界的转移。');
    }),
  57: experiment('找出真正向外做功的一程',
    '把曲轴从吸气开始的位置转过两圈。观察活塞位置、移动方向和两个气门，再改变每分钟的转数。',
    [range('angle','曲轴转角',0,720,90,'°',15),range('rpm','每分钟曲轴转数',600,3000,1200,'转/分',120)],
    '停在做功冲程的角度中点，并让单缸每秒做功 15 次。',
    '四冲程单缸汽油机理想模型，连杆长度取曲柄半径的 4 倍。曲轴匀速，气门不重叠，交界点归下一冲程。角度中点未必是行程中点。',
    ({angle,rpm})=>{
      const x=engine(angle,rpm);
      return result([['冲程',x.phase],['活塞方向',x.direction],['进气门',x.inlet],['排气门',x.outlet],
        ['从顶部下移',n(x.down)+'%'],['每秒做功',n(x.events)+' 次']],
        {...curve('从顶部向下的行程占比','%','曲轴转角 / °',0,720,angle,pistonDepth),downward:true},angle===450&&x.events===15,
        angle!==450?'做功是第三个冲程，两个气门都关着，活塞向下。每个冲程跨 180°。':'一个循环占两转。先把每分钟转数换成每秒转数。',
        '曲轴转到 450°，高温燃气正推动活塞向下。每分钟 1800 转等于每秒 30 转，完成 15 个循环。');
    }),
  58: experiment('热值高就一定效率高吗',
    '从虚拟燃料完全燃烧释放的能量中，逐项扣除废气带走的能量、向外散热与摩擦损耗。',
    [range('mass','燃料质量',50,200,100,'g',25),pick('q','质量热值',['40 MJ/kg','45 MJ/kg']),
      range('exhaust','废气带走',30,50,40,'%',5),range('cooling','其他向外散热',20,30,25,'%',5),
      range('friction','摩擦损耗',5,15,10,'%',5)],
    '把热机效率调到 30%，同时让有用功达到 2.4 MJ。',
    '损耗项目互不重复，比例都以燃料完全燃烧释放的能量为基准。数据为模拟值，不进行真实燃烧实验。',
    ({mass,q,exhaust,cooling,friction})=>{
      const total=mass*[40,45][q]/1000, eta=100-exhaust-cooling-friction;
      const work=total*eta/100;
      return result([['输入',unit(total,'MJ')],['有用功',unit(work,'MJ')],['效率',eta+'%']],
        bars('能量分配','MJ',[['有用功',work],['废气',total*exhaust/100],['散热',total*cooling/100],['摩擦',total*friction/100]]),
        eta===30&&same(work,2.4),eta!==30?'效率为 30% 时，三项损耗应合计 70%。':'用目标有用功除以效率，求燃料需提供的能量。先把克化为千克。',
        '总输入 8 MJ，有用功 2.4 MJ。热值影响总输入，能量分配比例决定这里的效率。');
    }),
  59: experiment('快一倍就能更高效吗',
    '每次给虚拟热机输入 50 J，改变负载、提升高度和用时。比较相同任务下的输出功率与效率。',
    [range('weight','负载重力',1,4,2,'N'),range('height','提升高度',0.5,2,1,'m',0.5),
      range('seconds','提升用时',2,10,6,'s'),pick('mode','观测结果',['只完成一次','可以重复循环'],1)],
    '记录一次可重复循环、用时为偶数且不少于 4 秒的试验。保持其他条件不变，把用时减半。',
    '每次从静止开始和结束，忽略负载动能变化。用模拟观测比较数据，单次位移不证明热机能连续运行。',
    ({weight,height,seconds,mode},previous)=>{
      const work=weight*height;
      const ready=previous?.mode===1&&previous.seconds>=4&&previous.seconds%2===0;
      return result([['有用功',unit(work,'J')],['平均输出功率',unit(work/seconds,'W')],['效率',n(work*2)+'%']],
        bars('输入能量分配','J',[['有用功',work],['其余',50-work]]),
        ready&&mode===1&&weight===previous.weight&&height===previous.height&&2*seconds===previous.seconds,
        ready?'只把时间减半，负载、高度和可重复性保持不变。':'请选择可重复循环，用 4、6、8 或 10 秒作为第一组时间并记录。',
        '用时减半，平均输出功率变为两倍。但输入能量与有用功都没变，效率也没变。');
    }),
  95: experiment('同一批货，谁更省电',
    '每次把重 100 N 的货提升 3 m。基准设备平均输入功率 50 W、用时 10 s。分别调试另一台设备和每日班次。',
    [range('p','新设备平均输入功率',20,80,60,'W',5),range('t','单次用时',4,18,8,'s'),
      range('trips','每日提升次数',10,60,30,'次',10)],
    '在有正损耗的前提下，每次不超过 8 秒，效率至少 75%，一天节电至少 3000 J。',
    '两设备承担完全相同的任务。只从电源取能，无储能释放，起止速度相同。忽略待机电耗和回程。',
    ({p,t,trips})=>{
      const b=liftBudget(p,t,trips);
      if(!b.feasible) return result([['校验','输入不足'],['输入能量',unit(b.input,'J')],['所需有用功','300 J']],
        bars('单次能量','J',[['输入',b.input],['需求',300]]),false,
        '这组输入小于提升所需的有用功，无法完成任务。请调整功率或时间，不能把损耗记成负数。','');
      return result([['效率',n(b.efficiency)+'%'],['单次损耗',unit(b.loss,'J')],['每日节电',unit(b.saving,'J')]],
        bars('单次能量','J',[['基准',500],['新输入',b.input],['有用功',b.useful]]),
        b.loss>0&&t<=8&&b.efficiency>=75&&b.saving>=3000,
        !b.loss?'恰好 100% 属于无损耗的理想上限，这里要求计入正损耗。':
          t>8?'先满足时间条件，每次最多用 8 秒。':b.efficiency<75?'有用功 300 J，效率至少 75% 对单次电能输入提出什么上限？':
          '每天节电量取两方案单次输入之差，乘以相同的每日班次。',
        '输入功率与时间的乘积决定单次耗电量。比较相同班次时，还得确认每一次都能完成提升任务。');
    })
};

thermalExperiments[54].scan = {key:'ticks',label:'逐步扩散',delay:135};
thermalExperiments[57].scan = {key:'angle',label:'转动曲轴',delay:135};
export const thermalInitial = id => defaults(thermalExperiments[id]);
export function mountThermal(host,id) {
  const lab=thermalExperiments[id];
  if (!lab) throw new RangeError('未知热学实验编号');
  return mountReadingLab(host,lab,'thermal-lab');
}
