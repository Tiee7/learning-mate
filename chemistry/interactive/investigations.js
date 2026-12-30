// 可撤销的离散教学模型。每次操作只返回新状态，读数和结论均由状态推导。
(() => {
  const act=(label,change,allowed=()=>true)=>({label,change,allowed})
  const patch=(s,k,value)=>({...s,[k]:value})
  const adjust=(name,k,delta,min,max)=>act(name,s=>patch(s,k,s[k]+delta),s=>s[k]+delta>=min&&s[k]+delta<=max)
  const toggle=(name,k)=>act(name,s=>patch(s,k,!s[k]))
  const measure=(headline,metrics,trace,hint,done,values)=>({headline,metrics,trace,hint,done,values})
  const pct=(a,b)=>+(100*a/b).toFixed(2)+'%'
  const mass=x=>x+' g'
  const ion=n=>n>0?'+'+n:String(n)
  const mul=(n,t)=>n===1?t:n+t
  const tracers=['甲','乙','丙','丁']
  const panels={
    '03':{
      title:'找出能比较的两组记录',
      goal:'甲用凉水、慢搅、粗粒糖。让乙组仅水温不同，记录三次后比较平均用时。',
      scope:'虚拟秒数只适用于此题。水量、糖量及终点一致，两温度下均能溶完。改动条件会重开一组记录。',
      start:{warm:true,fast:true,fine:true,n:0},
      actions:[
        ...['切换乙组水温','切换搅拌速度','切换糖的粒度'].map((label,i)=>{
          const key=['warm','fast','fine'][i]
          return act(label,s=>({...s,[key]:!s[key],n:0}))
        }),adjust('记录一次','n',1,0,3)
      ],
      read({warm,fast,fine,n}){
        const mean=60-12*warm-8*fast-6*fine
        const times=[mean+1,mean-2,mean+1].slice(0,n)
        const valid=warm&&!fast&&!fine
        return measure([warm?'温水':'凉水',fast?'快搅':'慢搅',fine?'细粒':'粗粒'].join(' · '),
          [['甲组用时 / 秒','59、60、61'],['乙组用时 / 秒',times.join('、')||'尚未记录'],['乙组均值',n===3?mean+' 秒':'待记录']],
          '甲组均值 60 秒。乙组已记录 '+n+' / 3 次。',
          !warm?'两组水温相同，不能检验温度。':fast||fine?'温度之外仍有差异，检查搅拌与粒度。':n<3?'变量已对齐，再收集 '+(3-n)+' 次记录。':'甲乙平均溶解时间相差 12 秒。只能比较给定条件下的用时。',
          valid&&n===3,{valid,times,mean})
      },
      predict:['用时短能证明最多溶得更多吗？','能','不能',1,'用时和达到饱和时能溶多少需要不同证据。']
    },
    '08':{
      title:'追踪四个水分子',
      goal:'让四个水分子都进入气相，再让其中两个回到液相，查看水分子的总数。',
      scope:'密闭体系的符号计数。每份代表一个示踪分子，不按体积画比例，不表示真实分子只能单向运动。',
      start:{gas:0,seen:false},
      actions:tracers.map((id,i)=>act('让 '+id+'·H₂O 换相',s=>{
        const gas=s.gas^(1<<i)
        return {gas,seen:s.seen||gas===15}
      })),
      read({gas,seen}){
        const tags=tracers.map(k=>k+'·H₂O')
        const inGas=tags.filter((_,i)=>gas&(1<<i))
        const inLiquid=tags.filter((_,i)=>!(gas&(1<<i)))
        const vapor=inGas.length
        return measure('液相 '+(4-vapor)+'　气相 '+vapor,
          [['液相分子',inLiquid.join(' ')||'无'],['气相分子',inGas.join(' ')||'无'],['总分子数',4]],
          '氢原子 8 个，氧原子 4 个。每个分子仍含两个氢原子和一个氧原子。',
          !seen?'先看所有示踪分子都处于气相的记录。':vapor!==2?'回到两相各有两个分子的状态。':'两相各有两个，水分子的组成始终不变。',
          seen&&vapor===2,{liquid:inLiquid.length,vapor,inGas,inLiquid})
      },
      predict:['汽化后，示踪分子还保持原有组成吗？','保持','拆成氢和氧',0,'状态变化改变聚集状态，水分子没有被拆开。']
    },
    '10':{
      title:'电子去了哪一个粒子',
      goal:'让镁原子模型转出两个电子，两个氯原子模型各接收一个，核对总电子数与净电荷。',
      scope:'只表示电子和电荷的账目，略去实际反应物结构和反应历程，不模拟材料制备。每个氯最多接收一个电子。',
      start:{a:false,b:false},
      actions:[toggle('在镁与氯甲间转移一个电子','a'),toggle('在镁与氯乙间转移一个电子','b')],
      read({a,b}){
        const n=Number(a)+Number(b),mg=12-n,cl1=17+Number(a),cl2=17+Number(b)
        return measure('净电荷 '+ion(n-a-b)+'　电子总数 '+(mg+cl1+cl2),
          [['镁 · 12 个质子',mg+' 个电子，电荷 '+ion(n)],['氯甲 · 17 个质子',cl1+' 个电子，电荷 '+ion(-a)],['氯乙 · 17 个质子',cl2+' 个电子，电荷 '+ion(-b)]],
          '镁已转出 '+n+' 个电子，原子核中的质子数不变。电荷按单位电荷计。',
          n<2?'已接收过电子的氯再次被选中会退还电子。':'一个 Mg²⁺ 与两个 Cl⁻ 电荷相抵，组成比为 1∶2。',n===2,
          {mg,cl1,cl2,net:n-a-b})
      },
      predict:['把一个电子从镁转到氯后，三个粒子的净电荷怎样？','变成正一','仍是零',1,'镁和氯的电荷分别增加和减少一个单位，合计不变。']
    },
    '14':{
      title:'拆开一组硫酸铝',
      goal:'逐层展开下标与括号。先核对一组中各元素的原子个数，再拼出三组并数出硫与氧的总数。',
      scope:'以化学式 Al₂(SO₄)₃ 表示组成。下列分组仅用于计数，不把盐称作独立分子。',
      start:{groups:1,expanded:false,checked:false},
      actions:[act('展开或合上括号',s=>({...s,expanded:!s.expanded,checked:s.checked||s.groups===1&&!s.expanded})),adjust('增加一组','groups',1,1,4),adjust('减少一组','groups',-1,1,4)],
      read({groups:g,expanded,checked}){
        const al=2*g,s=3*g,o=4*s
        return measure(mul(g,'Al₂(SO₄)₃'),[['铝原子',al],['硫原子',expanded?s:'未展开'],['氧原子',expanded?o:'未展开']],
          expanded?'每组 · Al × 2，(S × 1、O × 4) 重复 3 次。硫和氧合计 '+(s+o)+' 个。':'每组 • Al₂　(SO₄)　(SO₄)　(SO₄)',
          !checked?'请先在一组时展开，避免直接相加。':g===3&&expanded?'单组硫和氧共 15 个，三组共 45 个。':'前置系数乘整个式子。调整为三组并展开。',
          checked&&g===3&&expanded,{al,s,o})
      },
      predict:['括号外的 3 乘到哪些元素？','仅氧','硫和氧',1,'括号外的下标只作用于括号内部的整个原子团。']
    },
    '17':{
      title:'同一次反应，两种称量范围',
      goal:'让反应完成，再把所有生成的气体转入接收室。对同一终态分别读取主室和整个系统的质量。',
      scope:'虚拟双室系统，主室初始 86 g，接收室初始按 0 g 计。均已扣除容器质量。两室整体与外界无物质交换。',
      start:{formed:0,moved:0,both:false},
      actions:[adjust('反应生成 1 g 气体','formed',1,0,3),act('转移 1 g 至接收室',s=>patch(s,'moved',s.moved+1),s=>s.moved<s.formed),toggle('切换称量范围','both')],
      read({formed,moved,both}){
        const main=86-moved,total=main+moved
        return measure((both?'两室合计 ':'仅主室 ')+mass(both?total:main),
          [['主室非气态物',mass(86-formed)],['留在主室的气体',mass(formed-moved)],['接收室气体',mass(moved)]],
          '主室 '+mass(main)+' ＋ 接收室 '+mass(moved)+' ＝ '+mass(total),
          formed<3?'反应只转化物质，尚未转移的气体仍在主室。':moved<3?'把已生成的气体移到接收室，比较主室读数。':!both?'主室只有 83 g。把接收室也计入。':'两个室合计仍是 86 g。主室减少的质量全部留在接收室。',
          formed===3&&moved===3&&both,{main,total,formed,moved})
      },
      predict:['只生成气体、还没转走时，主室质量怎样变化？','不变','变小',0,'气体在主室内仍有质量。只有离开统计范围，主室才会变轻。']
    },
    '18':{
      title:'从模型反推最简配平',
      goal:'把四个水分子的原子重新组合成氢分子和氧分子。用完原子，确认两边守恒，再将系数约简。',
      scope:'水通电分解的原子计数。待分配的 H、O 只是纸面计数，不表示真实中间产物。全程不模拟装置或操作。',
      start:{h:0,o:0,reduced:false},
      actions:[
        act('配出一个 H₂',s=>patch(s,'h',s.h+1),s=>s.h<4&&!s.reduced),
        act('配出一个 O₂',s=>patch(s,'o',s.o+1),s=>s.o<2&&!s.reduced),
        act('系数同时除以 2',s=>patch(s,'reduced',true),s=>s.h===4&&s.o===2&&!s.reduced)
      ],
      read({h,o,reduced}){
        const leftH=8-2*h,leftO=4-2*o,ok=!leftH&&!leftO
        return measure(reduced?'2H₂O → 2H₂↑ + O₂↑':ok?'4H₂O → 4H₂↑ + 2O₂↑':'氢分子 '+h+'　氧分子 '+o,
          [['未分配的 H',leftH],['未分配的 O',leftO],['模型中的产物分子数',h+o]],
          '初始模型共 8 个氢原子、4 个氧原子。通电是反应条件。',
          reduced?'约简的是表示比例的系数。实际模型仍有四个氢分子和两个氧分子。':ok?'两侧都守恒，系数还有公因数。':'每次分配消耗同种原子两个，不能修改分子的组成。',reduced,{leftH,leftO,h,o})
      },
      predict:['原子都用完时产物分子数也必须是四个吗？','必须是四个','可以改变',1,'化学变化前后，各元素原子个数不变，分子数可以变化。']
    },
    '30':{
      title:'铁与铜的质量去向',
      goal:'跟踪给定反应中 14 g 铁的去向，核算固体和溶液各自的质量变化。',
      scope:'虚拟 Fe + CuSO₄ → FeSO₄ + Cu。起始铁 21 g、溶液 400 g，含足量硫酸铜。取 Fe 为 56、Cu 为 64，忽略其他反应和损失。',
      start:{steps:0,liquid:false},
      actions:[adjust('推进一段反应','steps',1,0,3),toggle('切换固体与溶液','liquid')],
      read({steps:k,liquid}){
        const fe=7*k,cu=8*k,solid=21-fe+cu,solution=400+fe-cu
        return measure((liquid?'溶液 ':'固体 ')+mass(liquid?solution:solid),
          [['转入溶液的铁',mass(fe)],['析出的铜',mass(cu)],['固体与溶液合计',mass(solid+solution)]],
          '固体 '+mass(solid)+'，溶液 '+mass(solution)+'。每段有 7 g 铁进入溶液，同时析出 8 g 铜。',
          k>2?'已经超过目标质量，用撤销退回上一步。':k<2?'再推进反应，留意固相与液相的增减。':!liquid?'固体净增 2 g。再看溶液一侧。':'有 14 g 铁进入、16 g 铜离开，溶液净减 2 g。',k===2&&liquid,{solid,solution,fe,cu})
      },
      predict:['析出 8 g 铜时，固体只增加 1 g 的原因是？','有 7 g 铁进入溶液','质量消失了 7 g',0,'称量的固体同时失去铁、得到铜。']
    },
    '34':{
      title:'降温析晶与回温',
      goal:'从 40 ℃ 的饱和溶液降到 20 ℃，核对晶体质量。滤走晶体后回到 40 ℃，看能否恢复原浓度。',
      scope:'虚拟固体甲在 20、30、40 ℃ 的溶解度分别为 20、35、50 g（每 100 g 水）。水量固定 80 g。各步均已平衡，析出无水晶体，过滤不损失母液。',
      start:{t:2,out:0},
      actions:[adjust('降温 10 ℃','t',-1,0,2),adjust('升温 10 ℃','t',1,0,2),
        act('滤走全部晶体',s=>patch(s,'out',40-[16,28,40][s.t]),s=>40-s.out>[16,28,40][s.t])],
      read({t,out}){
        const capacity=80*[20,35,50][t]/100, dissolved=Math.min(40-out,capacity),crystal=40-out-dissolved
        return measure([20,30,40][t]+' ℃　'+(dissolved===capacity?'饱和':'不饱和'),
          [['最多溶解',mass(capacity)],['已溶',mass(dissolved)],['杯底晶体',mass(crystal)],['已滤走',mass(out)]],
          '溶液质量分数 '+pct(dissolved,80+dissolved)+'。杯内外甲总量 '+mass(dissolved+crystal+out)+'。',
          out===24?(t===2?'升温只增大容量，滤走的 24 g 不会自己回来。':'回温到 40 ℃，观察溶液状态。'):t===0?'有晶体时才能过滤。':'先降至 20 ℃，再把该温度下的全部晶体滤走。',
          out===24&&t===2,{capacity,dissolved,crystal,out})
      },
      predict:['过滤掉晶体后升温，已经滤走的溶质会回来吗？','会','不会',1,'升温改变给定物质的溶解度，不能改变已经取走的质量。']
    },
    '35':{
      title:'余固、补水与质量分数',
      goal:'在有余固的饱和溶液中分次补水，直到固体恰好溶完，再多加一次水，找出浓度开始降低的那一步。',
      scope:'温度固定。虚拟甲的溶解度为 10 g，开始有 100 g 水、15 g 甲。每步先达到平衡，不损失物质。',
      start:{water:100},
      actions:[adjust('补水 25 g','water',25,100,200)],
      read({water}){
        const dissolved=Math.min(water/10,15),residue=15-dissolved,solution=water+dissolved
        return measure('溶质质量分数 '+pct(dissolved,solution),[['水',mass(water)],['溶质',mass(dissolved)],['余固',mass(residue)],['溶液',mass(solution)]],
          '分数计算　'+dissolved+' ÷ '+solution+' × 100%。余固不进分母。',
          residue?'水增加，更多甲溶入，仍处于饱和状态。':water===150?'刚好全部溶解，仍饱和。再加一次水。':'已无余固供给溶质。水量从 150 g 增至 175 g 时浓度第一次降低。',water>150,{water,dissolved,residue,solution})
      },
      predict:['第一份水加入后，平衡时的浓度一定降低吗？','不一定','一定降低',0,'有余固时，溶解的质量也可能随水量增加。']
    },
    '38':{
      title:'相同颜色，不同酸碱性',
      goal:'依次核对两份均使酚酞无色的虚拟水样。比较 pH 测量结果，判断哪份呈碱性。',
      scope:'25 ℃ 下的简化记录。仪器读数精确到题设整数，酚酞变色区间约 pH 8.2–10。只读取已有数据。',
      start:{a:false,b:false,choice:''},
      actions:[act('读取甲的 pH',s=>patch(s,'a',true),s=>!s.a),act('读取乙的 pH',s=>patch(s,'b',true),s=>!s.b),
        ...['甲','乙'].map(sample=>act('选'+sample+'为碱性',s=>patch(s,'choice',sample),s=>s.a&&s.b&&s.choice!==sample))],
      read({a,b,choice}){
        return measure('酚酞均无色',[['甲的 pH',a?6:'待测'],['乙的 pH',b?8:'待测'],['选择',choice||'未判断']],
          '同一种指示剂的颜色，只能提供范围信息。',
          !a||!b?'请先取得两份独立的 pH 记录。':choice==='甲'?'低于 7 的甲呈酸性，再比较乙。':choice==='乙'?'乙的 pH 大于 7，却低于酚酞明显变色的范围。':'比较两份记录与 7 的大小关系。',
          choice==='乙',{a,b,choice})
      },
      predict:['酚酞都无色，两份水样就都呈中性吗？','可以确定','无法确定',1,'pH 为 6 或 8 的无色水样都可能使酚酞保持无色。']
    }
  }
  // 每一步指模型中的一份电荷配对，非实际加料量、剂量或实验步骤。
  for(const acid of [true,false]){
    const id=acid?'40':'42'
    const first=acid?'H⁺':'Ca²⁺',second=acid?'OH⁻':'CO₃²⁻',product=acid?'H₂O':'CaCO₃↓'
    const charge=acid?1:2
    panels[id]={
      title:acid?'中和后还剩哪些离子':'沉淀把哪些离子带走了',
      goal:acid?'氢离子有 5 份，氢氧根有 3 份。逐对结合，找出结束时留在溶液中的离子。':'钙离子有 3 份，碳酸根有 5 份。配对形成沉淀，再查看留在水中的离子。',
      scope:acid?'稀盐酸和氢氧化钠稀溶液的符号模型。省略原有溶剂水和水自身电离，H⁺ 为简写。份数只作相对计数，不能直接求 pH。':'两种稀溶液中的氯化钙和碳酸钠已满足生成碳酸钙沉淀的条件。忽略微量溶解及其他反应。份数仅作相对计数。',
      start:{pairs:0,spectators:false,mispaired:false},
      actions:[
        act('配对 '+first+' 和 '+second,s=>({...s,pairs:s.pairs+1,mispaired:false}),s=>s.pairs<3),
        toggle('显示或隐藏旁观离子','spectators'),
        act('尝试配对 Na⁺ 和 Cl⁻',s=>patch(s,'mispaired',true),s=>!s.mispaired&&s.pairs<3)
      ],
      read({pairs,spectators,mispaired}){
        const a=(acid?5:3)-pairs,b=(acid?3:5)-pairs
        const sodium=(acid?3:10),chloride=acid?5:6
        const net=charge*(a-b)+sodium-chloride
        const rows=[[first+' 余量',a],[second+' 余量',b],[product+' 新生成',pairs]]
        if(spectators)rows.push(['Na⁺ 份数',sodium],['Cl⁻ 份数',chloride])
        return measure(product+'　'+pairs+' 份',rows,
          spectators?'溶液净电荷　'+charge+' × ('+a+' − '+b+') + '+sodium+' − '+chloride+' = '+net:'部分离子尚未显示，不能只用当前两项判断溶液净电荷。',
          mispaired?'在该稀溶液中，Na⁺ 与 Cl⁻ 保持分散，计数不变。试试另一对。':pairs<3?'先将能结合的离子一一配对。':!spectators?'有一种离子已用完，再打开旁观离子核算总电荷。':acid?'剩余 2 份 H⁺，仍呈酸性。Na⁺、Cl⁻ 没有被消耗，整体电中性。':'剩余 2 份碳酸根，共带 4 个单位负电荷，与旁观离子一起仍电中性。',
          pairs===3&&spectators,{a,b,sodium,chloride,pairs,net})
      },
      predict:acid?['中和已发生，溶液还能呈酸性吗？','能','不能',0,'氢离子过量时，发生过中和的溶液仍可显酸性。']:['沉淀后，溶液中的 Na⁺ 数目会减少吗？','会','不会',1,'进入沉淀的是钙离子和碳酸根。钠离子仍留在水中。']
    }
  }
  globalThis.chemInvestigations=panels
})()
