// Elapsed times use SI units. Input sliders use integer ticks for the ruler
// (0.01 cm), clock (0.1 s), echo delay (0.01 s) and vibration (ms, relative amplitude).
export function measure({ start, width, before, after }) {
  return { left: start / 100, right: (start + width) / 100, length: width / 100, elapsed: (after - before) / 10 };
}

export function positions({ frame, direction, t }) {
  const dx = 0.5 * direction * t;
  return frame === 'ground' ? { sign: 0, tag: dx } : { sign: -dx, tag: 0 };
}

export function journey({ rest, t, unit }) {
  const total = 15 + rest;
  const distance = t < 10 ? 3 * t : 30 + 6 * Math.min(5, Math.max(0, t - 10 - rest));
  const factor = unit === 'km/h' ? 3.6 : 1;
  return { total, distance, speed: 60 / total * factor, factor };
}

// Position is measured along the track. The nose reaches A at clock time 1.20 s.
// The accelerated run has v(A) = 0.20 m/s and constant a = 0.20 m/s².
export function crossing({ track, stop, t }) {
  const accelerated = track === 'slope';
  const front = accelerated ? 0.2 * t + 0.1 * t ** 2 : 0.4 * t;
  const tailEvent = accelerated ? Math.sqrt(11) - 1 : 2.5;
  const event = stop === 'front' ? 2 : tailEvent;
  // Match the student's calculation to the precision of the digital clock.
  const duration = Number(event.toFixed(2));
  return { front, rear: front - 0.2, duration, tailEvent, speed: 0.8 / duration };
}

// A finite two-cycle burst. For a rigid reflector the reflected longitudinal
// displacement has the opposite sign. Display offsets are exaggerated.
export function burst(t) {
  if (t <= 0 || t >= 0.08) return 0;
  return Math.sin(50 * Math.PI * t) * Math.sin(Math.PI * t / 0.08) ** 2;
}
export function echo({ medium, delay, t }) {
  if (medium === 'vacuum') return { distance: null, leadingEdge: null, displacement: () => 0 };
  const duration = delay / 100;
  const distance = 340 * duration / 2;
  return {
    distance,
    leadingEdge: Math.max(0, 340 * Math.min(t, duration - t)),
    displacement(x) {
      return burst(t - x / 340) - burst(t - (2 * distance - x) / 340);
    },
  };
}

// Normalize sin(θ) + 0.30 sin(2θ) to the same peak as the sine trace.
// d/dθ = 0 when 1.2 cos²(θ) + cos(θ) − 0.6 = 0.
const peakAngle = Math.acos((Math.sqrt(3.88) - 1) / 2.4);
const blended = theta => Math.sin(theta) + 0.3 * Math.sin(2 * theta);
const blendPeak = blended(peakAngle);
export function vibration({ cycles, amplitude, shape }, ms) {
  const theta = 2 * Math.PI * cycles * ms / 10;
  return (shape === 'pure' ? Math.sin(theta) : blended(theta) / blendPeak) * amplitude / 10;
}

const ticks = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
const line = (x, y, x2, y2, cls = '') =>
  `<line class="${cls}" x1="${x}" y1="${y}" x2="${x2}" y2="${y2}"/>`;
const dot = (x, y, r = 4, cls = '') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
const label = (x, y, text, cls = '', anchor = 'middle') =>
  `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
const plot = (height, description, drawing) =>
  `<svg role="img" aria-label="${description}" viewBox="0 0 320 ${height}">${drawing}</svg>`;
const results = (...pairs) =>
  pairs.map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('');
const range = (name, title, min, max, step, value, display) =>
  `<label class="plab-slider"><span>${title}</span><strong>${display}</strong>
    <input type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}"
      aria-label="${title}" aria-valuetext="${display}"></label>`;
const select = (name, title, choices, value) =>
  `<label class="plab-select"><span>${title}</span><select name="${name}">
    ${choices.map(([key, text]) => `<option value="${key}" ${key === value ? 'selected' : ''}>${text}</option>`).join('')}
    </select></label>`;
const field = (title, unit) =>
  `<label class="plab-answer"><span>${title}</span>
    <input type="text" inputmode="decimal" maxlength="12" autocomplete="off" aria-label="${title}（${unit}）"><span>${unit}</span></label>`;
const choice = (key, text) => `<button type="button" data-check="${key}">${text}</button>`;
const hint = text => ({ ok: false, text });
const success = text => ({ ok: true, text });
const decimals = (str, n) => str.includes('.') && str.split('.')[1].length === n;
const oneDecimal = (str, target) => decimals(str, 1) && Number(str) === Number(target.toFixed(1));
const signed = n => Math.abs(n) < 0.05 ? '0.0' : n > 0 ? '+' + n.toFixed(1) : n.toFixed(1);

const ruler = {
  name: '换个起点量一量',
  tip: '尺的零刻线已磨损。平移卡片，看放大的两格，估读右端位置。宽度允许估读偏差 ±0.02 cm。再读数字表的起止时刻，算出用时。',
  initial: { start: 120, width: 563, before: 72, after: 97 },
  controls: s => [
    select('width', '测量对象', [[563, '卡片甲'], [346, '卡片乙'], [470, '卡片丙']], s.width),
    range('start', '左端读数', 50, 220, 10, s.start, (s.start / 100).toFixed(2) + ' cm'),
    range('before', '开始时刻', 0, 85, 1, s.before, (s.before / 10).toFixed(1) + ' s'),
    range('after', '结束时刻', 90, 159, 1, s.after, (s.after / 10).toFixed(1) + ' s')
  ],
  draw(s) {
    const { left, right } = measure(s);
    const a = 16 + left * 36, b = 16 + right * 36;
    const lower = Math.floor((s.start + s.width) / 10) / 10;
    const marker = 60 + 100 * ((s.start + s.width) % 10) / 10;
    return plot(176, `毫米刻度尺，左端 ${left.toFixed(2)} 厘米，右端约 ${right.toFixed(2)} 厘米`,
      label(16, 18, '分度值 1 mm', '', 'start') + label(304, 18, '单位 cm', '', 'end') +
      `<rect class="plab-area" x="${a}" y="30" width="${b - a}" height="22"/>` +
      label((a + b) / 2, 46, '卡片', 'plab-teal') +
      line(a, 29, a, 59, 'plab-teal') + line(b, 29, b, 59, 'plab-orange') +
      line(16, 58, 304, 58) + ticks(81, i => {
        if (i < 4) return '';
        const x = 16 + 3.6 * i;
        return line(x, 58, x, i % 10 === 0 ? 76 : i % 5 === 0 ? 70 : 65) +
          (i % 10 === 0 ? label(x, 91, i / 10) : '');
      }) + label(160, 116, '右端放大 · 每格 1 mm') +
      line(60, 136, 260, 136) + ticks(3, i =>
        line(60 + i * 100, 136, 60 + i * 100, 149) + label(60 + i * 100, 165, (lower + i / 10).toFixed(1))) +
      line(marker, 123, marker, 144, 'plab-orange') + dot(marker, 125, 3, 'plab-orange'));
  },
  ask: () => '卡片宽多少？两次读表相隔多久？分别保留两位和一位小数。',
  answerCount: 2,
  fields: () => field('宽度', 'cm') + field('用时', 's'),
  check(s, [length, time]) {
    const { left, right, elapsed } = measure(s);
    const error = Math.abs(Math.round(Number(length) * 100) - s.width);
    if (!decimals(length, 2)) return hint('本题用厘米记录，约定估读到百分位。末尾的 0 也要保留。');
    if (Math.abs(Number(length) - right) < 0.025) return hint('这是右端的位置。再减去左端的读数。');
    if (error > 2) return hint('看放大刻度，先估出右端读数，再减去左端读数。可在估读位相差 2 个单位以内。');
    if (!oneDecimal(time, elapsed)) return hint('宽度估读合理。结束时刻减开始时刻，数字表读到十分之一秒。');
    return success(`宽度参考值约 ${right.toFixed(2)} − ${left.toFixed(2)} = ${(s.width / 100).toFixed(2)} cm（本题估读允许 ±0.02 cm）。用时 ${elapsed.toFixed(1)} s。平移卡片不改变它的宽度。`);
  }
};

const reference = {
  name: '站在自动步道上看路标',
  tip: '步道带面以 0.5 m/s 匀速移动。起初带面上的贴纸与地面路标对齐，向东记为正。暂停换个参照物，比较同一时刻的位置。',
  initial: { frame: 'ground', direction: 1, t: 12 },
  controls: s => [
    select('frame', '参照物', [['ground', '路标'], ['belt', '带面上的贴纸']], s.frame),
    select('direction', '带面相对地面', [[1, '向东移动'], [-1, '向西移动']], s.direction)
  ],
  clock: () => ({ max: 30, step: 0.2 }),
  draw(s) {
    const { sign, tag } = positions(s);
    const lane = (title, y, pos, color) =>
      label(25, y - 15, title, color, 'start') + line(25, y, 295, y, 'plab-grid') +
      line(160, y, 160 + pos * 9, y, color) + dot(160 + pos * 9, y, 6, color);
    return plot(164, `贴纸坐标 ${tag.toFixed(1)} 米，路标坐标 ${sign.toFixed(1)} 米`,
      line(160, 14, 160, 121, 'plab-dash') +
      lane('贴纸', 42, tag, 'plab-teal') + lane('路标', 94, sign, 'plab-orange') +
      line(25, 116, 295, 116) + ticks(7, i => line(25 + i * 45, 116, 25 + i * 45, 121) +
        label(25 + i * 45, 136, (i - 3) * 5)) + label(160, 155, '西 ← 位置 / m → 东'));
  },
  read: s => {
    const { sign, tag } = positions(s);
    return results(['贴纸', signed(tag) + ' m'], ['路标', signed(sign) + ' m']);
  },
  ask: s => s.frame === 'ground' ? '在这 30 秒内，以路标为参照物，贴纸怎样运动？' : '在这 30 秒内，以贴纸为参照物，路标怎样运动？',
  choices: () => choice('west', '向西') + choice('still', '静止') + choice('east', '向东'),
  check(s, key) {
    const { sign, tag } = positions({ ...s, t: 30 });
    const value = s.frame === 'ground' ? tag : sign;
    if (key === 'still') return hint('比较 0 秒和 30 秒的坐标，位置不变才叫相对静止。');
    if ((value > 0 ? 'east' : 'west') !== key) return hint('先找始终位于零点的物体。目标坐标增大表示向东，减小表示向西。');
    return success(`目标从 0 m 移到 ${signed(value)} m。同一时刻切换参照物，两个物体之间的距离不变，观察到的相对运动方向相反。`);
  }
};

const travel = {
  name: '把停车时间放回路程图',
  tip: '前 30 m 用 10 s，后 30 m 用 5 s。中间可以停留。橙点每隔 5 s 标一次路程，水平段表示停车。',
  initial: { rest: 5, unit: 'm/s', t: 10 },
  controls: s => [
    range('rest', '停车时长', 0, 10, 1, s.rest, s.rest + ' s'),
    select('unit', '作答单位', [['m/s', '米每秒'], ['km/h', '千米每小时']], s.unit)
  ],
  clock: s => ({ max: journey(s).total, step: 0.1 }),
  draw(s) {
    const { total, distance } = journey(s);
    const x = t => 32 + t * 10.4, y = d => 151 - d * 2;
    const cursor = x(s.t);
    const restNote = s.rest ? `第 10 秒到第 ${10 + s.rest} 秒停留在 30 米处。` : '途中不停车。';
    return plot(196, `路程时间图，横轴为时间，纵轴为路程。${restNote}`,
      label(14, 18, '路程 / m', '', 'start') + label(294, 189, '时间 / s', '', 'end') +
      ticks(5, i => label(16, y(i * 15) + 4, i * 15) + line(32, y(i * 15), 292, y(i * 15), 'plab-grid')) +
      ticks(6, i => label(x(i * 5), 169, i * 5) + line(x(i * 5), 31, x(i * 5), 151, 'plab-grid')) +
      `<polyline class="plab-curve plab-teal" points="32,151 136,91 ${x(10 + s.rest)},91 ${x(total)},31"/>` +
      ticks(Math.floor(total / 5) + 1, i => dot(x(i * 5), y(journey({ ...s, t: i * 5 }).distance), 4, 'plab-orange')) +
      line(cursor, y(distance), cursor, 151, 'plab-dash') + dot(cursor, y(distance), 6, 'plab-cursor'));
  },
  read(s) {
    const { distance, total } = journey(s);
    return results(['已走路程', distance.toFixed(1) + ' m'], ['全程用时', total + ' s']);
  },
  ask: s => `全程平均速度是多少？保留一位小数${s.unit === 'km/h' ? '，注意换算单位' : ''}。`,
  fields: s => field('平均速度', s.unit),
  check(s, [value]) {
    const { speed, total, factor } = journey(s);
    if (oneDecimal(value, speed)) return success(`全程 60 m，总时间 10 + ${s.rest} + 5 = ${total} s。60 ÷ ${total}${factor === 1 ? '' : ' × 3.6'} ≈ ${speed.toFixed(1)} ${s.unit}。`);
    if (Number(value) === 4.5 * factor) return hint('直接平均 3 m/s 和 6 m/s 忽略了两段用时不同。用总路程除以总时间。');
    if (s.rest && Number(value) === 4 * factor) return hint('从出发到到达，停留也消耗时间。读出折线最右端的横坐标。');
    if (factor !== 1 && oneDecimal(value, 60 / total)) return hint('这是以米每秒为单位的结果。用未舍入的结果乘 3.6 后再保留一位小数。');
    return hint('先用 60 m 除以两段运动和停车的总时间。按所选单位保留一位小数。');
  }
};

const gates = {
  name: '哪一端触发了计时门',
  tip: '沿轨道展开位置轴。两线相距 80.0 cm，车长 20.0 cm。车头到 A 时读表 1.20 s。选择 B 处停表标记，再逐次查看过线时刻。',
  initial: { track: 'flat', stop: 'rear', t: 0 },
  controls: s => [
    select('track', '运动方式', [['flat', '匀速直线运动'], ['slope', '缓坡加速运动']], s.track),
    select('stop', 'B 处停表标记', [['front', '车头'], ['rear', '车尾']], s.stop)
  ],
  clock: s => ({ max: 2.6, step: 0.01, stops: [['车头到 A', 0], ['车头到 B', 2], ['车尾到 B', crossing(s).tailEvent]] }),
  draw(s) {
    const { front, rear } = crossing(s);
    const x = d => 62 + 196 * d;
    return plot(134, `车头距 A ${(front * 100).toFixed(1)} 厘米，车尾位置 ${(rear * 100).toFixed(1)} 厘米`,
      label(x(0), 22, 'A · 0 cm') + label(x(0.8), 22, 'B · 80 cm') +
      line(x(0), 32, x(0), 92, 'plab-dash') + line(x(0.8), 32, x(0.8), 92, 'plab-dash') +
      line(15, 62, 306, 62, 'plab-grid') +
      `<rect class="plab-area" x="${x(rear)}" y="50" width="39.2" height="24"/>` +
      dot(x(front), 62, 5, 'plab-teal') + dot(x(rear), 62, 5, 'plab-orange') +
      dot(67, 112, 4, 'plab-teal') + label(80, 117, '车头', '', 'start') +
      dot(177, 112, 4, 'plab-orange') + label(190, 117, '车尾', '', 'start'));
  },
  read(s) {
    const { duration, tailEvent } = crossing(s);
    const event = s.stop === 'front' ? 2 : tailEvent;
    const stopped = s.t >= event;
    return results(['启动读数', '1.20 s'], ['录像时刻', (1.2 + s.t).toFixed(2) + ' s'],
      ['停表标记', s.stop === 'front' ? '车头' : '车尾'], ['停表读数', stopped ? (1.2 + duration).toFixed(2) + ' s' : '未到 B']);
  },
  ask: () => '用两线间距和本次起止读数算得多少？保留三位小数。可点过线按钮查看时刻。',
  fields: () => field('测得值', 'm/s'),
  check(s, [value]) {
    const { speed, duration } = crossing(s);
    if (!decimals(value, 3) || Number(value) !== Number(speed.toFixed(3))) {
      if (s.stop === 'rear' && Number(value) === 0.4) return hint('这是正确测量的速度。当前却在车尾到 B 时才停表，要用这个较晚的时刻重算。');
      return hint('把 80.0 cm 化为 0.800 m。停表读数要先减 1.20 s，再做除法，保留三位小数。');
    }
    return success(`0.800 ÷ ${duration.toFixed(2)} ≈ ${speed.toFixed(3)} m/s。` +
      (s.stop === 'rear' ? '车头多走一个车长，计时偏长，算得值偏小。改选车头再测一次。' :
        '两次都看车头，测得这段的平均速度。加速时，它也不能代表每一瞬间。'));
  }
};

const propagation = {
  name: '沿着一次回声追踪声波',
  tip: '空气中声速取 340 m/s。声源只振动 0.08 s。沿传播方向观察空气质点，位移已放大。橙点标出波前，绿色小点代表质点。',
  initial: { medium: 'air', delay: 60, t: 0.12 },
  controls: s => [
    select('medium', '声源与墙之间', [['air', '空气'], ['vacuum', '真空，无其他传声路径']], s.medium),
    ...(s.medium === 'air' ? [range('delay', '回声往返时间', 40, 80, 5, s.delay, (s.delay / 100).toFixed(2) + ' s')] : [])
  ],
  clock: s => ({ max: s.medium === 'air' ? s.delay / 100 : 0.6, step: 0.001,
    stops: [['声源停止', 0.08], ...(s.medium === 'air' ? [['到达墙面', s.delay / 200], ['回到起点', s.delay / 100]] : [])] }),
  draw(s) {
    const { distance, displacement, leadingEdge } = echo(s);
    const x = d => 24 + 272 * d / distance;
    // Show the same exaggerated displacement in metres at every zoom. A fixed
    // pixel offset would make the dots cross the rigid wall on longer tracks.
    // Each pulse has |du/dt| ≤ 50π + π/0.08. Even during reflection this gives
    // |du/dx| ≤ 0.65 * 2 * (50π + π/0.08) / 340 < 1, preserving particle order.
    const displayAmplitude = distance ? 0.65 * 272 / distance : 3;
    const source = 24 + displayAmplitude * burst(s.t);
    const returning = s.t >= s.delay / 200;
    return plot(142, distance ? `波前${returning ? '返回' : '传向墙面'}，声源${s.t < 0.08 ? '振动' : '已停'}` : '真空中没有传声介质',
      label(12, 21, '声源与接收端', '', 'start') + label(306, 21, '墙', '', 'end') +
      line(source, 46, source, 97, 'plab-teal') + line(296, 46, 296, 97) +
      (distance ? ticks(95, i => {
        const at = (i + 1) / 96 * distance;
        const offset = displayAmplitude * displacement(at);
        return dot(x(at) + offset, 71, 1.15, 'plab-teal');
      }) + dot(x(leadingEdge), 42, 4, 'plab-orange') +
        label(160, 125, s.t >= s.delay / 100 ? '波前已返回' : returning ? '← 反射波向左传播' : '入射波向右传播 →')
      : label(160, 76, '真空 · 没有声波')) );
  },
  read(s) {
    const vacuum = s.medium === 'vacuum';
    return results(['声源', s.t < 0.08 ? '振动中' : '已停止'],
      ['接收端', vacuum ? '无回声' : s.t >= s.delay / 100 ? '波前到达' : '等待回声']);
  },
  ask: s => s.medium === 'vacuum' ? '没有空气，也没有固体或液体搭桥，还能用声波测距吗？' :
    '在声源处记录到第一道回声。墙距声源多远？若有小数请保留一位。',
  fields: s => s.medium === 'air' ? field('单程距离', 'm') : '',
  choices: s => s.medium === 'vacuum' ? choice('yes', '能') + choice('no', '不能') : '',
  check(s, answer) {
    if (s.medium === 'vacuum') return answer === 'no' ?
      success('声源可以振动，但真空不能传声。抽气实验还要排查底座等固体传声。') :
      hint('声音需要介质。声源在振动，真空中却没有相邻质点传递这种扰动。');
    const { distance } = echo(s);
    if (Math.abs(Number(answer[0]) - distance * 2) < 1e-8) return hint('这是声波往返的总路程。从墙到接收端还要走同样远。');
    if (Math.abs(Number(answer[0]) - distance) > 1e-8) return hint('声速乘往返时间，再除以 2。计时从波前出发开始，不能减去声源振动的时间。');
    return success(`340 × ${(s.delay / 100).toFixed(2)} ÷ 2 = ${Number(distance.toFixed(1))} m。质点在原位附近往复振动，传播出去的是扰动。`);
  }
};

const tone = {
  name: '分开观察音调、响度与音色',
  tip: '同一观察点的振动记录，横轴总长 10 ms。虚线是固定参照，实线由你控制。这里只比较波形，不播放声音。',
  initial: { cycles: 3, amplitude: 15, shape: 'pure', t: 2.5 },
  controls: s => [
    range('cycles', '10 ms 内完整振动', 1, 5, 1, s.cycles, s.cycles + ' 次'),
    range('amplitude', '相对振幅', 5, 15, 5, s.amplitude, (s.amplitude / 10).toFixed(1)),
    select('shape', '波形', [['pure', '单一频率'], ['blend', '加入两倍频率的分量']], s.shape)
  ],
  clock: () => ({ max: 10, step: 0.01, unit: 'ms' }),
  draw(s) {
    const x = ms => 32 + ms * 26.8, y = a => 89 - 40 * a;
    const curve = (opts, cls) => `<polyline class="plab-curve ${cls}" points="${
      ticks(301, i => x(i / 30) + ',' + y(vibration(opts, i / 30)) + ' ')}"/>`;
    return plot(188, `实线在 10 毫秒内振动 ${s.cycles} 次，相对振幅 ${s.amplitude / 10}，虚线振动 3 次，相对振幅 1`,
      label(12, 18, '相对位移', '', 'start') + label(300, 181, '时间 / ms', '', 'end') +
      ticks(3, i => label(14, y(i - 1) + 4, i - 1) + line(32, y(i - 1), 300, y(i - 1), 'plab-grid')) +
      ticks(6, i => line(x(i * 2), 28, x(i * 2), 151, 'plab-grid') + label(x(i * 2), 165, i * 2)) +
      curve({ cycles: 3, amplitude: 10, shape: 'pure' }, 'plab-dash') + curve(s, 'plab-teal') +
      line(x(s.t), 28, x(s.t), 150, 'plab-orange') + dot(x(s.t), y(vibration(s, s.t)), 4, 'plab-orange'));
  },
  read(s) {
    const comparison = (n, a, b) => n > 0 ? a : n < 0 ? b : '相同';
    return results(['相比虚线的音调', comparison(s.cycles - 3, '更高', '更低')],
      ['相比虚线的振幅', comparison(s.amplitude - 10, '更大', '更小')]);
  },
  ask: () => '实线每秒重复多少个完整周期？求基频。注意别把一个周期内的局部起伏算成多次。',
  fields: () => field('基频', 'Hz'),
  check(s, [value]) {
    if (Number(value) !== s.cycles * 100) return hint('10 ms = 0.010 s。用完整周期数除以秒数。增大振幅不会让相同周期变短。');
    return success(`${s.cycles} ÷ 0.010 = ${s.cycles * 100} Hz。其他条件相同时，振幅增大通常更响。保持基频，改变倍频成分可改变音色。`);
  }
};

// The exported models keep measurement and grading testable without a browser.
export const experiments = [ruler, reference, travel, gates, propagation, tone];
export const labUI = { line, dot, label, plot, results, range, select, field, choice, hint, success };

export function grade(experiment, state, answer) {
  if (Array.isArray(answer)) {
    const inputs = answer.map(raw => String(raw).trim().normalize('NFKC').replace('。', '.'));
    if (inputs.length !== (experiment.answerCount ?? 1) || inputs.some(value => !/^\d+(?:\.\d+)?$/.test(value))) {
      return hint('请填写完整的非负数值，单位已标在输入框旁。');
    }
    if (!experiment.fields?.(state)) return hint('请先选择一个判断。');
    return experiment.check(state, inputs);
  }
  if (experiment.fields?.(state)) return hint('请填写数值。');
  return experiment.check(state, answer);
}

export function mountLab(host, id) {
  const experiment = experiments[id - 1];
  if (!experiment) throw new RangeError('本组实验编号为 1 至 6');
  return mountExperiment(host, experiment);
}

export function mountExperiment(host, experiment) {
  const state = { ...experiment.initial };
  const panel = host.ownerDocument.createElement('section');
  panel.className = 'plab';
  if (experiment.theme) panel.classList.add(experiment.theme);
  panel.setAttribute('aria-label', experiment.name);
  panel.innerHTML = `
    <header class="plab-header"><span>模拟实验</span><h3>${experiment.name}</h3></header>
    <p class="plab-tip">${experiment.tip}</p>
    <div class="plab-stage"><div class="plab-plot"></div><dl class="plab-results"></dl></div>
    <div class="plab-clock"></div>
    <div class="plab-controls"></div>
    <div class="plab-task">
      <p class="plab-question"></p>
      <div class="plab-fields"></div>
      <p class="plab-feedback" role="status"></p>
    </div>`;
  host.replaceChildren(panel);

  const find = name => panel.querySelector('.plab-' + name);
  const stage = find('plot'), readout = find('results'), clock = find('clock');
  const controls = find('controls'), fields = find('fields'), feedback = find('feedback');
  let animation = null, disposed = false;

  function pause() {
    if (animation !== null) cancelAnimationFrame(animation);
    animation = null;
    const play = find('play');
    if (play) play.textContent = state.t === experiment.clock(state).max ? '重播' : '播放';
  }

  function draw() {
    stage.innerHTML = experiment.draw(state);
    if (experiment.read) readout.innerHTML = experiment.read(state);
    if (!experiment.clock) return;
    const { max, step, unit = 's' } = experiment.clock(state);
    const seek = clock.querySelector('input');
    seek.value = state.t;
    const timestamp = state.t.toFixed(Math.max(0, Math.ceil(-Math.log10(step)))) + ' ' + unit;
    seek.setAttribute('aria-valuetext', timestamp);
    clock.querySelector('strong').textContent = timestamp;
    if (animation === null) find('play').textContent = state.t === max ? '重播' : '播放';
  }

  function play() {
    if (animation !== null) return pause();
    const { max } = experiment.clock(state);
    if (state.t >= max) state.t = 0;
    const from = state.t;
    // Playback takes six real seconds for a full sweep, independent of the
    // simulated time scale. Seeking and event jumps do not depend on frame rate.
    const start = performance.now();
    let last = -Infinity;
    const advance = now => {
      if (disposed || animation === null) return;
      if (now - last >= 1000 / 30) {
        state.t = Math.min(max, from + max * Math.max(0, now - start) / 6000);
        if (state.t >= max) pause();
        draw();
        last = now;
      }
      if (animation !== null) animation = requestAnimationFrame(advance);
    };
    find('play').textContent = '暂停';
    animation = requestAnimationFrame(advance);
  }

  function configure(changed) {
    if (changed === 'medium') state.t = 0;
    if (!changed || changed === 'medium') {
      controls.innerHTML = experiment.controls(state).join('');
      if (changed) controls.querySelector('[name="medium"]').focus();
    }
    if (experiment.clock) {
      const { max, step, stops = [] } = experiment.clock(state);
      state.t = Math.min(state.t, max);
      clock.innerHTML = `<div class="plab-seek">
          <button class="plab-play" type="button">播放</button>
          <input type="range" name="time" min="0" max="${max}" step="${step}" aria-label="模拟时间">
          <strong></strong>
        </div>
        <small>演示进度可拖动，完整播放用 6 秒</small>
        ${stops.length ? `<div class="plab-stops">${stops.map(([title, time]) =>
          `<button type="button" data-time="${time}">${title}</button>`).join('')}</div>` : ''}`;
    }
    find('question').textContent = experiment.ask(state);
    const inputs = experiment.fields?.(state);
    fields.innerHTML = inputs ? inputs + '<button type="button" data-check="number">核对</button>' : experiment.choices(state);
    feedback.textContent = '';
    delete feedback.dataset.pass;
    draw();
  }

  function check(key) {
    pause();
    const answer = key === 'number' ? Array.from(fields.querySelectorAll('input'), field => field.value) : key;
    const result = grade(experiment, state, answer);
    feedback.dataset.pass = String(result.ok);
    feedback.textContent = (result.ok ? '正确。' : '再试一次。') + result.text;
  }

  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.classList.contains('plab-play')) play();
    else if (button.dataset.time !== undefined) {
      pause();
      state.t = Number(button.dataset.time);
      draw();
    } else if (button.dataset.check) check(button.dataset.check);
  });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && event.target.matches('.plab-answer input')) {
      event.preventDefault();
      check('number');
    }
  });
  panel.addEventListener('input', event => {
    const input = event.target;
    if (input.matches('.plab-answer input')) {
      feedback.textContent = '';
      delete feedback.dataset.pass;
      return;
    }
    pause();
    if (input.name === 'time') {
      state.t = Number(input.value);
      draw();
      return;
    }
    if (!Object.hasOwn(state, input.name)) return;
    state[input.name] = typeof state[input.name] === 'number' ? Number(input.value) : input.value;
    // Keep the slider itself mounted while dragging, so it retains focus.
    if (input.type === 'range') {
      const label = input.closest('label');
      const labels = experiment.controls(state);
      const view = panel.ownerDocument.createElement('div');
      view.innerHTML = labels[Array.from(controls.children).indexOf(label)];
      const display = view.querySelector('strong').textContent;
      label.querySelector('strong').textContent = display;
      input.setAttribute('aria-valuetext', display);
    }
    configure(input.name);
  });

  configure();
  experiment.attach?.(panel, state);
  return () => {
    disposed = true;
    pause();
    panel.remove();
  };
}
