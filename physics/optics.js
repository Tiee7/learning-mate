// Geometrical optics models. Every diagram is computed from the current inputs.
// The thin-lens equation is used by the simulator, not required of students.
import { mountExperiment, labUI } from './labs.js';
const { plot, line, dot, label, results, range, select, field, choice, hint, success } = labUI;
const teal = 'plab-teal', orange = 'plab-orange', dotted = 'plab-dash';
const rad = degrees => degrees * Math.PI / 180;
const fixed = n => String(Number(n.toFixed(2)));
const cm = n => fixed(n) + ' cm';
const degrees = n => fixed(n) + '°';
const marker = (x, y, title, cls = '') => label(x, y, title, 'op-caption ' + cls);
const bar = (x, y1 = 27, y2 = 160) => line(x, y1, x, y2, 'op-bar');

// A direction indicator on a ray, with coordinates in the same viewBox.
function ray(x, y, x2, y2, cls = teal, at = 0.55) {
  const dx = x2 - x, dy = y2 - y;
  const length = Math.hypot(dx, dy);
  if (length < 24) return line(x, y, x2, y2, cls);
  const ux = dx / length, uy = dy / length;
  const a = x + dx * at, b = y + dy * at;
  return line(x, y, x2, y2, cls) + `<polygon class="${cls}" points="${a + 5 * ux},${b + 5 * uy} ${a - 4 * ux + 3 * uy},${b - 4 * uy - 3 * ux} ${a - 4 * ux - 3 * uy},${b - 4 * uy + 3 * ux}"/>`;
}

export function pinhole({ screen, opening }) {
  // Object distance 20 cm, upper and lower points 1 cm from the axis.
  const factor = screen / 20;
  const blur = opening / 10 * (1 + factor);
  return { factor, blur, project: (objectY, apertureY) => apertureY * (1 + factor) - objectY * factor };
}

const camera = {
  name: '调一调小孔和光屏',
  tip: '两点相距 2 cm，距孔 20 cm。光沿直线穿过孔的上下边缘。移动屏，观察两点的顺序和各自形成的光斑。纵向放大显示，忽略衍射。',
  initial: { screen: 30, opening: 2 },
  controls: s => [
    range('screen', '小孔到屏', 10, 40, 5, s.screen, cm(s.screen)),
    range('opening', '孔径', 0, 5, 1, s.opening, s.opening ? s.opening + ' mm' : '理想点孔')
  ],
  draw(s) {
    const { factor, project } = pinhole(s);
    const x = 116 + s.screen * 4.4;
    const y = a => 95 - a * 23;
    const r = s.opening / 20;
    function bundle(height, color) {
      const a = y(project(height, r)), b = y(project(height, -r));
      return ray(28, y(height), x, a, color, 0.17) +
        (r ? line(28, y(height), x, b, color) : '') +
        dot(28, y(height), 4, color) +
        line(x, a, x, b, color + ' op-thick') + dot(x, y(-height * factor), 3, color);
    }
    return plot(193, `上方光点投到下方，下方光点投到上方。像高与物高的比是 ${factor}。`,
      marker(28, 18, '物') + marker(116, 18, '孔') + marker(x, 18, '屏') +
      line(20, 95, 302, 95, dotted) + bar(116, 28, y(r)) + bar(116, y(-r), 163) + bar(x, 28, 163) +
      bundle(1, teal) + bundle(-1, orange) +
      marker(72, 185, '20 cm') + marker((x + 116) / 2, 185, cm(s.screen)));
  },
  read: s => results(['上下顺序', '颠倒'], ['单点光斑宽度', fixed(pinhole(s).blur * 10) + ' mm']),
  ask: () => '屏上两光斑中心的间距是两物点间距的几倍？可用屏距和物距作比较。',
  fields: () => field('倍数', '倍'),
  check(s, [answer]) {
    const { factor } = pinhole(s);
    return Number(answer) === factor ?
      success(`沿过孔中心的直线作比较，${s.screen} ÷ 20 = ${factor}。孔径增大使每个光斑变宽，中心间距不变。`) :
      hint('比较孔两侧相似三角形的高度，用小孔到屏的距离除以物体到小孔的距离。');
  }
};

export function reflected(angle) {
  const x = Math.sin(rad(angle)), y = -Math.cos(rad(angle));
  return { start: [-x, y], end: [x, y], surfaceAngle: 90 - angle };
}

const bounce = {
  name: '从法线开始量角度',
  tip: '镜面沿水平方向放置。调节入射光与镜面的夹角。法线左、右的圆弧分别标出入射角和反射角。垂直入射时往返光路重合。',
  initial: { surface: 30 },
  controls: s => [range('surface', '入射光线与镜面夹角', 10, 90, 5, s.surface, degrees(s.surface))],
  draw(s) {
    const angle = 90 - s.surface;
    const { start: [u, v], end: [w] } = reflected(angle);
    const reach = 122;
    const x1 = 160 + u * reach, x2 = 160 + w * reach;
    const top = 153 + v * reach;
    const arc = angle ?
      `<path class="op-arc" d="M ${160 + u * 34} ${153 + v * 34} A 34 34 0 0 1 160 119"/>` +
      `<path class="op-arc" d="M 160 108 A 45 45 0 0 1 ${160 + w * 45} ${153 + v * 45}"/>` : '';
    return plot(185, `入射光线与镜面夹角 ${s.surface} 度，法线竖直，反射与入射光路对称。`,
      line(16, 153, 304, 153, 'op-bar') + line(160, 23, 160, 153, dotted) + marker(160, 17, '法线') +
      marker(51, 18, '入射', teal) + marker(269, 18, '反射', orange) +
      marker(160, 176, '镜面') + arc +
      ray(x1, top, 160, 153, teal, 0.33) + ray(160, 153, x2, top, orange, 0.33) +
      (angle === 0 ? line(x1, top, 160, 92, teal) : '') + dot(160, 153, 3));
  },
  ask: () => '这时反射角为多少度？以法线为起点测量。',
  fields: () => field('反射角', '°'),
  check(s, [answer]) {
    const angle = 90 - s.surface;
    return Number(answer) === angle ?
      success(`入射角为 90° − ${s.surface}° = ${angle}°，反射角也是 ${angle}°。即使镜面换成粗糙表面，每处反射仍遵循这个规律。`) :
      hint('反射角量的是反射光线与法线之间的角度。法线与镜面垂直。');
  }
};

const mirror = {
  name: '用等高标记寻找镜中的像',
  tip: '左侧竖线代表物。调节镜后替身的位置，让它与两条反射光线的反向延长线交点重合。虚线只表示延长线，实际光线留在镜前。',
  initial: { object: 60, replica: 90 },
  controls: s => [
    range('object', '物到镜面', 30, 110, 5, s.object, cm(s.object)),
    range('replica', '替身到镜面', 30, 110, 5, s.replica, cm(s.replica))
  ],
  draw(s) {
    const left = 160 - s.object, image = 160 + s.object, markerX = 160 + s.replica;
    function path(at) {
      return ray(left, 52, 160, at) + ray(160, at, left, 2 * at - 52, orange) +
        line(160, at, image, 52, dotted);
    }
    return plot(183, `两条延长线在镜后 ${s.object} 厘米相交。标记与交点${s.object === s.replica ? '已重合' : '未重合'}。`,
      line(24, 136, 296, 136, 'plab-grid') + bar(160, 28, 148) +
      marker(160, 18, '镜面') + marker(left, 170, '物') + marker(markerX, 170, '替身') +
      line(left, 136, left, 52, teal) + line(markerX, 136, markerX, 52, 'op-replica') +
      path(70) + path(98) + dot(left, 52, 4, teal) +
      dot(image, 52, 4, orange) + dot(markerX, 52, 7, 'op-ring'));
  },
  read: s => results(['物与替身间距', cm(s.object + s.replica)], ['替身高度', '与物等高']),
  ask: () => '替身是否恰好落在虚像的位置？移动替身后核对。',
  choices: () => choice('locate', '核对替身位置'),
  check(s) {
    if (s.object !== s.replica) return hint(`替身离镜面${s.replica > s.object ? '太远' : '太近'}。注意比较垂直于镜面的距离。`);
    return success(`像距与物距都是 ${s.object} cm，物与像相隔 ${s.object * 2} cm。它们关于镜面对称，虚像不能用光屏承接。`);
  }
};

// Angle from normal, approximating n_air = 1 and n_water = 4/3.
export function refracted({ source, angle }) {
  const ratio = source === 'water' ? 4 / 3 : 3 / 4;
  const sin = ratio * Math.sin(rad(angle));
  if (sin > 1 + 1e-12) return null;
  return Math.asin(Math.min(1, sin)) * 180 / Math.PI;
}

const boundary = {
  name: '光穿过水面时往哪边弯',
  tip: '在空气和水之间切换光源。角度都从法线量起。水中光射向空气时，虚线可追溯该光线在物点正上方对应的视位置。忽略部分反射，仅在全反射时画反射光。',
  initial: { source: 'water', angle: 35 },
  controls: s => [
    select('source', '入射方向', [['water', '从水到空气'], ['air', '从空气到水']], s.source),
    range('angle', '入射角', 0, 75, 1, s.angle, degrees(s.angle))
  ],
  draw(s) {
    const r = refracted(s), sign = s.source === 'water' ? 1 : -1;
    const x = 160 - 74 * Math.sin(rad(s.angle)), y = 100 + sign * 74 * Math.cos(rad(s.angle));
    let paths = ray(x, y, 160, 100) + dot(x, y, 4, teal);
    if (r === null) paths += ray(160, 100, 320 - x, y, orange);
    else {
      paths += ray(160, 100, 160 + 79 * Math.sin(rad(r)), 100 - sign * 79 * Math.cos(rad(r)), orange);
      if (sign === 1 && s.angle !== 0) {
        const apparentY = 100 + (160 - x) / Math.tan(rad(r));
        paths += line(160, 100, x, apparentY, dotted) + line(x, apparentY, x, y, 'plab-grid') +
          dot(x, apparentY, 4, 'op-ring');
      }
    }
    return plot(200, r === null ? '水中出现全反射。' : `入射角 ${s.angle} 度，折射角约 ${fixed(r)} 度。`,
      '<rect class="plab-area" x="0" y="100" width="320" height="100"/>' +
      marker(30, 22, '空气') + marker(30, 182, '水') + marker(160, 15, '法线') +
      line(160, 20, 160, 193, dotted) + line(0, 100, 320, 100) + paths);
  },
  read(s) {
    const r = refracted(s);
    const apparent = s.source === 'water' && r !== null && s.angle > 0;
    return results(['折射角（近似）', r === null ? '无折射光' : degrees(r)],
      apparent ? ['空心点', '视位置'] : ['入射侧实点', '物点']);
  },
  ask: () => '与原传播方向相比，折射光偏向哪一侧？',
  choices: () => choice('toward', '靠近法线') + choice('away', '远离法线') + choice('same', '不偏折') + choice('none', '无折射光'),
  check(s, answer) {
    const r = refracted(s);
    const key = r === null ? 'none' : s.angle === 0 ? 'same' : r > s.angle ? 'away' : 'toward';
    if (answer !== key) return hint('先看另一侧有没有出射光，再把折射角与入射角比较。');
    return success({
      none: '在这个模型中，水中入射角大于约 48.6° 时会发生全反射，空气侧没有传播出去的折射光。',
      same: '垂直入射时方向不改变，光在两种介质中的传播速度依然不同。',
      toward: '光从空气斜射入水时，折射角小于入射角。',
      away: '出水的折射光偏离法线。沿它反向看，空心标记比真实物点浅。'
    }[key]);
  }
};

const mixtures = [
  ['white', '白色', [100, 100, 100]],
  ['yellow', '黄色', [100, 100, 0]],
  ['cyan', '青色', [0, 100, 100]],
  ['magenta', '品红色', [100, 0, 100]]
];
export function mix({ red, green, blue }) {
  // Encode linear intensities for an sRGB display.
  return [red, green, blue].map(value => {
    const c = value / 100;
    return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
  });
}

const colors = {
  name: '让三束色光叠加',
  tip: '滑块控制红、绿、蓝三个通道的相对强度。观察合成区域，同时用数值核对。采用屏幕加色模型，显示效果受设备影响。',
  initial: { target: 'yellow', red: 100, green: 25, blue: 0 },
  controls: s => [
    select('target', '目标色', mixtures.map(([key, text]) => [key, text]), s.target),
    ...['red', 'green', 'blue'].map((channel, i) =>
      range(channel, ['红光', '绿光', '蓝光'][i], 0, 100, 5, s[channel], s[channel] + '%'))
  ],
  draw(s) {
    const rgb = mix(s);
    const inputs = ['红', '绿', '蓝'].map((text, i) => {
      const x = 18 + i * 56;
      const color = rgb.map((v, k) => i === k ? v : 0);
      return `<rect x="${x}" y="17" width="46" height="75" fill="rgb(${color})" stroke="#91a0ad"/>` + marker(x + 23, 114, text);
    });
    return plot(129, `红光 ${s.red}%，绿光 ${s.green}%，蓝光 ${s.blue}%。合成屏幕通道值 ${rgb.join('、')}`,
      inputs + `<rect x="198" y="17" width="104" height="75" fill="rgb(${rgb})" stroke="#91a0ad"/>` + marker(250, 114, '叠加结果'));
  },
  ask: s => `把目标色“${mixtures.find(row => row[0] === s.target)[1]}”调到本模型的最大亮度。需要的通道开满，其他通道关闭。`,
  choices: () => choice('compare', '核对配色'),
  check(s) {
    const [, title, target] = mixtures.find(row => row[0] === s.target);
    const mismatch = [s.red, s.green, s.blue].findIndex((v, i) => v !== target[i]);
    if (mismatch !== -1) return hint(`试着${target[mismatch] ? '调高' : '关闭'}${['红', '绿', '蓝'][mismatch]}光通道。`);
    return success(`${title}对应的红、绿、蓝相对强度分别为 ${target.join('%、')}%。色光叠加与调色盘里混合颜料的规律不同。`);
  }
};

export function parallelHeight({ kind, focus }, incomingHeight, distance) {
  return incomingHeight * (1 - distance / (kind === 'convex' ? focus : -focus));
}
const collimated = {
  name: '追踪平行主轴的光线',
  tip: '在空气中使用普通玻璃薄透镜。竖线代表透镜所在平面，水平虚线为主轴。只画近轴光，纵向间距已放大。',
  initial: { kind: 'convex', focus: 12 },
  controls: s => [
    select('kind', '透镜类型', [['convex', '凸透镜'], ['concave', '凹透镜']], s.kind),
    range('focus', '焦距大小', 8, 16, 1, s.focus, cm(s.focus))
  ],
  draw(s) {
    const convex = s.kind === 'convex';
    const f = 160 + (convex ? 1 : -1) * s.focus * 6;
    return plot(192, convex ? '平行光过镜后会聚到右侧焦点' : '发散光的反向延长线交在左侧焦点',
      line(12, 95, 308, 95, dotted) + bar(160, 34, 148) +
      marker(160, 19, convex ? '凸透镜' : '凹透镜') +
      [-17, -8, 8, 17].map(h =>
        ray(16, 95 - h, 160, 95 - h, teal, 0.3) +
        ray(160, 95 - h, 292, 95 - parallelHeight(s, h, 22), orange, 0.24) +
        (convex ? '' : line(160, 95 - h, f, 95, dotted))).join('') +
      dot(f, 95, 4, orange) + marker(f, 146, '焦点') + marker(160, 166, '光心') +
      line(f, 175, 160, 175) + marker((f + 160) / 2, 187, cm(s.focus)));
  },
  ask: () => '靠近主轴的平行光经过这块透镜后，右侧能直接接到一个会聚光点吗？',
  choices: () => choice('yes', '可以') + choice('no', '不可以'),
  check(s, answer) {
    if (answer !== (s.kind === 'convex' ? 'yes' : 'no')) return hint('只看右侧的实线。它们是否真的经过同一个点？');
    return success(s.kind === 'convex' ? `在透镜右侧约 ${s.focus} cm 处会聚。若入射光不平行于主轴，则不一定通过这个焦点。` :
      '凹透镜让这些光线发散。只有反向延长线交在左侧焦点，那里接不到会聚光点。');
  }
};

// Positive distance on the transmitted side of the thin lens. A null
// image distance means parallel emerging rays, not zero magnification.
export function lensImage(object, focus = 10) {
  if (object === focus) return { distance: null, scale: null, description: '无有限像' };
  const distance = focus * object / (object - focus);
  const scale = -distance / object;
  const description = scale > 0 ? '正立放大虚像' :
    '倒立' + (object > 2 * focus ? '缩小' : object === 2 * focus ? '等大' : '放大') + '实像';
  return { distance, scale, description };
}

function lensDiagram(s) {
  const { object: u, screen } = s;
  const { distance: v, scale, description } = lensImage(u);
  const k = 129 / Math.max(u, Math.abs(v ?? 0), 20);
  const center = 160, axis = 98, objectX = center - u * k;
  const h = Math.min(31, 54 / Math.max(1, Math.abs(scale ?? 1)));
  // Each graph uses the same linear scale on both sides of the lens.
  const reach = Math.min(137, (60 + h) * 10 * k / h, 60 * u * k / h);
  const top = axis - h;
  let image = '';
  if (v !== null) {
    const imageX = center + k * v, imageTop = axis - scale * h;
    if (v < 0) image += line(center, axis, imageX, imageTop, dotted) + line(center, top, imageX, imageTop, dotted);
    image += line(imageX, axis, imageX, imageTop, 'op-replica') +
      dot(imageX, imageTop, 4, 'op-ring') + marker(imageX, v < 0 ? 25 : 174, '像');
  }
  const screenX = center + k * (screen ?? 0);
  const screenLine = screen && screenX <= 305 ?
    line(screenX, 38, screenX, 158, 'op-screen') + marker(screenX, 19, '屏') : '';
  function outgoing(startY, slope) {
    // An opaque screen intercepts a ray. Keep the predicted trajectory visible
    // as a dashed continuation only, so a misplaced screen can be adjusted.
    const hit = screen ? Math.min(reach, screen * k) : reach;
    const endY = startY + hit * slope;
    return ray(center, startY, center + hit, endY, orange, 0.28) +
      (hit < reach ? line(center + hit, endY, center + reach, startY + reach * slope, dotted) : '');
  }
  return plot(197, `焦距 10 厘米，物距 ${u} 厘米，${description}。实线表示实际光线，细虚线为延长线。`,
    line(12, axis, 308, axis, 'plab-grid') + bar(center, 32, 160) + screenLine +
    marker(objectX, 174, '物', teal) + line(objectX, axis, objectX, top, teal) +
    dot(objectX, top, 3, teal) + ray(objectX, top, center, top) +
    ray(objectX, top, center, axis) +
    outgoing(top, h / (10 * k)) + outgoing(axis, h / (u * k)) + image +
    [-1, 1].map(side => {
      const fx = center + 10 * k * side;
      return dot(fx, axis, 2.6) + marker(fx, 193, 'F');
    }).join(''));
}

const devices = {
  name: '换物距，找出成像设备',
  tip: '凸透镜焦距为 10 cm。实点表示物体顶端，空心点标记像的顶端，F 是焦点。观察出射光相交处或反向延长线交点。图幅会自动缩放。',
  initial: { object: 30 },
  controls: s => [select('object', '物距', [[30, '30 cm'], [15, '15 cm'], [5, '5 cm']], s.object)],
  draw: lensDiagram,
  read: s => {
    const { distance, scale } = lensImage(s.object);
    return results(['像所在侧', distance < 0 ? '与物同侧' : '与物异侧'], ['像高与物高之比', fixed(Math.abs(scale))]);
  },
  ask: () => '这组物距和像的特点符合哪一种典型用途？',
  choices: () => choice('camera', '相机') + choice('projector', '投影仪') + choice('loupe', '放大镜'),
  check(s, key) {
    const device = s.object > 20 ? 'camera' : s.object > 10 ? 'projector' : 'loupe';
    if (device !== key) return hint('先看实线能否相交，再比物高与像高。相机通常缩小成像，投影仪在幕上放大成像。');
    return success(`此时成${lensImage(s.object).description}。` +
      (device === 'loupe' ? '人眼沿进入眼睛的光反向观察，光屏接不到这个像。' : '真实光线相交，感光面或屏幕放到相交位置可以接到像。'));
  }
};

function attachLog(panel, state) {
  const log = panel.ownerDocument.createElement('div');
  log.className = 'op-log';
  log.innerHTML = `<button type="button">记录当前成像结果</button><ol aria-live="polite"></ol>`;
  panel.querySelector('.plab-task').after(log);
  const list = log.querySelector('ol');
  const entries = new Map();
  log.querySelector('button').addEventListener('click', () => {
    const { distance, description } = lensImage(state.object);
    const info = distance === null ? description :
      `${description} · ${distance > 0 ? '镜后' : '物侧'} ${cm(Math.abs(distance))}`;
    entries.delete(state.object);
    entries.set(state.object, info);
    list.innerHTML = Array.from(entries).reverse().map(([u, note]) => `<li>物距 ${cm(u)} · ${note}</li>`).join('');
  });
}

const focusLab = {
  name: '移动光屏，让两束光相交在屏上',
  tip: '凸透镜焦距 10 cm，F 为焦点。屏后的虚线预测移走屏后的光路，物侧虚线为反向延长线。把屏移到会聚处，若屏在图外可向内移。图幅自动缩放，切课清空记录。',
  initial: { object: 15, screen: 20 },
  controls: s => [
    range('object', '物距', 5, 40, 1, s.object, cm(s.object)),
    range('screen', '光屏到透镜', 5, 110, 0.5, s.screen, cm(s.screen))
  ],
  draw: lensDiagram,
  read(s) {
    const { distance } = lensImage(s.object);
    const visible = s.screen * 129 <= 145 * Math.max(s.object, Math.abs(distance ?? 0), 20);
    const focused = distance > 0 && Math.abs(distance - s.screen) <= 0.25;
    return results(['光屏', !visible ? '在图外' : focused ? '对焦范围内' : '未对焦'], ['焦距', '10 cm']);
  },
  ask: () => '在透镜右侧能找到清晰的像吗？若能，先把光屏移到合适位置。允许偏差 0.25 cm。',
  choices: () => choice('ready', '已对焦') + choice('none', '没有可承接的像'),
  check(s, key) {
    const { distance, description } = lensImage(s.object);
    if (distance === null || distance < 0) {
      if (key !== 'none') return hint('只看实际出射光，检查它们是平行、发散还是会聚。');
      return success(distance === null ? '物在焦点上，同一物点发出的光经透镜后平行，没有有限位置的像。' :
        '物在一倍焦距内，成正立放大虚像。像只出现在反向延长线交点。');
    }
    if (key === 'none') return hint('两条出射光路在透镜右侧有交点。若光屏挡在交点前，试着沿虚线向后移动。');
    if (Math.abs(distance - s.screen) > 0.25) return hint(`光屏还需${s.screen > distance ? '靠近' : '远离'}透镜。观察两条实线的交点。`);
    return success(`像距约为 ${cm(distance)}，成${description}。试试物距 20 cm 和 10 cm，记录不同结果。`);
  },
  attach: attachLog
};

// Ray transfer across two separated thin lenses; lengths are normalized to
// the distance from the eye lens to the retina. This is not a clinical model.
export function eyeModel({ situation, aid }) {
  const far = situation === 'far';
  const slope = far ? 0 : 4 / 3;
  const correction = aid === 'none' ? 0 : aid === 'concave' ? -0.16 : 0.16;
  // Fixed illustrative lens powers, chosen to keep all three intercepts visible.
  const eyePower = far ? 31 / 27 : 207 / 119;
  const eyeHeight = 1 + 0.5 * (slope - correction);
  const after = slope - correction - eyeHeight * eyePower;
  const distance = -eyeHeight / after;
  return { far, eyeHeight, after, distance, focused: Math.abs(distance - 1) < 1e-9 };
}

const eye = {
  name: '让会聚位置回到视网膜',
  tip: '用两块薄透镜的近轴模型分析光路。橙色实线画到视网膜为止，若还未会聚，再用虚线推算交点。模型仅用于理解方向，不能据此验光。',
  initial: { situation: 'far', aid: 'none' },
  controls: s => [
    select('situation', '观察情境', [['far', '近视模型看远处'], ['near', '远视模型看近处']], s.situation),
    select('aid', '矫正镜片', [['none', '不加镜片'], ['concave', '凹透镜'], ['convex', '凸透镜']], s.aid)
  ],
  draw(s) {
    const { far, eyeHeight, distance, after, focused } = eyeModel(s);
    const x = 140 + 100 * distance;
    return plot(181, focused ? '光线在视网膜上会聚。' : `光线的会聚点在视网膜${x < 240 ? '前' : '后'}。`,
      marker(90, 18, s.aid === 'none' ? '无镜片' : '矫正镜') + marker(140, 172, '眼内透镜') + marker(240, 18, '视网膜') +
      line(12, 91, 309, 91, 'plab-grid') + (s.aid === 'none' ? '' : bar(90, 40, 140)) +
      bar(140, 40, 140) + line(240, 35, 240, 145, 'op-screen') +
      [-18, 18].map(h => {
        const atLens = 91 - h * eyeHeight, retina = 91 - h * (eyeHeight + after);
        return ray(15, far ? 91 - h : 91, 90, 91 - h) + line(90, 91 - h, 140, atLens, teal) +
          ray(140, atLens, 240, retina, orange, 0.36) + (x > 240 ? line(240, retina, x, 91, dotted) : '');
      }).join('') + dot(x, 91, 4, 'op-ring'));
  },
  read(s) {
    const { focused, distance } = eyeModel(s);
    return results(['会聚位置', focused ? '视网膜上' : distance < 1 ? '视网膜前' : '视网膜后'],
      ['入射光', s.situation === 'far' ? '近似平行' : '发散']);
  },
  ask: () => '选择恰好能把会聚点移回视网膜的镜片，再核对结果。',
  choices: () => choice('verify', '核对光路'),
  check(s) {
    if (!eyeModel(s).focused) return hint(s.situation === 'far' ? '会聚太早。试试先让光束发散一些。' : '会聚太晚。先减弱近处光束的发散程度。');
    return success(s.situation === 'far' ? '凹透镜让远处入射光先发散一些，把会聚点向后移。' : '凸透镜让近处光线先少发散一些，把会聚点向前移。');
  }
};

// Keplerian telescope, incoming on-axis parallel rays. Unit incident height.
export function telescopeModel({ objective, ocular, length }) {
  const height = 1 - length / objective;
  const slope = -1 / objective - height / ocular;
  return { height, slope, error: length - objective - ocular };
}
const telescope = {
  name: '给双凸式望远镜调焦',
  tip: '用远处地面标记模拟平行入射。调节镜距，让物镜焦点与目镜的前焦点重合，使出射光平行。纵向间距已放大。切勿用望远镜看太阳。',
  initial: { objective: 30, ocular: 5, length: 31 },
  controls: s => [
    range('objective', '物镜焦距', 20, 40, 5, s.objective, cm(s.objective)),
    range('ocular', '目镜焦距', 4, 8, 1, s.ocular, cm(s.ocular)),
    range('length', '两镜间距', 20, 50, 1, s.length, cm(s.length))
  ],
  draw(s) {
    const { height, slope, error } = telescopeModel(s);
    const x1 = 45, k = 4, x2 = x1 + k * s.length;
    const f1 = x1 + k * s.objective, f2 = x2 - k * s.ocular;
    const reach = Math.min(12, 3 / Math.max(Math.abs(slope), 0.01));
    return plot(189, error === 0 ? '两焦点已重合，出射光平行。' : `两焦点相距 ${Math.abs(error)} 厘米。`,
      line(12, 94, 307, 94, 'plab-grid') + bar(x1, 30, 155) + bar(x2, 30, 155) +
      marker(x1, 18, '物镜') + marker(x2, 18, '目镜') +
      [-13, 13].map(h => {
        const y = 94 - h * height;
        return ray(12, 94 - h, x1, 94 - h) + ray(x1, 94 - h, x2, y, teal, 0.33) +
          ray(x2, y, x2 + k * reach, y - h * slope * reach, orange);
      }).join('') + dot(f1, 94, 3, teal) + dot(f2, 94, 6, 'op-ring') +
      marker(79, 179, '实点 · 物镜焦点') + marker(236, 179, '空心 · 目镜前焦点'));
  },
  read: s => results(['焦点间距', cm(Math.abs(telescopeModel(s).error))], ['出射光束', telescopeModel(s).error === 0 ? '平行' : '不平行']),
  ask: () => '使远处目标的光经过镜组后以平行光射出。调好的镜筒应该多长？请移动滑块作答。',
  choices: () => choice('adjust', '核对镜距'),
  check(s) {
    const { error } = telescopeModel(s);
    return error === 0 ? success(`镜距约为两焦距之和，${s.objective} + ${s.ocular} = ${s.length} cm。这时物镜成的中间实像恰好在目镜前焦平面。`) :
      hint(`镜距还要${error < 0 ? '增大' : '减小'}。比较物镜的后焦点与目镜的前焦点。`);
  }
};

export const optics = [camera, bounce, mirror, boundary, colors, collimated, devices, focusLab, eye, telescope]
  .map(task => ({ ...task, theme: 'op-lab' }));

export function mountOptics(host, id) {
  const task = optics[id - 15];
  if (!task) throw new RangeError('光学实验编号为 15 至 24');
  return mountExperiment(host, task);
}
