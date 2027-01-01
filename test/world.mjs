import { test } from 'node:test';
import { tower } from '../src/scala.ts';
import assert from 'node:assert/strict';
import { Yard } from '../src/masonry.ts';
import { openAngle } from '../src/portal.ts';
import { mapped, spireView } from '../src/spires.ts';
import { views } from '../src/views.ts';
import { interior, pillars } from '../src/interior.ts';
import { exterior, cross } from '../src/exterior.ts';
import { levels } from '../src/levels.ts';
import { west } from '../src/west.ts';
import { instant } from '../src/light.ts';
import { blocked, floor } from '../src/navigation.ts';
const yard = new Yard({}, {});
interior(yard);
west(yard, new Uint8ClampedArray(384 * 160 * 4));
exterior(yard);
levels(yard);
test('Separate controls for 52 piers, 4 enlarged at the crossing', () => {
  assert.equal(pillars.length, 52);
  assert.equal(new Set(pillars.map((p) => p.join(','))).size, 52);
  const crossing = pillars.filter((p) => p[1] === 2.95 / 2);
  assert.equal(crossing.length, 4);
  for (const [x, , z] of crossing) {
    assert.equal(Math.abs(x), 9.6);
    assert.ok(Math.abs(Math.abs(z + cross) - 9.6) < 0.001);
  }
});
test('Catalogue marker identities, sources, clear and distinct locations', () => {
  assert.equal(new Set(mapped.map((s) => s.id)).size, 115);
  assert.equal(new Set(mapped.map((s) => [s.x, s.d].join())).size, 115);
  for (const s of mapped) {
    assert.ok(s.title && s.source.startsWith('https://www.duomomilano.it/spire/'));
    const v = spireView(s);
    assert.ok(v.p.every(Number.isFinite) && v.target.every(Number.isFinite));
  }
});
test('135 separate spire studies, small canopy ornaments excluded', () => {
  assert.equal(yard.spires.length, 135);
  assert.equal(new Set(yard.spires.map((p) => p.join(','))).size, 135);
  assert.ok(yard.spires.every((p) => p.every(Number.isFinite)));
});
test('Finite, non-degenerate mesh transforms and vertices', () => {
  for (const { geo, matrices } of yard.batches.values()) {
    assert.ok(
      matrices.every((m) => Number.isFinite(m.determinant()) && Math.abs(m.determinant()) > 1e-12),
    );
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
  }
});
test('At least 100 unique views with valid optical directions', () => {
  assert.ok(views.length >= 100);
  assert.equal(new Set(views.map((v) => v.name)).size, views.length);
  for (const v of views) {
    assert.ok(Math.hypot(...v.p.map((x, i) => x - v.target[i])) > 0.1);
    assert.ok(v.mm >= 14);
  }
});
test('Italian winter and summer civil time', () => {
  assert.equal(instant('2026-01-02', 12).toISOString(), '2026-01-02T11:00:00.000Z');
  assert.equal(instant('2026-06-02', 12).toISOString(), '2026-06-02T10:00:00.000Z');
  assert.equal(instant('2026-06-02', 0.5).toISOString(), '2026-06-01T22:30:00.000Z');
});
test('Central portal clears the visitor before the threshold and closes in the plaza', () => {
  assert.equal(openAngle(0, 1.6, 6.1), 0);
  for (const z of [-2, 0, 2]) assert.ok(openAngle(0.96, 1.6, z) > 1.45);
  assert.equal(openAngle(0, 11, 1), 0);
});
test('West door, walls, piers, seating', () => {
  assert.ok(!blocked(0, 0, 0));
  assert.ok(blocked(-7, 0, 0));
  assert.ok(blocked(9.6, 11.2, 0));
  assert.ok(blocked(4, 32, 0));
  assert.ok(blocked(29, 27, 0));
});
function traverse(path, start) {
  let y = start;
  for (let j = 1; j < path.length; j += 1) {
    const [a, b] = path[j - 1];
    const [u, v] = path[j];
    const steps = Math.ceil(Math.hypot(a - u, b - v) / 0.06);
    for (let i = 1; i <= steps; i += 1) {
      const x = a + ((u - a) * i) / steps,
        d = b + ((v - b) * i) / steps;
      const f = floor(x, d, y);
      assert.ok(!blocked(x, d, f) && Math.abs(f - y) <= 0.54, JSON.stringify({ x, d, y, f }));
      y = f;
    }
  }
  return y;
}
const entry = [
  [0, -75],
  [0, 4],
];
const routes = [
  ['nave', [...entry, [0, 92]], 0],
  ['roof', [...entry, [-23.8,4],[-23.8,tower.d], ...Array.from({length:385},(_,i)=>[tower.x+1.07*Math.cos(i*Math.PI/24),tower.d+1.07*Math.sin(i*Math.PI/24)]),[-23.8,tower.d],[-23.8,6.4],[0,6.4], [0, 10]], 47.72],
  [
    'baptistery',
    [
      [0, 2.52],
      [9, 2.52],
      [9, 12.68],
      [0, 12.68],
      [0, -4],
    ],
    -4.41,
  ],
  [
    'crypt',
    [
      [0, 95],
      [-13, 95],
      [-13, 109.4],
      [0, 109.4],
      [0, 120],
    ],
    -5.1,
  ],
];
routes.forEach(([name, path, h]) =>
  test('Two-way passage through ' + name, () => {
    const start = name === 'nave' || name === 'roof' ? -0.9 : 0;
    assert.ok(Math.abs(traverse(path, start) - h) < 0.001);
    assert.ok(Math.abs(traverse([...path].reverse(), h) - start) < 0.001);
  }),
);

test('Twenty separately compressed profiles, both resolutions decode to metric surfaces', async () => {
  const { readFile } = await import('node:fs/promises');
  const { decodeFigure } = await import('../src/figureMesh.ts');
  const profiles = new Set();
  for (let i = 0; i < 20; i += 1) {
    let n = 0;
    for (const resolution of [42, 142]) {
      const data = await readFile('public/statues/roof-' + i + '-' + resolution + '.bin');
      const g = await decodeFigure(
        data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      );
      assert.ok(g.index.count > n);
      assert.ok(g.index.array.every((k) => k < g.attributes.position.count));
      assert.ok(g.attributes.normal.array.every(Number.isFinite));
      g.computeBoundingBox();
      assert.ok(Math.abs(g.boundingBox.max.y - 1) < 1e-4);
      n = g.index.count;
      if (resolution === 142) profiles.add(data.toString('base64'));
      g.dispose();
    }
  }
  assert.equal(profiles.size, 20);
});
test('Selected resection camera centres are on the expected side of the entrance', async () => {
  const { registration } = await import('../src/registration.ts');
  for (const r of registration) {
    assert.equal(Math.sign(r.z), ['Door', 'facade'].includes(r.file) ? 1 : -1);
    assert.ok(r.rms > 0 && Number.isFinite(r.rms));
  }
});
