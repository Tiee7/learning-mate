import test from 'node:test';
import assert from 'node:assert/strict';
import { grade } from '../labs.js';
import {
  optics, pinhole, reflected, refracted, mix, parallelHeight,
  lensImage, eyeModel, telescopeModel
} from '../optics.js';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);
const solve = (id, state, answer) => grade(optics[id - 15], state, answer).ok;
function diagram(id, state) {
  const task = optics[id - 15];
  const svg = task.draw(state);
  assert.doesNotMatch(svg, /undefined|NaN|Infinity/);
  const [, width, height] = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  for (const [, axis, value] of svg.matchAll(/\b(?:c)?([xy])[12]?="([^"]+)"/g)) {
    const n = Number(value);
    assert.ok(n >= 0 && n <= Number(axis === 'x' ? width : height), `EPP${id} ${axis} ${value} out of frame`);
  }
  return svg;
}

test('EPP015 · aperture controls geometric blur independently of magnification', () => {
  for (let screen = 10; screen <= 40; screen += 5) {
    for (let opening = 0; opening <= 5; opening++) {
      const state = { screen, opening };
      const { project, blur, factor } = pinhole(state);
      close(project(1, 0), -screen / 20);
      close(project(-1, 0), screen / 20);
      close(project(1, opening / 20) - project(1, -opening / 20), blur);
      assert.ok(solve(15, state, [String(factor)]));
      diagram(15, state);
    }
  }
});

test('EPP016 · reflection preserves the tangential component and reverses the normal one', () => {
  for (let surface = 10; surface <= 90; surface += 5) {
    const { start, end, surfaceAngle } = reflected(90 - surface);
    close(-start[0], end[0]);
    close(start[1], end[1]);
    close(Math.hypot(...start), 1);
    close(surfaceAngle, surface);
    assert.ok(solve(16, { surface }, [String(90 - surface)]));
    diagram(16, { surface });
  }
  assert.ok(!solve(16, { surface: 30 }, ['30']));
});

test('EPP017 · plane-mirror image is at the same perpendicular distance', () => {
  for (let object = 30; object <= 110; object += 5) {
    assert.ok(solve(17, { object, replica: object }, 'locate'));
    assert.ok(!solve(17, { object, replica: object > 30 ? object - 5 : 35 }, 'locate'));
    diagram(17, { object, replica: object });
  }
});

test('EPP018 · air–water refraction is reversible, TIR handled explicitly', () => {
  for (let angle = 0; angle <= 75; angle++) {
    const r = refracted({ source: 'air', angle });
    assert.ok(r <= angle);
    close(refracted({ source: 'water', angle: r }), angle);
    assert.ok(solve(18, { source: 'air', angle }, angle === 0 ? 'same' : 'toward'));
    assert.ok(solve(18, { source: 'water', angle }, angle === 0 ? 'same' : angle >= 49 ? 'none' : 'away'));
    diagram(18, { source: 'air', angle });
    diagram(18, { source: 'water', angle });
  }
  assert.equal(refracted({ source: 'water', angle: 49 }), null);
  assert.ok(refracted({ source: 'water', angle: 48 }) > 80);
});

test('EPP019 · linear color mixing, sRGB output and maximal additive colors', () => {
  assert.deepEqual(mix({ red: 100, green: 0, blue: 50 }), [255, 0, 188]);
  for (const [target, red, green, blue] of [
    ['white', 100, 100, 100], ['yellow', 100, 100, 0], ['cyan', 0, 100, 100], ['magenta', 100, 0, 100]
  ]) {
    assert.ok(solve(19, { target, red, green, blue }, 'compare'));
    assert.ok(!solve(19, { target, red: 50, green, blue }, 'compare'));
    diagram(19, { target, red, green, blue });
  }
});

test('EPP020 · parallel beams meet at the real or virtual focal plane', () => {
  for (const kind of ['convex', 'concave']) {
    for (let focus = 8; focus <= 16; focus++) {
      const distance = kind === 'convex' ? focus : -focus;
      close(parallelHeight({ kind, focus }, 17, distance), 0);
      close(parallelHeight({ kind, focus }, -8, distance), 0);
      assert.ok(solve(20, { kind, focus }, kind === 'convex' ? 'yes' : 'no'));
      diagram(20, { kind, focus });
    }
  }
});

test('EPP021–022 · lens equations, screen tolerance, focal singularity and accessible settings', () => {
  assert.ok(solve(21, { object: 30 }, 'camera'));
  assert.ok(solve(21, { object: 15 }, 'projector'));
  assert.ok(solve(21, { object: 5 }, 'loupe'));
  assert.equal(lensImage(20).scale, -1);
  assert.equal(lensImage(10).distance, null);
  assert.equal(lensImage(10).scale, null);
  for (let object = 5; object <= 40; object++) {
    const { distance, scale } = lensImage(object);
    if (object !== 10) {
      close(1 / object + 1 / distance, 0.1);
      close(scale, -distance / object);
    }
    assert.equal(solve(22, { object, screen: 5 }, 'none'), object <= 10);
    if (object > 10) {
      const nearest = Math.round(distance * 2) / 2;
      assert.ok(nearest >= 5 && nearest <= 110);
      assert.ok(solve(22, { object, screen: nearest }, 'ready'));
      assert.ok(!solve(22, { object, screen: 5 }, 'ready'));
    }
    for (const screen of [5, 35, 110]) diagram(22, { object, screen });
  }
});

test('EPP023 · only the appropriate correction makes both rays meet on the retinal plane', () => {
  for (const situation of ['far', 'near']) {
    for (const aid of ['none', 'convex', 'concave']) {
      const state = { situation, aid };
      const { focused, distance, eyeHeight, after } = eyeModel(state);
      const correct = situation === 'far' ? aid === 'concave' : aid === 'convex';
      assert.equal(focused, correct);
      assert.equal(solve(23, state, 'verify'), correct);
      if (correct) close(eyeHeight + after, 0);
      else assert.ok(situation === 'far' ? distance < 1 : distance > 1);
      diagram(23, state);
    }
  }
});

test('EPP024 · outgoing rays are parallel exactly at the sum of focal lengths', () => {
  for (let objective = 20; objective <= 40; objective += 5) {
    for (let ocular = 4; ocular <= 8; ocular++) {
      for (let length = 20; length <= 50; length++) {
        const state = { objective, ocular, length };
        const { slope, height } = telescopeModel(state);
        const correct = objective + ocular === length;
        if (correct) close(height, -ocular / objective);
        assert.equal(Math.abs(slope) < 1e-10, correct);
        assert.equal(solve(24, state, 'adjust'), correct);
        diagram(24, state);
      }
    }
  }
});

test('all optical experiments expose at least one physical control and an answer action', () => {
  assert.equal(optics.length, 10);
  for (const task of optics) {
    assert.ok(task.ask(task.initial).trim().length > 3);
    assert.ok(task.controls(task.initial).length > 0);
    assert.ok(task.fields?.(task.initial) || task.choices?.(task.initial));
  }
});

test('EPP016 · each arc ends at the normal, rather than spanning both angles', () => {
  for (let surface=10; surface<=90; surface+=5) {
    const svg=diagram(16,{surface});
    const arcs=[...svg.matchAll(/<path class="op-arc" d="([^"]+)"/g)];
    assert.equal(arcs.length, surface===90 ? 0 : 2);
    if (surface!==90) {
      assert.match(arcs[0][1],/160 119$/);
      assert.match(arcs[1][1],/^M 160 108 /);
    }
  }
});

test('EPP022 · actual light stops at an opaque screen and predicted paths continue dashed', () => {
  for (const object of [5, 10, 11, 15, 20, 30, 40]) {
    const svg = diagram(22, {object,screen:5});
    const screenX=Number(svg.match(/<line class="op-screen" x1="([^"]+)"/)[1]);
    const rays=[...svg.matchAll(/<line class="plab-orange" x1="160" y1="[^"]+" x2="([^"]+)"/g)];
    assert.equal(rays.length,2);
    for (const ray of rays) close(+ray[1],screenX);
    const continuations=[...svg.matchAll(/<line class="plab-dash" x1="([^"]+)" y1="[^"]+" x2="([^"]+)"/g)]
      .filter(m=>Math.abs(+m[1]-screenX)<1e-9 && Number(m[2])>screenX);
    assert.equal(continuations.length,2);
  }
});

test('EPP018 · virtual position is above the object only for rays leaving water obliquely', () => {
  for (let angle=0;angle<=75;angle++) {
    const svg=diagram(18,{source:'water',angle});
    const ring=svg.match(/<circle class="op-ring" cx="([^"]+)" cy="([^"]+)"/);
    assert.equal(!!ring, angle>0 && angle<49);
    if(ring) {
      const object=svg.match(/<circle class="plab-teal" cx="([^"]+)" cy="([^"]+)"/);
      close(+ring[1],+object[1]);
      assert.ok(+ring[2]>100 && +ring[2]<+object[2]);
    }
    assert.doesNotMatch(diagram(18,{source:'air',angle}),/op-ring/);
  }
});
