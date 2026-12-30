import test from 'node:test';
import assert from 'node:assert/strict';
import { mechanicsExperiment as model, mechanicsPlot } from '../mechanics.js';
const readings = (id, changes) => model(id, changes).values.map(row => row[1]);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);

const examples = {
  29: {f: 3, d: 60, dir: 1},
  30: {stretch: 4.8, reading: 2.4},
  31: {m: 5, site: 1},
  32: {drag: 0, t: 6},
  33: {a: 3, b: 3, mode: 2},
  34: {normal: 8, face: 1},
  35: {a: 2, b: -5},
  36: {f: 60, area: 40},
  37: {rho: 1000, depth: 60, side: 2},
  38: {p: 102, fluid: 1},
  39: {h: 6, inside: 30, stroke: 1},
  40: {speed: 2, ratio: 2},
  41: {rho: 1200, volume: 200},
  42: {rho: 1200, volume: 150},
  43: {rho: 1000, block: 750},
  44: {rho: 1200, mark: 1200},
  45: {f: 30, s: 4, vertical: 1},
  46: {w: 400, t: 8},
  47: {m: 2, h: 5, v: 10},
  48: {h: 4, drag: 2},
  49: {f: 3, arm: 20},
  50: {m: 300, zero: 1, d: 15},
  51: {n: 3, h: 2},
  52: {n: 2, weight: 120, h: 2}
};

test('各课初值均需操作，24 个目标均有可达的独立解', () => {
  for (let id = 29; id <= 52; id++) {
    const start = model(id);
    assert.equal(start.solved, false, start.title);
    assert.equal(model(id, examples[id]).solved, true, start.title);
    assert.ok(start.hint && start.goal && start.explanation && start.conditions);
    assert.equal(new Set(start.controls.map(c => c.key)).size, start.controls.length);
    assert.ok(start.controls.some(c => !c.options));
  }
});

test('越界、刻度间输入、非数值和无效实验编号均拒绝', () => {
  for (const id of [28, 53, '30', undefined]) assert.throws(() => model(id), RangeError);
  for (const f of [0, 9, 2.5, NaN, Infinity, '3']) assert.throws(() => model(29, {f}), RangeError);
  assert.throws(() => model(33, {mode: 3}), RangeError);
});

function* configurations(controls, index = 0, data = {}) {
  if (index === controls.length) {
    yield data;
    return;
  }
  const {key, min, max, step} = controls[index];
  const count = Math.round((max - min) / step);
  for (let i = 0; i <= count; i++) {
    yield* configurations(controls, index + 1, {...data, [key]: Number((min + step * i).toFixed(6))});
  }
}

test('逐一检查每课全部可调刻度组合，图形和读数不越界、不产生非法值', t => {
  let total = 0;
  for (let id = 29; id <= 52; id++) {
    const spec = model(id);
    const outputs = new Set();
    for (const changes of configurations(spec.controls)) {
      total++;
      const experiment = model(id, changes);
      const p = experiment.plot;
      assert.equal(typeof experiment.solved, 'boolean');
      for (const [, value] of experiment.values) {
        if (typeof value === 'number') assert.ok(Number.isFinite(value));
        else assert.ok(typeof value === 'string' && value !== '');
      }
      if (p.type === 'bars') {
        for (const [, value] of p.rows) assert.ok(value >= 0 && value <= p.max);
      } else if (p.type === 'curve') {
        assert.ok(p.x >= 0 && p.x <= p.maxX);
        for (const x of [0, p.x, p.maxX]) assert.ok(p.fn(x) >= 0 && p.fn(x) <= p.maxY);
      }
      const svg = mechanicsPlot(p, 260);
      assert.doesNotMatch(svg, /NaN|Infinity|undefined|width="-|height="-/);
      assert.match(svg, /viewBox="0 0 260 \d+" role="img" aria-label="[^"]+"/);
      outputs.add(svg);
    }
    assert.ok(outputs.size > 1, spec.title);
    for (const width of [230, 260, 390, 750]) {
      const svg = mechanicsPlot(spec.plot, width);
      assert.ok(svg.includes(`viewBox="0 0 ${Math.min(620, width)} `));
    }
  }
  t.diagnostic(`检查 ${total} 组实验条件`);
});

test('力的三要素、弹簧调零、量程末端与重力换算', () => {
  assert.deepEqual(readings(29, {d: 0, dir: 1}), ['无', 0]);
  assert.deepEqual(readings(29, {d: 15, dir: 1}), ['顺时针', 45]);
  assert.deepEqual(readings(29, {d: 15, dir: 0}), ['逆时针', 45]);
  assert.ok(model(30, {stretch: 0, reading: 0}).solved);
  assert.ok(model(30, {stretch: 10, reading: 5}).solved);
  assert.equal(model(30, {stretch: 10, reading: 4.8}).solved, false);
  assert.equal(readings(31, {m: 5, site: 0})[1], 49);
  assert.equal(readings(31, {m: 5, site: 1})[1], 8);
});

test('运动阻力不会让静止物倒退，两力错开时不能平衡', () => {
  assert.deepEqual(readings(32, {drag: 0, t: 8}), [4, 32]);
  assert.deepEqual(readings(32, {drag: 2, t: 2}), [0, 4]);
  assert.deepEqual(readings(32, {drag: 2, t: 8}), [0, 4]);
  close(readings(32, {drag: 1.5, t: 8})[1], 16 / 3);
  assert.deepEqual(readings(33, {a: 4, b: 4, mode: 0}), [0, '不满足']);
  assert.deepEqual(readings(33, {a: 4, b: 4, mode: 2}), [0, '满足']);
  assert.deepEqual(readings(34, {normal: 8, face: 0}), [2, 2]);
  assert.deepEqual(readings(34, {normal: 8, face: 1}), [4, 4]);
  assert.deepEqual(readings(35, {a: 3, b: -3}), [0, '无方向']);
  assert.deepEqual(readings(35, {a: -8, b: -8}), [16, '向左']);
});

test('面积和深度单位、液柱平衡、阀门行程与水平管的流量关系', () => {
  assert.deepEqual(readings(36, examples[36]), [0.004, 15]);
  for (const side of [0, 1, 2]) assert.equal(readings(37, {depth: 60, side})[0], 6);
  assert.equal(readings(37, {rho: 1300, depth: 0})[0], 0);
  const shallow = model(37, {rho: 1050, depth: 5});
  assert.match(mechanicsPlot(shallow.plot, 260), /液体压强 \/ kPa 为 0.525/);
  close(readings(38, examples[38])[1], 75);
  close(readings(38, {p: 102, fluid: 0})[1], 1020);
  assert.equal(readings(39, {inside: 40, h: 6, stroke: 1})[1], '恰好平衡');
  assert.equal(readings(39, {inside: 40, h: 7, stroke: 1})[1], '压差不足');
  assert.equal(readings(39, {inside: 40, h: 5, stroke: 0})[1], '进水阀关闭');
  assert.deepEqual(readings(40, {speed: 2, ratio: 1}), [2, 50]);
  assert.deepEqual(readings(40, examples[40]), [4, 44]);
});

test('称重和溢液须去皮，密度相等悬浮，密度计间距不等', () => {
  assert.deepEqual(readings(41, {volume: 0}), [4, 0]);
  assert.deepEqual(readings(41, {volume: 200}), [2, 2]);
  const [tension, total] = readings(42, examples[42]);
  close(5 - tension, 1.8);
  close(total - 0.5, 1.8);
  assert.deepEqual(readings(43, {block: 1000}), ['悬浮', 0]);
  assert.deepEqual(readings(43, {block: 1050}), ['下沉', 0]);
  assert.deepEqual(readings(43, examples[43]), ['上浮', 25]);
  const depth = rho => readings(44, {rho})[0];
  assert.ok(depth(800) - depth(1000) > depth(1000) - depth(1200));
  assert.equal(depth(1200), 10);
});

test('垂直力不对水平移动做功，平均功率、动能变化与能量账目相符', () => {
  assert.deepEqual(readings(45, examples[45]), [0, 0]);
  assert.deepEqual(readings(45, {s: 4, vertical: 0}), [4, 120]);
  assert.equal(model(46, {w: 300, t: 6}).solved, false);
  assert.deepEqual(readings(46, examples[46]), [50, 50]);
  assert.deepEqual(readings(47, examples[47]), [100, 100]);
  assert.deepEqual(readings(47, {m: 2, v: 5, h: 5}), [25, 100]);
  assert.deepEqual(readings(48, examples[48]), [88, 12]);
  for (const c of configurations(model(48).controls)) {
    const sum = model(48, c).plot.rows.reduce((s, [, energy]) => s + energy, 0);
    assert.equal(sum, 100);
  }
});

test('平衡不等于校准，滑轮不省功，额外功保持一致时增加绳段数不改变效率', () => {
  assert.deepEqual(readings(49, examples[49]), [60, '平衡']);
  assert.deepEqual(readings(50, {m: 300, d: 17, zero: 0}), [340, '平衡']);
  assert.deepEqual(readings(50, examples[50]), [300, '平衡']);
  for (const c of configurations(model(51).controls)) {
    const [f, s, work] = readings(51, c);
    close(f * s, work);
    close(work, c.h * 120);
  }
  for (const c of configurations(model(52).controls)) {
    const [f, s, efficiency] = readings(52, c);
    close(f * s, (c.weight + 30) * c.h);
    close(efficiency, 100 * c.weight / (c.weight + 30));
    assert.ok(efficiency > 0 && efficiency < 100);
  }
});

test('溢水杯漏接仅影响收集读数，不改变排液量和物体受力', () => {
  for (let rho = 800; rho <= 1400; rho += 50) {
    for (let volume = 0; volume <= 250; volume += 10) {
      const all = model(42, {rho, volume, loss: 0});
      const partial = model(42, {rho, volume, loss: 1});
      const buoyancy = rho * 10 * volume * 1e-6;
      close(all.values[0][1], 5 - buoyancy);
      close(all.values[0][1], partial.values[0][1]);
      close(partial.values[1][1] - 0.5, buoyancy * 0.8);
      close(partial.plot.rows[0][1], buoyancy);
      close(partial.plot.rows[1][1], buoyancy * 0.8);
      assert.equal(partial.solved, false);
    }
  }
});

test('力偶不能与平衡力混淆，杆上两个向下力的箭头及力臂按同一标尺绘制', () => {
  assert.match(model(33, {a: 5, b: 5, mode: 0}).explanation, /顺时针/);
  for (const {arm, f} of configurations(model(49).controls)) {
    const p = model(49, {f, arm}).plot;
    for (const width of [230, 320, 620]) {
      const svg = mechanicsPlot(p, width);
      const pivot = Number(svg.match(/<circle cx="([^"]+)"/)[1]);
      const [[, x1, y1], [, x2, y2]] = [...svg.matchAll(/<path d="M([\d.]+) ([\d.]+)l/g)];
      close((pivot - Number(x1)) / (Number(x2) - pivot), arm / 10);
      close((Number(y1) - 36) / (Number(y2) - 36), f / 6);
    }
    assert.equal(p.rows[0][1], arm * f);
    assert.equal(p.rows[1][1], 60);
  }
});
