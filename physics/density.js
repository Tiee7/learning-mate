// 初中物理 · 质量与密度工作台。测量阶段均为纯函数，只有挂载函数与 DOM 交互。
// 小数刻度按档位计数，物理量分别采用 g、cm³、mL，输入答案另行标注单位。
const equal = (a, b) => Number.isFinite(a) && Math.abs(a - b) < 1e-8;
const number = (v, digits = 3) => Number(v.toFixed(digits));
const control = (key, title, unit, min, max, step, initial) =>
  ({key, title, unit, min, max, step, initial});
const choose = (key, title, options, initial = 0) =>
  ({...control(key, title, '', 0, options.length - 1, 1, initial), options});
const answer = (title, unit) => ({key: 'answer', title, unit, initial: ''});
const parse = text => {
  const s = text.trim().replace(/[０-９]/g, ch => String(ch.charCodeAt(0) - 65296)).replace('．', '.');
  return /^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/.test(s) ? Number(s) : NaN;
};
function check(value, target, hint) {
  if (!Number.isFinite(value)) return '请在答题框填写数字，单位已经标好。';
  return equal(value, target) ? '' : hint;
}

// 需要两枚 20 g 砝码，才能配出 40 g 和 45 g 两个档位。
const weightSet = [50, 20, 20, 10, 5];
const weightLimit = weightSet.reduce((sum, weight) => sum + weight, 0);
function weighing(load, title) {
  return {
    title, goal: '保持调零结果。先选择右盘砝码，再移动游码，平衡后记下质量。',
    controls: [control('weights', '右盘砝码总质量', 'g', 0, weightLimit, 5, 0),
      control('rider', '游码示值', 'g', 0, 5, 0.2, 0)],
    measure({weights, rider}) {
      const sum = number(weights + rider, 1);
      const imbalance = number(load - sum, 1);
      const side = imbalance > 0 ? '左端下沉' : imbalance < 0 ? '右端下沉' : '平衡';
      let rest = weights;
      const parts = weightSet.filter(g => {
        if (rest < g) return false;
        rest -= g;
        return true;
      });
      return {
        chart: {type: 'balance', imbalance, rider},
        rows: [['砝码组合', parts.length ? `${parts.join(' + ')} g` : '未放砝码'],
          ['横梁', side], ['右盘与游码', `${sum.toFixed(1)} g`]],
        note: (imbalance > 0 ? '左端下沉，需增加右侧配重。' : imbalance < 0 ? '右端下沉，需减少右侧配重。' : '横梁已平衡，可记录质量。') +
          '游码每小格为 0.2 g，读数与右盘砝码质量相加。',
        error: imbalance > 0 ? '左端较重。增大砝码质量，接近平衡后用游码微调。'
          : imbalance < 0 ? '右端较重。先让游码回零，必要时减少砝码。' : '',
        record: `${title}　${weights} g + ${rider.toFixed(1)} g = ${sum.toFixed(1)} g`,
        data: sum
      };
    }
  };
}

const materials = [
  {rho: 7.5, cost: 1}, {rho: 2.5, cost: 2}, {rho: 1.5, cost: 4}
];

const tasks = {
  25: {
    name: '天平上的两次称量',
    limits: '水平放置的已解锁天平，左物右码。指针只显示偏转方向，偏转达到边缘时不再继续移动。砝码组包含 50 g、10 g、5 g 各一枚和 20 g 两枚。',
    stages: [{
      title: '空载校零',
      goal: '左右盘均空。先让游码回到零刻线，再调节平衡螺母，使指针居中。',
      controls: [control('rider', '游码示值', 'g', 0, 5, 0.2, 1),
        control('trim', '螺母调节档位', '格', -5, 5, 1, 0)],
      measure({trim, rider}) {
        // 正值代表左盘偏重。每往右一格相当于右盘增加 0.2 g。
        const imbalance = number(0.4 - trim * 0.2 - rider, 1);
        return {
          chart: {type: 'balance', imbalance, rider},
          rows: [['托盘', '空载'], ['横梁', imbalance > 0 ? '左端下沉' : imbalance < 0 ? '右端下沉' : '平衡']],
          note: '本模型正档表示螺母向右移。左端下沉时向右调，右端下沉时向左调。装上物体后不可再调螺母。',
          error: rider !== 0 ? '即使指针居中，游码没归零也不能完成校零。'
            : imbalance > 0 ? '左端下沉，把螺母往右调。' : imbalance < 0 ? '右端下沉，把螺母往左调。' : '',
          record: '空载、游码归零、横梁平衡，锁定螺母。'
        };
      }
    }, weighing(27.4, '称空杯'), weighing(68.6, '称杯与液体'), {
      title: '扣除空杯',
      goal: '查看已保存的两次平衡读数，填出杯内液体的质量。',
      controls: [answer('液体质量', 'g')],
      measure({answer}, history) {
        const empty = history[1].data;
        const loaded = history[2].data;
        const net = number(loaded - empty, 1);
        return {
          chart: {type: 'bars', title: '两次平衡读数 / g', max: 80, bars: [['空杯', empty], ['杯与液体', loaded]]},
          rows: [['空杯', `${empty.toFixed(1)} g`], ['杯与液体', `${loaded.toFixed(1)} g`]],
          note: '两次使用同一只杯子，杯外壁保持干燥。第二次增加的质量就是所加入液体的质量。',
          error: check(answer, net, equal(answer, loaded) ? '还要扣除容器质量。' : '用装液后的质量减去空杯质量，两次读数都要包含游码。'),
          record: `液体净质量为 ${loaded} − ${empty} = ${net} g。`
        };
      }
    }]
  },

  26: {
    name: '在质量与体积图上找规律',
    limits: '两块样品取自同一均匀实心材料，温度和状态相同。图中的每个点代表一组质量与体积记录。',
    stages: [{
      title: '双样本复核',
      goal: '选择两种不同体积的样品，分别计算质量与体积之比，再用国际单位制报告密度。',
      controls: [control('a', '甲体积', 'cm³', 5, 60, 5, 20),
        control('b', '乙体积', 'cm³', 5, 60, 5, 20), answer('材料密度', 'kg/m³')],
      measure({a, b, answer}) {
        const ma = 2.4 * a, mb = 2.4 * b;
        return {
          chart: {type: 'massVolume', a, b, ma, mb},
          rows: [['甲质量', `${ma.toFixed(1)} g`], ['乙质量', `${mb.toFixed(1)} g`]],
          note: a === b ? '两点现在重合。需要改变其中一块的体积，才能比较不同用量下的比值。'
            : '每个点的纵坐标除以横坐标得到密度。改变取样量时，先观察两点是否仍与原点共线。',
          error: a === b ? '取样体积要不同，否则只是重复同一组数据。'
            : check(answer, 2400, equal(answer, 2.4) ? '算得的单位是 g/cm³。换算为 kg/m³ 时数值要乘 1000。'
              : '密度用质量除以体积，取一组对应的读数计算，再用另一组核对。'),
          record: `${number(ma)} ÷ ${a} = ${number(mb)} ÷ ${b} = 2.4，密度为 2.4 g/cm³，即 2400 kg/m³。`
        };
      }
    }]
  },

  27: {
    name: '量筒读数与差量法',
    limits: '量筒量程 100 mL，分度值 2 mL。本实验的两种液体均形成凹液面。量筒竖直放置，视线与凹液面最低处齐平。横线取最低处。1 mL = 1 cm³。',
    stages: [{
      title: '排水测固体',
      goal: '一块不吸水、不溶解的固体干燥质量为 66.0 g。排除测量干扰，再根据两次读数报告密度。',
      controls: [control('start', '初始水量', 'mL', 20, 80, 10, 40),
        choose('bubble', '固体表面', ['附着气泡', '气泡已排除']), answer('固体密度', 'g/cm³')],
      measure({start, bubble, answer}) {
        const end = start + 22 + (bubble ? 0 : 2);
        const overflow = end > 100;
        return {
          chart: {type: 'levels', levels: [start, end], names: ['浸入前', '浸没后']},
          rows: [['干燥质量', '66.0 g'], ['初读数', `${start} mL`], ['末读数', overflow ? '超量程' : `${end} mL`]],
          note: overflow ? '水面超出最大刻度，本次读数无效。减少初始水量后，系统将重新模拟一次测量。'
            : '固体已完全浸没。体积看水面上升量。气泡会额外排开水，让测出的密度偏小。',
          error: overflow ? '量筒最多可读 100 mL。请减小初始水量再测。'
            : !bubble ? '气泡也排开了水。排除气泡，重测末读数。'
              : check(answer, 3, '先用末读数减去初读数，再用干燥质量除以这个体积。'),
          record: `体积 ${end} − ${start} = 22 cm³。干燥质量 66.0 g，密度 3.0 g/cm³。`
        };
      }
    }, {
      title: '倒液测密度',
      goal: '另取干燥的空量筒接液，先后称量源杯。根据实际倒入量筒的液体质量和体积计算密度。',
      controls: [control('pour', '倒入量筒的体积', 'mL', 20, 50, 2, 30),
        choose('method', '与量筒体积对应的质量', ['倒前总质量减空杯质量', '倒前总质量减倒后总质量']),
        answer('液体密度', 'g/cm³')],
      measure({pour, method, answer}) {
        const after = number(99 - 1.2 * pour, 1);
        return {
          chart: {type: 'levels', levels: [0, pour], names: ['量筒开始', '量筒接液后']},
          rows: [['空杯', '27.0 g'], ['杯与原液', '99.0 g'], ['杯与余液', `${after.toFixed(1)} g`]],
          note: '杯内仍有余液。设没有洒出或蒸发，源杯减少的质量等于量筒实际收到的质量。',
          error: !method ? '倒前总质量减空杯质量，包含了没倒出来的液体。'
            : check(answer, 1.2, '把杯与原液的质量减去杯与余液的质量，结果除以量筒里液体的体积。'),
          record: `液体质量 ${number(99 - after)} g，体积 ${pour} cm³，密度 1.2 g/cm³。`
        };
      }
    }]
  },
};
Object.assign(tasks, {
  28: {
    name: '给模型支架减重',
    limits: '外轮廓体积 120 cm³，空腔封闭，忽略内部空气质量。以下均为虚拟设计参数。真实支架还需要强度和耐久性验证。',
    stages: [{
      title: '质量与成本同时达标',
      goal: '空腔不得超过 30 cm³，总质量不超过 235 g，成本不超过 190 点。调整方案后，按外轮廓体积计算平均密度，保留三位小数。',
      controls: [choose('material', '材料密度与每立方厘米成本',
        ['甲 · 7.5 g/cm³ · 1 点', '乙 · 2.5 g/cm³ · 2 点', '丙 · 1.5 g/cm³ · 4 点']),
      control('cavity', '空腔体积', 'cm³', 0, 60, 5, 10), answer('支架平均密度', 'g/cm³')],
      measure({material, cavity, answer}) {
        const {rho, cost} = materials[material];
        const volume = 120 - cavity;
        const mass = rho * volume, points = cost * volume;
        return {
          chart: {type: 'budget', ratios: [['空腔', cavity / 30], ['质量', mass / 235], ['成本', points / 190]]},
          rows: [['实际用料', `${volume} cm³`], ['总质量', `${mass} g`], ['总成本', `${points} 点`]],
          note: `三条线都以各自的限值为 100%。用料体积为 ${volume} cm³，计算材料质量用这个体积。求整个支架的平均密度要用外轮廓体积。`,
          error: cavity > 30 ? '空腔超过了题设上限。先保留足够的材料体积。'
            : mass > 235 ? '质量超标。换较低密度材料，或在允许范围内增加空腔。'
              : points > 190 ? '成本超标。较轻的材料也可能更贵。'
                : check(answer, mass / 120, equal(answer, rho) ? '填的是材料密度。还有空腔时，支架平均密度小于这种材料的密度。'
                  : '质量和成本已达标。总质量除以 120 cm³，保留三位小数。'),
          record: `乙材料用料 ${volume} cm³，质量 ${mass} g，成本 ${points} 点。平均密度 ${mass} ÷ 120 = ${number(mass / 120)} g/cm³。`
        };
      }
    }]
  },

  94: {
    name: '两种测法都对吗',
    limits: '同种均匀液体，温度不变。用同一量筒分别量取样液、测浮子排液体积。称量用的天平已校准，忽略空气浮力、表面张力和液体损耗。',
    stages: [{
      title: '排除两项操作干扰',
      goal: '先查容器质量和漂浮条件，调到两种方法结果一致。记录后还要独立复核量筒。',
      controls: [choose('tare', '称量法取值', ['杯与液体总质量', '扣除空杯质量']),
        choose('float', '排液实验', ['托架仍向上支撑', '脱离托架，自由漂浮'])],
      measure({tare, float}) {
        const mass = tare ? 55 : 73;
        const volume = float ? 22 : 17.6;
        const first = mass / 55, second = 22 / volume;
        return {
          chart: {type: 'bars', title: '两种方法算出的密度 / (g/cm³)', max: 1.5,
            bars: [['称量法', first], ['排液法', second]]},
          rows: [['空杯与装液后', '18.0 → 73.0 g'], ['样液读数', '55.0 mL'],
            ['漂浮体质量', '22.0 g'], ['排液读数', `${volume.toFixed(1)} mL`]],
          note: '称量法用样液净质量除以所测体积。自由漂浮且不接触容器时，排开液体的质量才等于漂浮体质量。',
          error: !tare ? '称量法把杯子也算进去了。' : !float ? '托架分担重力，排液体积变小，用浮子质量除以这个偏小的体积会高估密度。' : '',
          record: '称量法 55.0 ÷ 55.0，漂浮法 22.0 ÷ 22.0。两者均为 1.0 g/cm³，尚未校准量筒。'
        };
      }
    }, {
      title: '用独立标准查共用偏差',
      goal: '标准量器给出 20.0 mL，量筒却显示 22.0 mL。已知零点正确、各读数按同一比例偏差。选出修正方法并报告校正后的密度。',
      controls: [choose('adjust', '每个体积读数应当', ['直接使用', '乘以 22/20', '乘以 20/22']),
        answer('校正后的液体密度', 'g/cm³')],
      measure({adjust, answer}) {
        const factor = [1, 22 / 20, 20 / 22][adjust];
        const volume = 55 * factor, displaced = 22 * factor;
        return {
          chart: {type: 'bars', title: '独立校准对照 / mL', max: 25, bars: [['标准值', 20], ['修正读数', 22 * factor]]},
          rows: [['修正样液体积', `${volume.toFixed(1)} mL`], ['修正排液体积', `${displaced.toFixed(1)} mL`]],
          note: '同一量筒的刻度偏差会影响两种方法。用独立标准修正两组体积后，样液净质量仍为 55.0 g，漂浮体质量仍为 22.0 g。',
          error: !adjust ? '两次结果一样也可能一起偏小。先让修正读数回到标准量。'
            : adjust === 1 ? '读数已经偏大，乘以大于 1 的系数会继续放大误差。'
              : check(answer, 1.1, '重新计算 55.0 g 除以修正后的样液体积，再用 22.0 g 除以修正后的排液体积核对。'),
          record: '修正系数 20/22。55.0 ÷ 50.0 与 22.0 ÷ 20.0 都等于 1.10，液体密度为 1.10 g/cm³。'
        };
      }
    }]
  }
});

function initStage(id, index, history) {
  const stage = tasks[id]?.stages[index];
  if (!Number.isInteger(id) || !stage) throw new RangeError('质量与密度实验编号应为 25–28 或 94');
  const values = Object.fromEntries(stage.controls.map(c => [c.key, c.initial]));
  return {id, index, values, history, done: false, feedback: ''};
}

export function startDensity(id) {
  return initStage(id, 0, []);
}

export function densityView(state) {
  const {name, limits, stages} = tasks[state.id];
  const stage = stages[state.index];
  const values = {...state.values};
  if (Object.hasOwn(values, 'answer')) values.answer = parse(values.answer);
  return {name, limits, total: stages.length, ...stage, ...stage.measure(values, state.history)};
}

/** 每次操作返回新状态。完成记录只在检验通过后追加。 */
export function densityStep(state, event) {
  if (event.type === 'reset') return startDensity(state.id);
  if (state.done) return state;
  if (event.type === 'set') {
    const {key, value} = event;
    const c = tasks[state.id].stages[state.index].controls.find(item => item.key === key);
    if (!c) throw new RangeError('当前步骤没有该控件');
    if (key !== 'answer') {
      const tick = (value - c.min) / c.step;
      if (!Number.isFinite(value) || value < c.min || value > c.max || !equal(tick, Math.round(tick))) {
        throw new RangeError('请在刻度范围内操作');
      }
    }
    return {...state, feedback: '', values: {...state.values, [key]: key === 'answer' ? String(value) : value}};
  }
  if (event.type !== 'check') throw new RangeError('未知的实验操作');
  const view = densityView(state);
  if (view.error) return {...state, feedback: view.error};
  const history = [...state.history, {record: view.record, data: view.data}];
  if (state.index + 1 === view.total) return {...state, history, done: true, feedback: ''};
  return initStage(state.id, state.index + 1, history);
}
// 图上只使用线性坐标、刻度和量测点，不以器材外观代替可读数值。
const ink = '#172e43', teal = '#006e6a', orange = '#b84b22', grid = '#bcd2d2';
const line = (x1, y1, x2, y2, color = ink, size = 1) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${size}"/>`;
const text = (x, y, label, anchor = 'start', color = ink) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}">${label}</text>`;
const point = (x, y, r, color) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="white" stroke-width="1"/>`;

function balance({imbalance, rider}, width) {
  const center = width / 2;
  const displacement = Math.max(-1, Math.min(1, -imbalance / 2));
  const needle = center + displacement * (center - 20);
  let svg = text(14, 20, '左重') + text(center, 20, '平衡', 'middle') + text(width - 14, 20, '右重', 'end');
  svg += line(20, 50, width - 20, 50, grid, 2);
  for (let i = -5; i <= 5; i++) {
    const x = center + i * (center - 20) / 5;
    svg += line(x, i ? 42 : 31, x, 57, i ? grid : teal, i ? 1 : 2);
  }
  svg += line(needle, 30, needle, 58, orange, 3) + point(needle, 50, 5, orange)
    + text(14, 87, '游码刻度 / g') + line(20, 125, width - 20, 125, ink);
  for (let i = 0; i <= 25; i++) {
    const x = 20 + i / 25 * (width - 40);
    svg += line(x, i % 5 ? 117 : 109, x, 125);
    if (i % 5 === 0) svg += text(x, 144, i / 5, 'middle');
  }
  const position = 20 + rider / 5 * (width - 40);
  svg += line(position, 99, position, 126, teal, 2.5) + point(position, 100, 4, teal);
  return [156, `天平${imbalance > 0 ? '左重' : imbalance < 0 ? '右重' : '平衡'}，游码 ${rider.toFixed(1)} g`, svg];
}

function massVolume({a, b, ma, mb}, width) {
  const x = v => 40 + v / 60 * (width - 60);
  const y = m => 170 - m / 150 * 126;
  let svg = text(10, 19, '质量 / g') + text(width - 12, 19, a === b ? '两点重合' : '甲 ●　乙 ◆', 'end')
    + text(width - 14, 211, '体积 / cm³', 'end');
  for (let v = 0; v <= 60; v += 15) {
    svg += line(x(v), y(0), x(v), y(150), v ? grid : ink)
      + text(x(v), 188, v, 'middle');
  }
  for (let m = 0; m <= 150; m += 30) {
    svg += line(x(0), y(m), x(60), y(m), m ? grid : ink)
      + text(x(0) - 6, y(m) + 4, m, 'end');
  }
  svg += line(x(0), y(0), x(60), y(60 * ma / a), teal, 2)
    + point(x(a), y(ma), a === b ? 10 : 6, teal)
    + `<path d="M${x(b)} ${y(mb) - 7}l7 7 -7 7 -7 -7Z" fill="${orange}" stroke="white"/>`;
  return [222, `质量与体积，甲 ${a} cm³、${ma.toFixed(1)} g，乙 ${b} cm³、${mb.toFixed(1)} g`, svg];
}

function levels({levels, names}, width) {
  const y = volume => 211 - 1.7 * volume;
  let svg = '';
  levels.forEach((v, i) => {
    const mid = (i + 0.5) * width / 2;
    const x = mid - 11;
    svg += text(mid, 20, names[i], 'middle') + line(x, y(0), x, y(100));
    for (let m = 0; m <= 100; m += 2) {
      svg += line(x, y(m), x + (m % 10 ? 6 : 13), y(m));
      if (m % 20 === 0) svg += text(x - 4, y(m) + 4, m, 'end');
    }
    // 超量程时不能把最高刻线当成真实液面。
    const top = y(v);
    svg += `<rect x="${x + 15}" y="${top}" width="24" height="${y(0) - top}" fill="#b5e5e2"/>`
      + line(x, top, x + 40, top, v > 100 ? orange : teal, 2.5)
      + text(mid, 235, v > 100 ? '超量程' : `${v} mL`, 'middle', v > 100 ? orange : teal);
  });
  return [246, names.map((name, i) => `${name} ${levels[i] > 100 ? '超量程' : levels[i] + ' mL'}`).join('，'), svg];
}

function budget({ratios}, width) {
  const max = Math.max(1.35, ...ratios.map(([, v]) => v));
  const x = v => 45 + (width - 107) * v / max;
  let svg = text(x(1), 20, '限值 100%', 'middle');
  ratios.forEach(([label, value], i) => {
    const y = 44 + i * 34;
    svg += text(10, y + 4, label) + line(x(0), y, x(max), y, '#dcebea', 13)
      + line(x(0), y, x(value), y, value > 1 ? orange : teal, 13)
      + text(width - 9, y + 4, `${number(value * 100, 1)}%`, 'end');
  });
  svg += line(x(1), 27, x(1), 128, ink, 1.5);
  return [140, ratios.map(([label, v]) => `${label}占限值的 ${number(100 * v, 1)}%`).join('，'), svg];
}

function bars({title, bars, max}, width) {
  let svg = text(10, 21, title);
  bars.forEach(([label, value], i) => {
    const y = 48 + 36 * i;
    svg += text(10, y + 4, label)
      + line(78, y, width - 53, y, '#dcebea', 13)
      + line(78, y, 78 + (width - 131) * value / max, y, i ? orange : teal, 13)
      + text(width - 10, y + 4, number(value), 'end');
  });
  return [110, `${title}，${bars.map(([label, v]) => label + number(v)).join('，')}`, svg];
}

const plots = {balance, massVolume, levels, bars, budget};
export function densityPlot(chart, available) {
  const width = Math.max(230, Math.min(Math.floor(available || 320), 580));
  const [height, description, svg] = plots[chart.type](chart, width);
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${description}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
}
function controlHtml({key, title, unit, min, max, step, options}) {
  if (key === 'answer') {
    return `<label class="dens-answer">${title}
      <span><input type="text" inputmode="decimal" maxlength="16" autocomplete="off" data-key="answer" placeholder="填写数值"> ${unit}</span>
    </label>`;
  }
  if (options) return `<label>${title}
    <select data-key="${key}">${options.map((s, i) => `<option value="${i}">${s}</option>`).join('')}</select>
  </label>`;
  const stepButton = (n, name, label) =>
    `<button type="button" data-control="${key}" data-step="${n}" aria-label="${name}${title}">${label}</button>`;
  return `<div class="dens-slider">
    <div>${title}<b data-reading="${key}"></b></div>
    ${stepButton(-1, '减小', '−')}
    <input type="range" min="${min}" max="${max}" step="${step}" aria-label="${title}" data-key="${key}">
    ${stepButton(1, '增大', '+')}
  </div>`;
}

export function mountDensity(host, id) {
  let state = startDensity(id);
  let view = densityView(state);
  const root = host.ownerDocument.createElement('div');
  root.className = 'dens';
  root.innerHTML = `<h3>${view.name}</h3>
    <p class="dens-goal"></p>
    <div class="dens-stage"><div class="dens-graph"></div><dl></dl></div>
    <p class="dens-limits"><b>模拟条件</b>　${view.limits}</p>
    <div class="dens-history" hidden><b>实验记录</b><ol></ol></div>
    <div class="dens-controls"></div>
    <div class="dens-actions">
      <button type="button" data-action="check">检验结果</button>
      <button type="button" data-action="reset">重新实验</button>
    </div>
    <div class="dens-status" aria-live="polite" role="status" aria-atomic="true"></div>
    <p class="dens-note"></p>`;
  host.replaceChildren(root);
  const get = selector => root.querySelector(selector);
  const graph = get('.dens-graph');
  const status = get('.dens-status');
  const check = get('[data-action="check"]');
  const controls = get('.dens-controls');
  const renderPlot = () => { graph.innerHTML = densityPlot(view.chart, graph.clientWidth); };
  function refresh() {
    for (const c of view.controls) {
      if (c.key === 'answer' || state.done) continue;
      const input = get(`[data-key="${c.key}"]`);
      const value = state.values[c.key];
      input.value = String(value);
      if (c.options) continue;
      const display = `${c.step < 1 ? value.toFixed(1) : value} ${c.unit}`;
      input.setAttribute('aria-valuetext', display);
      get(`[data-reading="${c.key}"]`).textContent = display;
      get(`[data-control="${c.key}"][data-step="-1"]`).disabled = equal(value, c.min);
      get(`[data-control="${c.key}"][data-step="1"]`).disabled = equal(value, c.max);
    }
    renderPlot();
    get('.dens-stage dl').innerHTML = view.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    get('.dens-note').textContent = view.note;
  }
  function showStage() {
    view = densityView(state);
    const phase = view.total > 1 ? `${state.index + 1} / ${view.total}　` : '';
    get('.dens-goal').innerHTML = `<b>${phase}${view.title}</b>　${view.goal}`;
    get('.dens-history').hidden = !state.history.length;
    get('.dens-history ol').innerHTML = state.history.map(item => `<li>${item.record}</li>`).join('');
    controls.innerHTML = state.done ? '' : view.controls.map(controlHtml).join('');
    check.hidden = state.done;
    check.textContent = state.index + 1 < view.total ? '确认并记录' : '检验结果';
    status.dataset.done = String(state.done);
    status.textContent = state.done ? '实验通过。上方记录可复核计算，离开实验后清除。' : '';
    refresh();
  }
  function onChange(event) {
    const input = event.target;
    const key = input.dataset.key;
    if (!key || state.done) return;
    const value = key === 'answer' ? input.value : Number(input.value);
    if (value === state.values[key]) return;
    state = densityStep(state, {type: 'set', key, value});
    view = densityView(state);
    status.textContent = '';
    if (key !== 'answer') refresh();
  }
  function submit() {
    const oldIndex = state.index;
    state = densityStep(state, {type: 'check'});
    if (state.feedback) {
      status.textContent = state.feedback;
      return;
    }
    showStage();
    if (state.done) get('[data-action="reset"]').focus();
    else if (oldIndex !== state.index) {
      status.textContent = `已记录。下一步，${view.title}。`;
      get('[data-key]').focus();
    }
  }
  function onClick(event) {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.dataset.control) {
      const input = get(`[data-key="${button.dataset.control}"]`);
      if (button.dataset.step === '1') input.stepUp();
      else input.stepDown();
      onChange({target: input});
    } else if (button.dataset.action === 'reset') {
      state = densityStep(state, {type: 'reset'});
      showStage();
      get('[data-key]').focus();
    } else if (button.dataset.action === 'check') submit();
  }
  function onKeydown(event) {
    if (event.key === 'Enter' && !event.isComposing && event.target.dataset.key === 'answer') {
      event.preventDefault();
      submit();
    }
  }
  showStage();
  const events = {input: onChange, change: onChange, click: onClick, keydown: onKeydown};
  for (const [name, fn] of Object.entries(events)) root.addEventListener(name, fn);
  let observer;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(renderPlot);
    observer.observe(graph);
  }
  return () => {
    observer?.disconnect();
    for (const [name, fn] of Object.entries(events)) root.removeEventListener(name, fn);
    root.remove();
  };
}
