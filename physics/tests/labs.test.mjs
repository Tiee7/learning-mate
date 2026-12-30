import test from 'node:test';
import assert from 'node:assert/strict';
import { measure, positions, journey, crossing, burst, echo, vibration, experiments, grade } from '../labs.js';

function close(actual, expected, eps = 1e-9) {
  assert.ok(Math.abs(actual - expected) < eps, `${actual} ≠ ${expected}`);
}
const evaluate = (id, answer, changes = {}) => {
  const task = experiments[id - 1];
  return grade(task, { ...task.initial, ...changes }, answer);
};

test('EPP001 · shifting a card changes both readings equally, independently of the clock', () => {
  for (const width of [563, 346, 470]) {
    for (let start = 50; start <= 220; start += 10) {
      const { right, left, length, elapsed } = measure({ start, width, before: 72, after: 97 });
      close(right - left, width / 100);
      assert.ok(left >= 0.5 && right <= 8);
      assert.equal(elapsed, 2.5);
      assert.ok(evaluate(1, [length.toFixed(2), '2.5'], { start, width }).ok);
    }
  }
  assert.ok(evaluate(1, ['5.65', '2.5']).ok);
  assert.ok(!evaluate(1, ['5.66', '2.5']).ok);
  assert.ok(!evaluate(1, ['6.83', '2.5']).ok);
  assert.ok(!evaluate(1, ['4.7', '2.5'], { width: 470 }).ok);
  assert.ok(!evaluate(1, ['5.63', '2.50']).ok);
  assert.ok(evaluate(1, ['4.70', '0.5'], { width: 470, before: 85, after: 90 }).ok);
});

test('EPP002 · changing frames preserves signed separation, swaps the fixed object', () => {
  for (const direction of [1, -1]) {
    for (const t of [0, 0.2, 12, 30]) {
      const a = positions({ frame: 'ground', direction, t });
      const b = positions({ frame: 'belt', direction, t });
      close(a.sign, 0);
      close(b.tag, 0);
      close(a.tag - a.sign, b.tag - b.sign);
      close(a.tag, direction * 0.5 * t);
    }
  }
  assert.ok(evaluate(2, 'west', { frame: 'belt' }).ok);
  assert.ok(evaluate(2, 'west', { direction: -1 }).ok);
  assert.ok(!evaluate(2, 'still').ok);
});

test('EPP003 · horizontal segment counts towards total time, units change speed only', () => {
  for (let rest = 0; rest <= 10; rest++) {
    const run = (t, unit = 'm/s') => journey({ t, rest, unit });
    assert.equal(run(0).distance, 0);
    assert.equal(run(10).distance, 30);
    assert.equal(run(10 + rest / 2).distance, 30);
    assert.equal(run(10 + rest).distance, 30);
    assert.equal(run(15 + rest).distance, 60);
    close(run(0).speed, 60 / (15 + rest));
    close(run(0, 'km/h').speed, 216 / (15 + rest));
    assert.ok(evaluate(3, [(216 / (15 + rest)).toFixed(1)], { rest, unit: 'km/h' }).ok);
  }
  assert.ok(evaluate(3, ['3.0']).ok);
  assert.ok(!evaluate(3, ['4.0']).ok);
  assert.ok(!evaluate(3, ['4.5']).ok);
});

test('EPP004 · at B, rear reaches 80 cm after the front, with clock rounded before division', () => {
  for (const track of ['flat', 'slope']) {
    const at = (t, stop = 'front') => crossing({ t, track, stop });
    close(at(0).front, 0);
    close(at(2).front, 0.8);
    const { tailEvent, speed, duration } = at(0, 'rear');
    close(at(tailEvent).rear, 0.8);
    close(at(tailEvent).front, 1);
    assert.ok(speed < at(0).speed);
    assert.equal(duration, track === 'flat' ? 2.5 : 2.32);
    assert.ok(evaluate(4, ['0.400'], { track, stop: 'front' }).ok);
  }
  assert.ok(evaluate(4, ['0.320']).ok);
  assert.ok(evaluate(4, ['0.345'], { track: 'slope' }).ok);
  assert.ok(!evaluate(4, ['0.400']).ok);
});

test('EPP005 · delayed pulse, zero displacement at rigid boundary, no signal in vacuum', () => {
  assert.equal(burst(0.09), 0);
  const active = t => echo({ delay: 60, medium: 'air', t });
  assert.equal(active(0).distance, 102);
  close(active(0.3).leadingEdge, 102);
  close(active(0.55).leadingEdge, 17);
  close(active(0.6).leadingEdge, 0);
  close(active(0.1).displacement(51), 0);
  assert.ok(Math.abs(active(0.18).displacement(51)) > 0.1);
  assert.ok(Math.abs(active(0.48).displacement(51)) > 0.1);
  for (let t = 0; t < 0.6; t += 0.002) {
    close(active(t).displacement(102), 0);
    const vacuum = echo({ delay: 60, medium: 'vacuum', t });
    assert.equal(vacuum.distance, null);
    assert.equal(vacuum.leadingEdge, null);
    assert.equal(vacuum.displacement(51), 0);
  }
  for (let delay = 40; delay <= 80; delay += 5) {
    assert.ok(evaluate(5, [String(delay * 1.7)], { delay }).ok);
  }
  assert.ok(!evaluate(5, ['204']).ok);
  assert.ok(evaluate(5, 'no', { medium: 'vacuum' }).ok);
});

test('EPP006 · blended tone preserves the target peak and period', () => {
  for (const shape of ['pure', 'blend']) {
    for (const cycles of [1, 2, 3, 4, 5]) {
      for (const amplitude of [5, 10, 15]) {
        const value = t => vibration({ cycles, amplitude, shape }, t);
        const period = 10 / cycles;
        close(value(0.062), value(0.062 + period));
        const peak = Math.max(...Array.from({ length: 1000 }, (_, i) => value(period * i / 1000)));
        close(peak, amplitude / 10, 0.00002);
        assert.ok(evaluate(6, [String(100 * cycles)], { shape, cycles, amplitude }).ok);
      }
    }
  }
});

test('all six experiments produce finite SVG at boundary times, with instructions and units', () => {
  assert.equal(experiments.length, 6);
  for (const task of experiments) {
    const s = task.initial;
    for (const t of [0, s.t, task.clock?.(s).max]) {
      const svg = task.draw({ ...s, t });
      assert.match(svg, /<svg role="img" aria-label=".+"/);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
    }
    assert.ok(task.ask(s).trim());
    assert.ok(task.controls(s).length > 1);
  }
  assert.doesNotMatch(experiments[4].draw({ medium: 'vacuum', t: 0.01 }), /<circle/);
});

test('invalid numeric entries never count as correct', () => {
  for (const raw of ['', ' ', '.', 'Infinity', 'NaN', '-102', '1.02e2', '0x66', '102米']) {
    assert.equal(evaluate(5, [raw]).ok, false);
  }
});

test('EPP005 · enlarged air particles stay ordered between source and rigid wall during reflection', () => {
  const draw = experiments[4].draw;
  for (let delay = 40; delay <= 80; delay += 5) {
    // Probe every simulated millisecond while the incoming and reflected bursts overlap.
    const wallArrival = delay * 5;
    for (let ms = wallArrival; ms <= wallArrival + 80; ms++) {
      const svg = draw({ medium: 'air', delay, t: ms / 1000 });
      const dots = [...svg.matchAll(/<circle class="plab-teal" cx="([^"]+)"/g)].map(m => +m[1]);
      assert.equal(dots.length, 95);
      assert.ok(dots[0] > 24 && dots.at(-1) + 1.15 <= 296, `${delay} cs, t=${ms} ms`);
      assert.ok(dots.every((x, i) => !i || x > dots[i - 1]));
    }
  }
});

test('EPP001, EPP003 and EPP004 · displayed precision agrees with the usable instrument digits', () => {
  assert.ok(evaluate(1, ['5.61', '2.5']).ok);
  assert.ok(!evaluate(1, ['5.60', '2.5']).ok);
  for (let rest = 0; rest <= 10; rest++) {
    for (const [unit, numerator] of [['m/s', 60], ['km/h', 216]]) {
      const answer = (Math.round(10 * numerator / (15 + rest)) / 10).toFixed(1);
      assert.ok(evaluate(3, [answer], { rest, unit }).ok);
    }
  }
  const [,,tail] = experiments[3].clock({ track:'slope', stop:'rear', t:0 }).stops;
  const atGate = { track:'slope', stop:'rear', t:tail[1] };
  const stopReading = experiments[3].read(atGate);
  assert.match(stopReading, /停表读数<\/dt><dd>3\.52 s/);
  close(crossing(atGate).rear,0.8);
  assert.ok(evaluate(4, [(0.8/(3.52-1.20)).toFixed(3)], atGate).ok);
});
