/**
 * 物理八下 · 读数和控制变量
 * 范围和选项按显示单位输入，模型内显式换算。
 * 模拟数据只用于推理，不能替代实际器材的操作与测量。
 */
const fmt = (n, precision = 2) => typeof n === 'number'
  ? String(Number(n.toFixed(precision))) : n;
const near = (x, y) => Math.abs(x - y) < 1e-8;
const range = (key, label, unit, min, max, step, initial) =>
  ({key, label, unit, min, max, step, initial});
const choice = (key, label, options, initial = 0) =>
  ({...range(key, label, '', 0, options.length - 1, 1, initial), options});
const lab = (title, goal, conditions, controls, measure) =>
  ({title, goal, conditions, controls, measure});
const result = (values, plot, explanation, solved, hint) =>
  ({values, plot, explanation, solved, hint});

// 只表示数学量。量纲不同的数据不共用一条数轴。
const curve = (xLabel, yLabel, maxX, maxY, x, fn) =>
  ({type: 'curve', xLabel, yLabel, maxX, maxY, x, fn});
const bars = (label, max, rows) => ({type: 'bars', label, max, rows});
const scale = (label, max, value, divisions) => ({type: 'scale', label, max, value, divisions});
const arrows = (first, second, offset = false, showSum = false) =>
  ({type: 'arrows', first, second, offset, showSum});
const direction = n => near(n, 0) ? '无方向' : n > 0 ? '向右' : '向左';
const force = (key, label, initial) => range(key, label, 'N', 1, 8, 1, initial);
const density = (initial = 1000) => range('rho', '液体密度', 'kg/m³', 800, 1400, 50, initial);
const height = (initial = 2) => range('h', '提升高度', 'm', 1, 5, 1, initial);
const experiments = {
  29: lab('改变力的作用点', '用 3 N 的力，使原本静止的杆有顺时针转动趋势，且作用点离轴尽量远。',
    '水平轻杆在左端有固定转轴。力垂直于杆，观察刚施力时。力与距离的乘积仅用来比较转动效果。',
    [force('f', '施力大小', 3), range('d', '作用点到轴', 'cm', 0, 60, 5, 25),
      choice('dir', '施力方向', ['竖直向上', '竖直向下'])],
    ({f, d, dir}) => {
      const turn = d === 0 ? '无' : dir ? '顺时针' : '逆时针';
      return result([['转动趋势', turn], ['力 × 距离', f * d, 'N·cm']],
        curve('距离 / cm', '力 × 距离 / (N·cm)', 60, 480, d, x => f * x),
        `力为 ${f} N 时，作用点离轴越远，转动效果越明显。反向施力会反转转动趋势，图中只比较大小。`,
        f === 3 && d === 60 && dir === 1,
        '要让右端往下，力应朝哪边？力作用在轴上时又会怎样？');
    }),

  30: lab('给弹簧测力计读数', '先读刻度，再填写示数。换一个伸长量，试试还能读准吗？',
    '弹簧原长 8 cm，空载时沿测力方向调零。在线性范围内，每伸长 1 cm，拉力增加 0.5 N。长刻度之间有 5 小格。',
    [range('stretch', '弹簧伸长量', 'cm', 0, 10, 0.4, 4.8),
      range('reading', '你的读数', 'N', 0, 5, 0.2, 0)],
    ({stretch, reading}) => {
      const f = stretch * 0.5;
      return result([['量程', '0–5', 'N'], ['分度值', 0.2, 'N'], ['你的读数', reading, 'N']],
        scale('测力计 / N', 5, f, 25),
        `受力后弹簧总长 ${fmt(8 + stretch)} cm，减去原长得到伸长量。先找指针所在或左边的整牛刻度，再按每小格 0.2 N 计数。`,
        near(f, reading), reading > f ? '读数偏大。1 N 分成 5 格，不能按每格 1 N 读。'
          : '读数偏小。可用伸长量乘每厘米的示数变化，核对刻度。');
    }),

  31: lab('换个地点称重', '让质量为 5 kg 的物体在月面附近受到的重力显示为 8 N。',
    '近似取地表 g = 9.8 N/kg、月面 g = 1.6 N/kg。质量固定时，换地点只改变这里的重力。',
    [range('m', '质量', 'kg', 1, 10, 1, 3), choice('site', '所在位置', ['地表附近', '月面附近'])],
    ({m, site}) => {
      const g = site ? 1.6 : 9.8;
      return result([['质量', m, 'kg'], ['重力', m * g, 'N'], ['方向', '竖直向下']],
        curve('质量 / kg', '重力 / N', 10, 100, m, x => g * x),
        `G = mg = ${m} × ${g} N = ${fmt(m * g)} N。重力方向竖直向下，并不总与斜面垂直。`,
        m === 5 && site === 1, '只改质量会换掉研究对象。先选定同一物体，再切换测量地点。');
    }),

  32: lab('阻力越小，滑行越久吗', '让滑块在 6 s 时仍以初速度匀速前进。',
    '质量为 1 kg，初速度为 4 m/s。竖直方向受力平衡，滑行时水平方向只有恒定阻力，停止后保持静止。零阻力是理想推论。',
    [range('drag', '滑行阻力', 'N', 0, 2, 0.5, 1), range('t', '观察时刻', 's', 0, 8, 0.5, 3)],
    ({drag, t}) => {
      const v = time => Math.max(0, 4 - drag * time);
      const moving = drag ? Math.min(t, 4 / drag) : t;
      const s = moving * (4 + v(t)) / 2;
      return result([['速度', v(t), 'm/s'], ['路程', s, 'm']],
        curve('时间 / s', '速度 / (m/s)', 8, 4, t, v),
        drag ? '运动时速度不断减小。减小阻力，停止前通过的路程会更长。'
          : '合力为零时，运动物体保持匀速直线运动。惯性是物体的性质，不是维持运动的一股力。',
        t === 6 && drag === 0, '将时刻调到 6 s，再比较曲线。哪种条件下速度始终不变？');
    }),

  33: lab('合力为零，物体就平衡吗', '让同一刚体上的两个水平力满足二力平衡条件。',
    '刚体可自由移动和转动，其他力的平移和转动效果均抵消。箭头显示方向和大小，错开的箭头代表两条平行作用线。',
    [force('a', '向右的力', 4), force('b', '第二个力', 6),
      choice('mode', '第二个力的位置与方向', ['错开向左', '同线向右', '同线向左'])],
    ({a, b, mode}) => {
      const bSigned = mode === 1 ? b : -b;
      const ok = mode === 2 && a === b;
      return result([['水平力矢量和大小', Math.abs(a + bSigned), 'N'], ['二力平衡', ok ? '满足' : '不满足']],
        arrows(a, bSigned, mode === 0),
        mode === 0 && a === b ? '两个力等大反向，平移效果抵消。上方向右、下方向左，共同使物体有顺时针转动趋势。'
          : '二力平衡要求同一物体、大小相等、方向相反、作用在同一直线上。平衡时物体也可以做匀速直线运动。',
        ok, mode === 0 && a === b ? '合力虽为零，两力却能使物体转动。仔细检查作用线。'
          : '先把两个力放在同一直线上，再逐项检查大小和方向。');
    }),

  34: lab('拉力表读出了什么', '保持压力为 8 N，找出让测力计示数为 4 N 的接触面。',
    '木块沿水平面匀速直线滑动，弹簧测力计水平拉动。模型比较两组理想化材料，数据不代表真实材料常数。',
    [range('normal', '接触面所受压力', 'N', 2, 10, 2, 6),
      choice('face', '接触面', ['甲面', '乙面'])],
    ({normal, face}) => {
      const ratio = face ? 0.5 : 0.25;
      const friction = normal * ratio;
      return result([['示数', friction, 'N'], ['滑动摩擦力', friction, 'N']],
        curve('压力 / N', '拉力 / N', 10, 5, normal, x => x * ratio),
        '匀速直线滑动且水平方向仅受拉力和摩擦力时，可用拉力大小表示滑动摩擦力大小。比较两种表面，要保持压力相同。',
        normal === 8 && near(friction, 4), '同一压力下比较两次拉力。不要同时改变表面和压力。');
    }),

  35: lab('同时施加两个力，怎样等效替换', '让两个非零的同线力方向相反，合力为向左 3 N。',
    '在同一物体上沿同一直线施力，以向右为正方向。箭头长度与力的大小成正比，合力单独列出。',
    [range('a', '第一个力', 'N', -8, 8, 1, 5), range('b', '第二个力', 'N', -8, 8, 1, -3)],
    ({a, b}) => result([['合力大小', Math.abs(a + b), 'N'], ['合力方向', direction(a + b)]],
      arrows(a, b, false, true),
      `带方向相加得 ${a} + (${b}) = ${a + b} N。合力等效替代两个分力，不在原来的两个力之外再加一次。`,
      a * b < 0 && a + b === -3, '负数表示向左。让向左的力比向右的力大 3 N。')),
};
Object.assign(experiments, {
  36: lab('压痕背后的面积', '压力固定为 60 N，调出 15 kPa 的平均压强。',
    '压力垂直接触面，受力面积指实际接触部分。1 cm² = 0.0001 m²，1 kPa = 1000 Pa。',
    [range('f', '压力', 'N', 10, 100, 10, 60), range('area', '受力面积', 'cm²', 10, 100, 10, 20)],
    ({f, area}) => {
      const p = f * 10000 / area;
      return result([['换算面积', area / 10000, 'm²', 4], ['平均压强', p / 1000, 'kPa']],
        curve('压力 / N', '平均压强 / kPa', 100, 100, f, x => x * 10 / area),
        `p = F/S。当前压力除以实际接触面积得到约 ${fmt(p)} Pa。图线表示在当前面积下改变压力的结果。`,
        f === 60 && near(p, 15000), '先恢复 60 N，再把面积扩大或缩小。压强太大时需要增大受力面积。');
    }),

  37: lab('同一深度，朝向重要吗', '选择水（1000 kg/m³），让探头测得 6 kPa 的液体压强。再改方向复核。',
    '静止、均匀液体，液面敞开。显示相对大气压的压强，g 取 10 N/kg。深度从液面竖直向下量。',
    [density(), range('depth', '探头深度', 'cm', 0, 100, 5, 30),
      choice('side', '探头朝向', ['向上', '水平', '向下'])],
    ({rho, depth}) => {
      const p = d => rho * 10 * d / 100 / 1000;
      return result([['液体压强', p(depth), 'kPa', 3], ['深度', depth / 100, 'm']],
        {...curve('深度 / cm', '液体压强 / kPa', 100, 16, depth, p), precision: 3},
        '液体压强 p = ρgh。同一静止液体在同一深度向各方向的压强相等。探头离容器底多远不直接决定压强。',
        rho === 1000 && near(p(depth), 6), '先核对密度，再改变深度。只转动探头，不会改变读数。');
    }),

  38: lab('大气能托起多高的液柱', '外界大气压为 102 kPa 时，找出仅需 75 cm 高就能平衡的液柱。',
    '仅作虚拟比较。管顶为真空，忽略蒸气压与毛细效应，g 取 10 N/kg。请勿自行接触汞。',
    [range('p', '大气压', 'kPa', 60, 105, 1, 100),
      choice('fluid', '液柱材料', ['水', '汞'])],
    ({p, fluid}) => {
      const rho = fluid ? 13600 : 1000;
      const h = 1000 * p / (rho * 10);
      return result([['密度', rho, 'kg/m³'], ['平衡高度', h * 100, 'cm']],
        bars('平衡高度 / cm', 1100, [['水', p * 10], ['汞', p * 10 / 13.6]]),
        '大气压等于液柱产生的压强。保持外界气压相同，液体密度越大，平衡所需的竖直高度越小。',
        p === 102 && near(h, 0.75), '把气压调到 102 kPa，比较两种液体。注意读厘米而非米。');
    }),

  39: lab('水能被推上来吗', '泵口高出水面 6 m。让进水阀处于可能进水的行程，且可用压差比所需压差多 10 kPa。',
    '简化活塞泵。外界 100 kPa，水密度 1000 kg/m³，g 取 10 N/kg。设置的是上提时泵内气压，忽略阀阻及流动损耗。',
    [range('h', '泵口距水面', 'm', 1, 12, 1, 6),
      range('inside', '上提时泵内气压', 'kPa', 10, 90, 10, 50),
      choice('stroke', '活塞行程', ['下压', '上提'])],
    ({h, inside, stroke}) => {
      const available = 100 - inside;
      const diff = available - 10 * h;
      const state = !stroke ? '进水阀关闭' : diff > 0 ? '可进水' : diff === 0 ? '恰好平衡' : '压差不足';
      return result([['上提平衡高度', available / 10, 'm'], ['本行程', state]],
        bars('上提压差 / kPa', 120, [['可用', available], ['所需', 10 * h]]),
        stroke ? '上提时泵内压强降低，活塞阀关闭。外界大气压推动水上升，刚好平衡时不能继续推动水流。'
          : '下压时进水阀关闭，活塞阀可打开，已有的水移到活塞上方。图中两项用来预测下一次上提。',
        stroke === 1 && h === 6 && diff === 10, '每多提升 1 m 就多需要 10 kPa。上提时用外界压强减去泵内压强。');
    }),

  40: lab('变窄的管道', '入口流速保持 2 m/s，让窄段流速为 4 m/s，再比较两处静压。',
    '密度为 1000 kg/m³ 的水在水平管中稳定流动，入口相对大气压为 50 kPa。忽略黏性损耗。用连续性和伯努利关系作定量拓展。',
    [range('speed', '入口流速', 'm/s', 1, 3, 1, 2), range('ratio', '入口面积 ÷ 窄段面积', '倍', 1, 3, 0.5, 1.5)],
    ({speed, ratio}) => {
      const v = speed * ratio;
      const p = 50 - (v ** 2 - speed ** 2) / 2;
      return result([['窄段流速', v, 'm/s'], ['窄段静压', p, 'kPa', 3]],
        bars('相对大气的静压 / kPa', 50, [['入口', 50], ['窄段', p]]),
        '相同时间内流过两截面的水量相同。面积减小会使水流加快，在该模型中静压随之降低。不能跨高度或跨流体直接比较。',
        speed === 2 && v === 4, '保持入口流速，改变两段截面积之比。');
    }),
});
// 浮力实验中 V 用 cm³，ρ 用 kg/m³，因此 ρgV = ρV / 100000（g 取 10）。
const buoyancy = (rho, volume) => rho * volume / 100000;
Object.assign(experiments, {
  41: lab('测力计的示数为什么变小了', '物块完全浸没时，让测力计示数恰好为 1.6 N。',
    '重 4 N、体积 200 cm³ 的实心块由上方的测力计悬挂，保持静止，不接触容器，g 取 10 N/kg。忽略液面处的表面张力。',
    [density(), range('volume', '浸入体积', 'cm³', 0, 200, 20, 80)],
    ({rho, volume}) => {
      const fb = buoyancy(rho, volume);
      return result([['测力计示数', 4 - fb, 'N'], ['浮力', fb, 'N']],
        bars('受力大小 / N', 4, [['重力', 4], ['拉力', 4 - fb], ['浮力', fb]]),
        '静止时重力与拉力、浮力平衡。称重法求浮力要用重力减去浸液后的拉力，物块本身的重力没有变小。',
        volume === 200 && near(fb, 2.4), '先让物块完全浸入。若示数太大，需要更大的浮力。');
    }),

  42: lab('用溢水检验浮力', '让物块排开 150 cm³ 液体，完整收集并使接液杯增重 1.8 N。再模拟漏接，比较两种方法。',
    '溢水杯起初装满至溢口。重 5 N 的物块由上方悬挂，静止且不接触容器。接液杯空重 0.5 N，g 取 10 N/kg。',
    [density(), range('volume', '排液体积', 'cm³', 0, 250, 10, 100),
      choice('loss', '收集状况', ['完整收集', '漏接 20%'])],
    ({rho, volume, loss}) => {
      const fb = buoyancy(rho, volume);
      const received = fb * (loss ? 0.8 : 1);
      return result([['悬线拉力', 5 - fb, 'N', 3], ['杯和液总重', 0.5 + received, 'N', 3]],
        bars('两种方法 / N', 4, [['重力减拉力', fb], ['总重减杯重', received]]),
        `称重法得 ${fmt(fb, 3)} N，杯增重 ${fmt(received, 3)} N。` +
          (loss && volume ? '漏接使收集法低估浮力。排开量未变，测力计示数不受影响。' : '无漏接时，两种方法在理想条件下应一致。'),
        loss === 0 && volume === 150 && near(fb, 1.8),
        loss ? '先排除漏接。排开的液体可能没有全部进入接液杯。' : '杯和液的总重须减去空杯重。排液体积固定后再选液体密度。');
    }),

  43: lab('从释放到漂浮', '在水中让物块从浸没静止释放后上浮，最终有四分之一体积露出液面。',
    '均匀液体足够深，物块体积 1000 cm³，完全浸没后释放，g 取 10 N/kg。最终状态考虑阻力使振动衰减。',
    [density(), range('block', '物块平均密度', 'kg/m³', 500, 1500, 50, 1100)],
    ({rho, block}) => {
      const fb = buoyancy(rho, 1000);
      const weight = block / 100;
      const state = block < rho ? '上浮' : block === rho ? '悬浮' : '下沉';
      const fraction = Math.max(0, 1 - block / rho);
      return result([['释放瞬间趋势', state], ['最终露出体积占比', 100 * fraction, '%']],
        bars('刚释放时 / N', 16, [['重力', weight], ['浮力', fb]]),
        block < rho ? `漂浮后排液体积变小，浮力从 ${fmt(fb)} N 减到 ${fmt(weight)} N，与重力平衡。`
          : block === rho ? '悬浮时物块完全浸没，浮力与重力相等。' : '刚释放时浮力小于重力，物块下沉。触底后的受力还要考虑容器作用。',
        rho === 1000 && near(fraction, 0.25), '选择水（1000 kg/m³）。露出四分之一，说明漂浮时排液体积占总体积的四分之三。');
    }),

  44: lab('给密度计标刻度', '在密度计距底端 10 cm 处标出正确的密度值，调节液体完成校验。',
    '理想直筒密度计竖直漂浮，总质量 12 g，截面积 1 cm²，全长 20 cm，重心足够低。刻度位置用距底端的高度表示。',
    [density(900), range('mark', '待标刻度', 'kg/m³', 800, 1400, 50, 1000)],
    ({rho, mark}) => {
      const depth = 12000 / rho;
      return result([['液面距底端', depth, 'cm'], ['所选刻度应距底端', 12000 / mark, 'cm']],
        {type: 'hydrometer', depth, mark, rho},
        '漂浮时排开液体的质量恒为 12 g。液体越密，所需排液体积越小，液面在密度计上越靠近底端。相等密度差对应的刻度间距不等。',
        rho === mark && near(depth, 10), '先让液面距底端 10 cm，再将所标的密度值与实际液体密度对照。');
    }),
});
Object.assign(experiments, {
  45: lab('用了力就一定做功吗', '物体水平移动 4 m，保持施力 30 N，使这个力做功为零。',
    '只研究选定力对物体做的功。物体沿水平直线向右运动，该力恒定，另有其他力作用。',
    [range('f', '力的大小', 'N', 10, 60, 10, 30), range('s', '水平路程', 'm', 0, 6, 1, 4),
      choice('vertical', '力的方向', ['水平向右', '竖直向上'])],
    ({f, s, vertical}) => {
      const w = x => vertical ? 0 : f * x;
      return result([['沿力方向的位移', vertical ? 0 : s, 'm'], ['该力做功', w(s), 'J']],
        curve('水平路程 / m', '该力做功 / J', 6, 360, s, w),
        vertical ? '力与位移垂直，物体在力的方向上没有移动。人可能感到疲劳，这个竖直力对物体所做的功却为零。'
          : `力与位移同向，W = Fs = ${f} × ${s} J = ${w(s)} J。`,
        f === 30 && s === 4 && vertical === 1, '保留给定力和路程。只改力的方向，观察图线。');
    }),

  46: lab('做功更多，功率就大吗', '甲做功 300 J，用时 6 s。让乙做功更多，但平均功率与甲相同。',
    '比较相同种类的功，时间为各自做这些功所用的全部时间。图中显示平均功率。',
    [range('w', '乙做的功', 'J', 100, 600, 50, 400), range('t', '乙用时', 's', 2, 12, 1, 6)],
    ({w, t}) => {
      const p = w / t;
      return result([['甲的功率', 50, 'W'], ['乙的功率', p, 'W']],
        bars('平均功率 / W', 300, [['甲', 50], ['乙', p]]),
        `P = W/t。乙每秒平均做功约 ${fmt(p)} J。不能只比做功多少，也不能只比较时间长短。`,
        w > 300 && near(p, 50), '让乙每秒也做 50 J 的功。想做更多功，乙需要比甲工作更长时间。');
    }),

  47: lab('质量、高度与速度', '把质量设为 2 kg，让动能和重力势能都为 100 J。',
    '地面为零势能面，速度相对地面，g 取 10 N/kg。定量拓展采用动能 mv²/2 和近地重力势能 mgh，重点比较变化趋势。',
    [range('m', '物体质量', 'kg', 1, 4, 1, 2), range('v', '速度', 'm/s', 0, 10, 1, 6),
      range('h', '离地高度', 'm', 0, 5, 0.5, 3)],
    ({m, v, h}) => {
      const kinetic = m * v * v / 2;
      const potential = m * 10 * h;
      return result([['动能', kinetic, 'J'], ['重力势能', potential, 'J']],
        bars('能量 / J', 200, [['动能', kinetic], ['重力势能', potential]]),
        '只改速度，检查哪一条会变。再固定速度只改高度。若质量加倍而速度和高度不变，两种能量都变为原来的两倍。',
        m === 2 && kinetic === 100 && potential === 100, '先固定质量。动能不足就增加速度，重力势能不足就增加高度。');
    }),

  48: lab('下落时能量去了哪里', '让物体从 10 m 下降到 4 m，克服阻力做功 12 J。此时还剩多少机械能？',
    '1 kg 物体由静止下落，g 取 10 N/kg。仅考虑重力和恒定向上阻力，零势能面为地面。高度为零时取落地前一瞬。',
    [range('h', '当前高度', 'm', 0, 10, 1, 7), range('drag', '阻力大小', 'N', 0, 5, 1, 0)],
    ({h, drag}) => {
      const potential = h * 10;
      const lost = (10 - h) * drag;
      const kinetic = 100 - lost - potential;
      return result([['机械能', 100 - lost, 'J'], ['克服阻力做功', lost, 'J']],
        bars('能量分配 / J', 100, [['重力势能', potential], ['动能', kinetic], ['转为内能', lost]]),
        `${potential} J + ${kinetic} J + ${lost} J = 100 J。${drag ? '有阻力时，减少的机械能转化为物体与环境的内能。' : '只有重力做功时，机械能保持不变。'}`,
        h === 4 && lost === 12, '高度 4 m 意味着已经下降 6 m。克服阻力做的功等于阻力乘下落距离。');
    }),

  49: lab('调平杠杆', '右侧固定 6 N、力臂 10 cm。让左侧用更小的力也能平衡。',
    '轻质水平杠杆从静止释放。箭头表示两侧向下的施力，长度与力成正比。力臂是支点到力作用线的垂直距离。',
    [force('f', '左侧力', 4), range('arm', '左侧力臂', 'cm', 5, 30, 5, 10)],
    ({f, arm}) => {
      const left = f * arm;
      return result([['左侧乘积', left, 'N·cm'], ['趋势', left === 60 ? '平衡' : left > 60 ? '左端下沉' : '右端下沉']],
        {...bars('力 × 力臂 / (N·cm)', 240, [['左侧', left], ['右侧', 60]]), type: 'lever', f, arm},
        '两端力与各自力臂的乘积相等时，杠杆平衡。若力斜着施加，杆上两点之间的距离一般不等于力臂。',
        left === 60 && f < 6, left === 60 ? '已经平衡。试着把左侧力减小，再次调平。' : '先把左侧力设在 6 N 以下，再改变左侧力臂，使乘积也为 60 N·cm。');
    }),

  50: lab('给杆秤校零与定标', '比较空秤已调零和未调零两种情况。选用已调零的秤，找出称量 300 g 砝码时秤砣的位置。',
    '秤盘力臂 5 cm，秤砣质量 100 g，水平时读数。未调零时秤盘侧有相当于 40 g 载荷的偏差。距离从秤砣零刻线量起。',
    [choice('zero', '空秤状态', ['未调零', '已调零']), range('d', '秤砣移动距离', 'cm', 0, 25, 1, 10),
      range('m', '盘中砝码', 'g', 0, 500, 20, 300)],
    ({zero, d, m}) => {
      const load = m + (zero ? 0 : 40);
      const indicated = 100 * d / 5;
      return result([['刻度对应', indicated, 'g'], ['横杆趋势', load === indicated ? '平衡' : load > indicated ? '盘端下沉' : '砣端下沉']],
        curve('秤砣移动距离 / cm', '校准后刻度 / g', 25, 500, d, x => 20 * x),
        '校零后平衡时，盘中物体质量乘 5 cm 等于 100 g 乘秤砣移动距离。没调零，即使杆已水平也会读错。',
        zero === 1 && m === 300 && load === indicated, zero ? '秤砣每移 1 cm，刻度改变 20 g。读数要在秤杆平衡时才有效。'
          : '把盘中砝码和秤砣移动距离都调到零，观察偏差，再切换到已调零的秤。');
    }),

  51: lab('多一段承重绳', '用 40 N 的力把重 120 N 的物体匀速提升 2 m，检查绳端移动了多远。',
    '理想装置，绳段均竖直，忽略滑轮与绳重、摩擦及绳的伸长。承重段数按实际托住运动部分的绳段计。',
    [range('n', '承重绳段数', '段', 1, 4, 1, 2), height()],
    ({n, h}) => result([['拉力', 120 / n, 'N'], ['绳端移动', n * h, 'm'], ['拉力做功', 120 * h, 'J']],
      bars('移动距离 / m', 20, [['物体', h], ['绳端', n * h]]),
        n === 1 ? '单段承重时，拉力等于物体重力，绳端和物体移动的距离相等。'
          : `每段绳分担重力的 1/${n}，绳端移动距离为物体上升高度的 ${n} 倍。省力的同时要多拉绳，理想机械不省功。`,
      n === 3 && h === 2, '想把拉力降到重力的三分之一，需要多少段绳一起承担重力？')),

  52: lab('让提升装置更高效', '把物体提升 2 m，保持 2 段承重绳，让机械效率达到 80%。',
    '物体匀速上升，绳段竖直且不可伸长，动滑轮总重 20 N，另有摩擦耗功，每上升 1 m 消耗 10 J。忽略绳重，设这两项额外功不随绳段数变化。',
    [range('weight', '物体重力', 'N', 30, 210, 10, 60), height(),
      range('n', '承重绳段数', '段', 2, 4, 1, 2)],
    ({weight, h, n}) => {
      const useful = weight * h;
      const total = useful + 30 * h;
      return result([['绳端拉力', total / (n * h), 'N'], ['绳端移动', n * h, 'm'], ['机械效率', 100 * useful / total, '%']],
        bars('做功 / J', 1200, [['有用功', useful], ['额外功', total - useful], ['总功', total]]),
        `η = 有用功 ÷ 总功 = ${useful} ÷ ${total} ≈ ${fmt(100 * useful / total)}%。这个模型里，增加承重绳段数能省力，却不会自动提高效率。`,
        n === 2 && h === 2 && near(useful / total, 0.8), '效率为 80% 时，有用功是额外功的 4 倍。保持装置条件，改变物体重力。');
    }),
});

/** 离线测试和网页复用同一个模型。拒绝量程外输入，避免把错误读数修剪成正确答案。 */
export function mechanicsExperiment(id, changes = {}) {
  const spec = experiments[id];
  if (!Number.isInteger(id) || !spec) throw new RangeError('物理实验编号应为 29–52');
  const settings = {};
  for (const control of spec.controls) {
    const {key, min, max, step, initial} = control;
    const v = Object.hasOwn(changes, key) ? changes[key] : initial;
    const ticks = (v - min) / step;
    if (!Number.isFinite(v) || v < min || v > max || !near(ticks, Math.round(ticks))) {
      throw new RangeError(`${control.label} 超出量程或不在刻度上`);
    }
    settings[key] = v;
  }
  return {...spec, settings, ...spec.measure(settings)};
}
// SVG 绘制有量纲的坐标、刻度和力矢量。随容器宽度重算坐标，文字保持原字号。
const teal = '#006e6a';
const ink = '#172e43';
const orange = '#c55326';
const hairline = '#bcd2d2';
const line = (x1, y1, x2, y2, stroke = hairline, weight = 1, dash = '') =>
  `<line x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}" stroke="${stroke}" stroke-width="${weight}" stroke-dasharray="${dash || 'none'}"/>`;
const label = (x, y, value, align = 'start', color = ink) =>
  `<text x="${x}" y="${y}" text-anchor="${align}" fill="${color}">${value}</text>`;
const dot = (x, y, color = orange) =>
  `<circle cx="${x}" cy="${y}" r="4.5" fill="${color}" stroke="#fff" stroke-width="1.5"/>`;

function drawCurve(p, w) {
  const x = v => 43 + (w - 61) * v / p.maxX;
  const y = v => 147 - 116 * v / p.maxY;
  let chart = label(10, 18, p.yLabel) + label(w - 12, 185, p.xLabel, 'end');
  for (let i = 0; i <= 4; i++) {
    const xx = i * p.maxX / 4, yy = i * p.maxY / 4;
    chart += line(x(0), y(yy), x(p.maxX), y(yy), i ? hairline : ink)
      + line(x(xx), y(0), x(xx), y(p.maxY), i ? hairline : ink)
      + label(x(0) - 7, y(yy) + 4, fmt(yy), 'end')
      + label(x(xx), 164, fmt(xx), 'middle');
  }
  // 120 个区间使阻力模型的全部停车时刻恰好落在采样点。
  const points = Array.from({length: 121}, (_, i) => {
    const xx = p.maxX * i / 120;
    return `${x(xx).toFixed(2)},${y(p.fn(xx)).toFixed(2)}`;
  }).join(' ');
  const xc = x(p.x), yc = y(p.fn(p.x));
  chart += `<polyline points="${points}" fill="none" stroke="${teal}" stroke-width="3" stroke-linejoin="round"/>`
    + line(xc, yc, xc, y(0), orange, 1.3, '4 3')
    + line(xc, yc, x(0), yc, orange, 1.3, '4 3') + dot(xc, yc);
  return [194, `${p.xLabel} 为 ${fmt(p.x)} 时，${p.yLabel} 为 ${fmt(p.fn(p.x), p.precision)}`, chart];
}

function drawBars(p, w) {
  let chart = label(10, 20, p.label);
  p.rows.forEach(([name, value], i) => {
    const y = 39 + i * 35;
    const barWidth = (w - 137) * value / p.max;
    chart += label(10, y + 12, name)
      + `<rect x="78" y="${y}" width="${w - 137}" height="14" rx="3" fill="#deeceb"/>`
      + `<rect x="78" y="${y}" width="${barWidth}" height="14" rx="${Math.min(3, barWidth / 2)}" fill="${[teal, orange, ink][i]}"/>`
      + label(w - 8, y + 12, fmt(value, 3), 'end');
  });
  return [39 + p.rows.length * 35, `${p.label}，${p.rows.map(([name, value]) => name + ' ' + fmt(value, 3)).join('，')}`, chart];
}

// 两个向下力的作用点随力臂移动，支点固定。杆上横向距离与力臂等比例。
function drawLever(p, w) {
  const pxPerCm = (w - 52) / 40;
  const pivot = 26 + 30 * pxPerCm;
  function downward(x, force, arm, color) {
    const tip = 36 + 6 * force;
    return line(x, 36, x, tip - 4, color, 2.5)
      + `<path d="M${x} ${tip}l-4 -5h8Z" fill="${color}"/>`
      + label(x, 103, arm + ' cm', 'middle', color);
  }
  const [h, description, comparison] = drawBars(p, w);
  const chart = label(10, 18, '左 ' + p.f + ' N', 'start', teal)
    + label(w - 10, 18, '右 6 N', 'end', orange)
    + line(22, 36, w - 22, 36, ink, 2)
    + label(pivot, 18, '支点', 'middle') + dot(pivot, 36, ink)
    + downward(pivot - p.arm * pxPerCm, p.f, p.arm, teal)
    + downward(pivot + 10 * pxPerCm, 6, 10, orange)
    + `<g transform="translate(0 112)">${comparison}</g>`;
  return [h + 112, `左力 ${p.f} N，左力臂 ${p.arm} cm。右力 6 N，右力臂 10 cm。${description}`, chart];
}

function drawScale(p, w) {
  const x = v => 20 + (w - 40) * v / p.max;
  const pointer = x(p.value);
  let chart = label(12, 22, p.label) + line(x(0), 78, x(p.max), 78, ink, 1.5);
  for (let i = 0; i <= p.divisions; i++) {
    const xx = x(i * p.max / p.divisions);
    chart += line(xx, 78, xx, i % 5 ? 68 : 56, ink, i % 5 ? 1 : 1.5);
    if (i % 5 === 0) chart += label(xx, 99, i / 5, 'middle');
  }
  chart += line(pointer, 34, pointer, 50, orange, 3)
    + `<path d="M${pointer - 5} 46h10l-5 10Z" fill="${orange}"/>`;
  return [114, `${p.label}。指针在零刻线右侧第 ${Math.round(p.value / p.max * p.divisions)} 格`, chart];
}

function drawArrows(p, w) {
  function vector(center, y, value, color) {
    if (!value) return dot(center, y, color);
    const dx = value * (w - 40) / 18;
    const head = Math.min(7, Math.abs(dx) * 0.55) * Math.sign(dx);
    const to = center + dx / 2;
    return line(center - dx / 2, y, to - head * 0.8, y, color, 3)
      + `<path d="M${to} ${y}l${-head} -5v10Z" fill="${color}"/>`;
  }
  const forceText = v => v === 0 ? '0 N' : `${direction(v)} ${Math.abs(v)} N`;
  const y1 = 48, y2 = p.offset ? 90 : y1;
  let chart = line(12, y1, w - 12, y1, hairline, 1.5, '4 3')
    + (p.offset ? line(12, y2, w - 12, y2, hairline, 1.5, '4 3') : '')
    + label(w / 4, 24, `F₁ ${forceText(p.first)}`, 'middle')
    + vector(w / 4, y1, p.first, teal)
    + label(w * 3 / 4, y2 - 24, `F₂ ${forceText(p.second)}`, 'middle')
    + vector(w * 3 / 4, y2, p.second, orange);
  if (p.showSum) {
    chart += label(w / 2, 88, `等效合力　${forceText(p.first + p.second)}`, 'middle')
      + line(12, 111, w - 12, 111, hairline, 1.5, '4 3')
      + vector(w / 2, 111, p.first + p.second, ink);
  } else {
    chart += label(w / 2, y2 + 32, p.offset ? '作用线平行且错开' : '两力作用线重合', 'middle');
  }
  return [p.showSum ? 135 : y2 + 50,
    `${p.offset ? '平行错开' : '同线'}，力一${forceText(p.first)}，力二${forceText(p.second)}`, chart];
}

function drawHydrometer(p, w) {
  const y = h => 181 - (h - 8) * 18;
  const left = w / 2 - 37, right = w / 2 + 37;
  let chart = label(10, 18, '距底端 / cm') + label(w - 10, 18, '密度 / (kg/m³)', 'end')
    + line(left, y(8), left, y(16), ink)
    + line(right, y(8), right, y(16), ink);
  for (let h = 8; h <= 16; h++) {
    chart += line(left - 7, y(h), left, y(h), ink) + label(left - 12, y(h) + 4, h, 'end');
  }
  for (let rho = 800; rho <= 1400; rho += 50) {
    const yy = y(12000 / rho);
    chart += line(right, yy, right + (rho % 200 === 0 ? 12 : 6), yy, ink);
    if (rho % 200 === 0) chart += label(right + 17, yy + 4, rho);
  }
  chart += line(left, y(p.depth), right, y(p.depth), teal, 3)
    + dot(right, y(12000 / p.mark))
    + label(w / 2 - 10, 207, '横线为液面', 'end', teal)
    + label(w / 2 + 10, 207, '圆点为标记', 'start', '#a33e16');
  return [221, `距底端 8 至 16 厘米的刻度，液面高度 ${fmt(p.depth)} 厘米，密度标记 ${p.mark}`, chart];
}

const diagrams = {lever: drawLever, curve: drawCurve, bars: drawBars, scale: drawScale, arrows: drawArrows, hydrometer: drawHydrometer};
export function mechanicsPlot(plot, available) {
  const width = Math.max(230, Math.min(Math.floor(available || 320), 620));
  const [height, description, elements] = diagrams[plot.type](plot, width);
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${description}" xmlns="http://www.w3.org/2000/svg">${elements}</svg>`;
}
function readout([name, value, unit, precision]) {
  return `<div><dt>${name}</dt><dd>${fmt(value, precision)}${unit ? ` <small>${unit}</small>` : ''}</dd></div>`;
}
function makeControl({key, label, min, max, step, options}) {
  if (options) {
    return `<label class="mech-select">${label}
      <select data-key="${key}">${options.map((text, i) => `<option value="${i}">${text}</option>`).join('')}</select>
    </label>`;
  }
  const nudge = (dir, glyph, action) =>
    `<button type="button" data-nudge="${dir}" data-target="${key}" aria-label="${action}${label}">${glyph}</button>`;
  return `<div class="mech-row">
    <div>${label} <strong data-value="${key}"></strong></div>
    ${nudge(-1, '−', '减小')}
    <input type="range" data-key="${key}" aria-label="${label}" min="${min}" max="${max}" step="${step}">
    ${nudge(1, '+', '增大')}
  </div>`;
}
const settingText = (c, value) => c.options ? c.options[value] : `${fmt(value)} ${c.unit}`;
const summary = ({settings, controls, values}) => {
  const setup = controls.map(c => `${c.label} ${settingText(c, settings[c.key])}`).join('，');
  const result = values.map(([key, value, unit = '', precision]) => `${key} ${fmt(value, precision)} ${unit}`.trim()).join('，');
  return `<span>${setup}</span><strong>${result}</strong>`;
};

/** 挂载一个八下力学实验。所有读数仅保留在本实验实例内。 */
export function mountMechanics(host, id) {
  let current = mechanicsExperiment(id);
  const root = host.ownerDocument.createElement('div');
  root.className = 'mech';
  root.innerHTML = `
    <h3>${current.title}</h3>
    <p class="mech-goal">${current.goal}</p>
    <div class="mech-stage">
      <div class="mech-plot"></div>
      <dl class="mech-readings"></dl>
    </div>
    <p class="mech-conditions"><b>模拟条件</b>　${current.conditions}</p>
    <div class="mech-controls">${current.controls.map(makeControl).join('')}</div>
    <div class="mech-actions">
      <button type="button" data-action="check">检验结果</button>
      <button type="button" data-action="save">记录读数</button>
      <button type="button" data-action="reset">重置</button>
    </div>
    <div class="mech-status" role="status" aria-live="polite" aria-atomic="true"></div>
    <p class="mech-explanation"></p>
    <div class="mech-history" hidden>
      <b>最近四组读数</b>
      <ol></ol>
      <button type="button" data-action="clear">清空记录</button>
    </div>`;
  host.replaceChildren(root);
  const get = selector => root.querySelector(selector);
  const plot = get('.mech-plot');
  const status = get('.mech-status');
  const history = get('.mech-history');
  const records = [];
  const redraw = () => { plot.innerHTML = mechanicsPlot(current.plot, plot.clientWidth); };

  function showResults() {
    for (const c of current.controls) {
      const input = get(`[data-key="${c.key}"]`);
      const value = current.settings[c.key];
      input.value = String(value);
      if (!c.options) {
        const text = settingText(c, value);
        get(`[data-value="${c.key}"]`).textContent = text;
        input.setAttribute('aria-valuetext', text);
        get(`[data-target="${c.key}"][data-nudge="-1"]`).disabled = near(value, c.min);
        get(`[data-target="${c.key}"][data-nudge="1"]`).disabled = near(value, c.max);
      }
    }
    status.textContent = '';
    get('.mech-explanation').textContent = current.explanation;
    get('.mech-readings').innerHTML = current.values.map(readout).join('');
    redraw();
  }

  function change(input) {
    const key = input.dataset.key;
    if (!key || Number(input.value) === current.settings[key]) return;
    current = mechanicsExperiment(id, {...current.settings, [key]: Number(input.value)});
    showResults();
  }
  const onInput = event => change(event.target);
  function onClick(event) {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.dataset.nudge) {
      const input = get(`[data-key="${button.dataset.target}"]`);
      if (button.dataset.nudge === '1') input.stepUp();
      else input.stepDown();
      change(input);
      return;
    }
    switch (button.dataset.action) {
      case 'check':
        status.dataset.success = String(current.solved);
        status.textContent = current.solved ? '挑战通过。只改变一个条件，看看结论是否仍成立。'
          : `再试一次。${current.hint}`;
        break;
      case 'reset':
        current = mechanicsExperiment(id);
        showResults();
        status.dataset.success = 'true';
        status.textContent = '已恢复初始条件，保留对比读数。';
        break;
      case 'save': {
        const record = summary(current);
        const duplicate = record === records.at(-1);
        if (!duplicate) {
          records.push(record);
          if (records.length > 4) records.shift();
          get('.mech-history ol').innerHTML = records.map(item => `<li>${item}</li>`).join('');
          history.hidden = false;
        }
        status.dataset.success = 'true';
        status.textContent = duplicate ? '和上一组相同。改变一个条件再记录。' : '已记录。可以继续调整条件作比较。';
        break;
      }
      case 'clear':
        records.length = 0;
        get('.mech-history ol').replaceChildren();
        history.hidden = true;
        status.dataset.success = 'true';
        status.textContent = '已清空对比读数。';
        get('[data-action="save"]').focus();
        break;
    }
  }
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  showResults();
  let observer;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(redraw);
    observer.observe(plot);
  }
  return () => {
    observer?.disconnect();
    root.removeEventListener('click', onClick);
    root.removeEventListener('input', onInput);
    root.removeEventListener('change', onInput);
    root.remove();
  };
}
