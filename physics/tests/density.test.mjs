import test from 'node:test';
import assert from 'node:assert/strict';
import { startDensity, densityStep, densityView, densityPlot } from '../density.js';
const set = (state, changes) => Object.entries(changes).reduce((s, [key, value]) =>
  densityStep(s, {type: 'set', key, value}), state);
const submit = (state, changes = {}) => densityStep(set(state, changes), {type: 'check'});
const begin = startDensity;
const paths = {
  25: [{rider: 0, trim: 2}, {weights: 25, rider: 2.4}, {weights: 65, rider: 3.6}, {answer: '41.2'}],
  26: [{a: 15, b: 60, answer: '2400'}],
  27: [{start: 40, bubble: 1, answer: '3'}, {method: 1, answer: '1.2'}],
  28: [{material: 1, cavity: 30, answer: '1.875'}],
  94: [{tare: 1, float: 1}, {adjust: 2, answer: '1.10'}]
};

test('全部五课十步都可操作，错误不得越步，完成后重置', () => {
  for (const [id, steps] of Object.entries(paths)) {
    const start = begin(Number(id));
    let state = start;
    for (const [index, settings] of steps.entries()) {
      assert.equal(state.index, index);
      assert.equal(state.done, false);
      const error = submit(state);
      assert.ok(error.feedback);
      assert.equal(error.history.length, index);
      const attempt = submit(error, settings);
      assert.equal(attempt.history.length, index + 1);
      assert.equal(attempt.feedback, '');
      assert.ok(attempt.history[index].record);
      assert.equal(state.history.length, index);
      state = attempt;
    }
    assert.ok(state.done);
    assert.equal(submit(state), state);
    assert.deepEqual(densityStep(state, {type: 'reset'}), start);
  }
});

test('天平游码未归零，假平衡不予通过。加载后锁定螺母，称量结果必须扣皮', () => {
  const initial = begin(25);
  const falseZero = submit(initial, {rider: 0.4, trim: 0});
  assert.equal(densityView(falseZero).chart.imbalance, 0);
  assert.match(falseZero.feedback, /游码没归零/);
  let empty = submit(falseZero, {rider: 0, trim: 2});
  assert.throws(() => set(empty, {trim: 2}), RangeError);
  assert.match(submit(empty, {weights: 25, rider: 2.2}).feedback, /左端/);
  assert.match(submit(empty, {weights: 25, rider: 2.6}).feedback, /右端/);
  let full = submit(empty, paths[25][1]);
  let net = submit(full, paths[25][2]);
  assert.equal(net.history[1].data, 27.4);
  assert.equal(net.history[2].data, 68.6);
  assert.match(submit(net, {answer: '68.6'}).feedback, /容器/);
  assert.ok(submit(net, {answer: '４１．２０'}).done);
});

test('质量与体积关系对所有样本成立，拒绝同一点重复与错误单位', () => {
  const state = begin(26);
  assert.match(submit(state, {answer: '2400'}).feedback, /体积要不同/);
  assert.match(submit(state, {a: 5, answer: '2.4'}).feedback, /1000/);
  for (let a = 5; a <= 60; a += 5) {
    for (let b = 5; b <= 60; b += 5) {
      const sample = set(state, {a, b});
      const {ma, mb} = densityView(sample).chart;
      assert.equal(ma / a, 2.4);
      assert.equal(mb / b, 2.4);
      assert.equal(submit(sample, {answer: '2400'}).done, a !== b);
    }
  }
});

test('排水过程不能用超量程或含气泡的读数，余液不能计入样品', () => {
  const state = begin(27);
  assert.match(submit(state, {answer: '3'}).feedback, /气泡/);
  assert.match(submit(state, {start: 80, bubble: 1, answer: '3'}).feedback, /100 mL/);
  for (let start = 20; start <= 70; start += 10) {
    const displaced = set(state, {start, bubble: 1});
    assert.deepEqual(densityView(displaced).chart.levels, [start, start + 22]);
    const second = submit(displaced, {answer: '3'});
    assert.match(submit(second, {answer: '1.2'}).feedback, /没倒出来/);
    for (let pour = 20; pour <= 50; pour += 2) {
      const poured = set(second, {pour, method: 1});
      const [, , [, residual]] = densityView(poured).rows;
      assert.ok(Math.abs((99 - parseFloat(residual)) / pour - 1.2) < 1e-8);
      assert.ok(submit(poured, {answer: '1.2'}).done);
    }
  }
});

test('支架的三重约束只有一个可行方案，平均密度不能填材料密度', () => {
  const feasible = [];
  for (const [material, rho] of [7.5, 2.5, 1.5].entries()) {
    for (let cavity = 0; cavity <= 60; cavity += 5) {
      const answer = rho * (120 - cavity) / 120;
      const state = submit(begin(28), {material, cavity, answer});
      if (state.done) feasible.push([material, cavity, answer]);
    }
  }
  assert.deepEqual(feasible, [[1, 30, 1.875]]);
  assert.match(submit(begin(28), {material: 1, cavity: 30, answer: '2.5'}).feedback, /材料密度/);
});

test('漂浮体被托住造成排液体积偏小，共用量筒读数偏大造成密度偏小', () => {
  const state = begin(94);
  const first = set(state, {tare: 1});
  assert.match(submit(first).feedback, /托架/);
  assert.equal(densityView(first).chart.bars[1][1], 1.25);
  const free = set(first, {float: 1});
  assert.deepEqual(densityView(free).chart.bars.map(row => row[1]), [1, 1]);
  const audit = submit(free);
  assert.equal(audit.done, false);
  assert.match(submit(audit, {answer: '1.1'}).feedback, /标准量/);
  assert.match(submit(audit, {adjust: 1, answer: '1.1'}).feedback, /放大/);
  const corrected = set(audit, {adjust: 2});
  assert.deepEqual(densityView(corrected).rows.map(row => row[1]), ['50.0 mL', '20.0 mL']);
  assert.equal(submit(corrected, {answer: '1.0'}).done, false);
  assert.ok(submit(corrected, {answer: '1.10'}).done);
});

test('拒绝错误编号、超量程、不在刻度上的数据及无效文字输入', () => {
  for (const id of [24, 29, 93, 95, '25']) assert.throws(() => begin(id), RangeError);
  for (const rider of [6, -0.2, 1.1, NaN, '0.2']) assert.throws(() => set(begin(25), {rider}), RangeError);
  for (const answer of ['', ' ', '2400kg', '2.4e3', '1/2', '<svg>', 'NaN', '0x960']) {
    const state = submit(begin(26), {a: 5, answer});
    assert.ok(!state.done);
    assert.match(state.feedback, /填写数字/);
  }
});

test('所有阶段覆盖窄屏和桌面，全部标量控制组合的图像都能生成', t => {
  let combinations = 0;
  for (const [id, path] of Object.entries(paths)) {
    let state = begin(Number(id));
    for (const solution of path) {
      const controls = densityView(state).controls;
      function explore(s, i) {
        const c = controls[i];
        if (!c) {
          const {chart} = densityView(s);
          for (const width of [230, 260, 390, 750]) {
            const svg = densityPlot(chart, width);
            assert.doesNotMatch(svg, /NaN|undefined|Infinity|height="-|width="-/);
            assert.match(svg, /role="img" aria-label="[^"]+"/);
            assert.ok(svg.includes(`viewBox="0 0 ${Math.min(580, width)} `));
          }
          combinations++;
          return;
        }
        if (c.key === 'answer') return explore(set(s, {answer: solution.answer}), i + 1);
        const count = Math.round((c.max - c.min) / c.step);
        for (let step = 0; step <= count; step++) {
          explore(set(s, {[c.key]: Number((c.min + step * c.step).toFixed(6))}), i + 1);
        }
      }
      explore(state, 0);
      state = submit(state, solution);
    }
  }
  t.diagnostic(`检查 ${combinations} 组实验控制量，每组 4 种宽度`);
});

test('每一档显示的实际砝码组合都能组成所选质量，包括 40 g 和 45 g', () => {
  const empty = submit(begin(25), {rider: 0, trim: 2});
  const weights = densityView(empty).controls.find(c => c.key === 'weights');
  for (let g = weights.min; g <= weights.max; g += weights.step) {
    const view = densityView(set(empty, {weights: g}));
    const parts = view.rows[0][1].match(/\d+/g)?.map(Number) ?? [];
    assert.equal(parts.reduce((sum, v) => sum + v, 0), g, '当前档位 ' + g + ' g');
    const available = [50, 20, 20, 10, 5];
    for (const part of parts) {
      const pos = available.indexOf(part);
      assert.notEqual(pos, -1, '砝码超过可用数量');
      available.splice(pos, 1);
    }
    assert.ok(view.note.includes(view.rows[1][1]), '指针解读须与横梁趋势一致');
  }
  assert.match(densityView(set(empty, {weights: 45})).rows[0][1], /20 \+ 20 \+ 5 g/);
  const balanced = densityView(set(empty, {weights: 25, rider: 2.4}));
  assert.match(balanced.note, /横梁已平衡/);
});

test('超量程液位高于末刻线，图上不伪读成 100 mL', () => {
  const state = set(begin(27), {start: 80, bubble: 1});
  const {chart} = densityView(state);
  assert.deepEqual(chart.levels, [80, 102]);
  const svg = densityPlot(chart, 260);
  assert.match(svg, /超量程/);
  const surface = Number(svg.match(/<rect x="[^"]+" y="([^"]+)"[^>]*fill="#b5e5e2"\/><line[^>]*stroke="#b84b22"/)?.[1]);
  assert.ok(surface < 211 - 1.7 * 100);
});
