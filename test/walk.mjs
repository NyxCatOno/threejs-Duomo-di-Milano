import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera } from 'three/webgpu';
import { blocked, controls, floor } from '../src/navigation.ts';
import { prepare, cityBlocked } from '../src/streets.ts';
import { views } from '../src/views.ts';
import { eye } from '../src/levels.ts';

const data = JSON.parse(readFileSync('public/milano.json', 'utf8'));
prepare(data.buildings);
globalThis.window = { matchMedia: () => ({ matches: false }), addEventListener: () => {} };
function start(id) {
  const nav = controls(new PerspectiveCamera(39, 1.6), {});
  nav.go(views[id - 1]);
  return nav;
}
test('At walking height the Galleria connects the piazza to the central dome', () => {
  for (let x = -7; x > -242; x -= 0.12) assert.ok(!blocked(x, -49, -0.9), String(x));
  for (let z = 5; z < 93; z += 0.12) assert.ok(!blocked(-157, -z, -0.9), String(z));
  assert.ok(cityBlocked(-91, 41.9));
  assert.ok(cityBlocked(-65, 66));
  assert.ok(cityBlocked(71, 27));
  assert.ok(cityBlocked(0.61, 107.46));
  assert.ok(cityBlocked(1, -184));
  assert.ok(!cityBlocked(1, -167));
});
test('Walking presets are on an accessible floor', () => {
  for (const n of [1, 2, 3, 4, 7, 9, 81, 91, 92, 93, 94, 101, 102, 103, 104, 105])
    assert.ok(start(n).walking, String(n));
});
test('Every advertised guided route climbs the steps and ends in the nave without jumping', () => {
  for (const id of [1, 2, 7, 9, 91, 93]) {
    const nav = start(id);
    assert.ok(nav.enter());
    const p = nav.position;
    for (let i = 0; i < 3700 && nav.touring; i += 1) {
      const old = p.clone();
      nav.step([0.016, 0.024, 0.045, 0.076][i % 4]);
      assert.ok(p.distanceTo(old) < 0.224);
      assert.ok(Math.abs(p.y - eye - floor(p.x, -p.z, p.y - eye)) < 0.026);
    }
    assert.ok(!nav.touring);
    assert.ok(Math.abs(p.x) < 0.05 && Math.abs(p.z + 12) < 0.22, id + ' at ' + p.toArray());
  }
});
test('Manual steering cancels the guide and stays on the floor facing upward', () => {
  const nav = start(7);
  nav.enter();
  nav.keys.add('KeyW');
  nav.keys.add('ShiftLeft');
  for (let i = 0; i < 162; i += 1) nav.step(0.05);
  assert.ok(!nav.touring && nav.position.z < -11 && Math.abs(nav.position.y - 1.66) < 0.026);
  nav.reset();
  nav.keys.add('KeyD');
  for (let i = 0; i < 150; i += 1) nav.step(0.05);
  assert.ok(nav.position.x < 2);
});
test('Walking-speed, flight and joystick share a consistent heading', () => {
  const nav = start(7);
  nav.stick.y = -1;
  for (let i = 0; i < 120; i += 1) nav.step(1 / 60);
  assert.ok(Math.abs(27 - nav.position.z - 3.28) < 0.05);
  nav.toggle();
  nav.keys.add('KeyE');
  nav.step(0.07);
  assert.ok(!nav.walking && nav.position.y > 1);
  assert.ok(nav.toggle() && Math.abs(nav.position.y - 0.76) < 1e-5);
});
test('Galleria tour finishes under the glass cupola', () => {
  const nav = start(101);
  assert.ok(nav.enter());
  for (let i = 0; i < 1250 && nav.touring; i += 1) nav.step(0.04);
  assert.ok(!nav.touring && Math.abs(nav.position.x + 157) < 0.21);
  assert.ok(Math.abs(nav.position.z - 49) < 0.02);
});
