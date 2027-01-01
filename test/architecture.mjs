import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from 'three/webgpu';
import { Yard } from '../src/masonry.ts';
import { interior, pillars } from '../src/interior.ts';
import { crownTop, crownFoot } from '../src/niches.ts';
import { order, heights } from '../src/rooftop.ts';
import { mapped } from '../src/spires.ts';
import { visibility, throughOpening } from '../src/visibility.ts';
import { eastGlass, easternBay, galleryTop, roseCentre } from '../src/apse.ts';
import { floor } from '../src/navigation.ts';
import { hood } from '../src/portal.ts';

test('Eight field positions per pier and both arms of the crossing carry separate vaults', () => {
  const yard = new Yard({}, {});
  interior(yard);
  const byPaint = (kind) =>
    Array.from(yard.batches.values())
      .filter((b) => b.paint === kind)
      .flatMap((b) => b.matrices);
  const niches = byPaint('niche');
  assert.equal(crownTop, 24);
  assert.equal(crownFoot, 18);
  assert.equal(niches.length, 8 * 52);
  for (const [x, , z] of pillars) {
    const matches = niches.filter(({ elements: m }) => Math.hypot(m[12] - x, m[14] - z) < 1.95);
    assert.equal(matches.length, 8);
    assert.equal(new Set(matches.map(({ elements: m }) => [m[12], m[14]].join(','))).size, 8);
    for (const { elements: m } of matches) assert.ok(m[13] >= crownFoot && m[13] + 3.925 < crownTop);
  }
  for (const x of [-33.6, -24, -14.4, 14.4, 24, 33.6]) {
    const matches = byPaint('vault').filter(
      ({ elements: m }) => Math.hypot(m[12] - x, m[13] - 31.2, m[14] + 97.6) < 0.001,
    );
    assert.equal(matches.length, 1);
  }
});

test('Both pairs on the west end are on the same plane and have unique catalogue entries', () => {
  const west = order.slice(3, 7).map((id) => mapped.find((s) => s.id === id));
  assert.equal(new Set(west.map((v) => v.d)).size, 1);
  assert.equal(new Set(order).size, heights.length);
  assert.ok(west.every((v, i) => i === 0 || v.x < west[i - 1].x));
});

test('Frustum rejection keeps the original matrices, bounding sphere and material', () => {
  const m = new T.InstancedMesh(new T.SphereGeometry(0.17, 32, 16), new T.MeshBasicMaterial(), 2);
  m.userData.zone = 'nave';
  m.matrixWorldAutoUpdate = false;
  m.setMatrixAt(0, new T.Matrix4().makeTranslation(-6, 0, -3));
  m.setMatrixAt(1, new T.Matrix4().makeTranslation(6, 0, -3));
  m.computeBoundingSphere();
  const original = m.instanceMatrix.array.slice();
  const bounds = m.boundingSphere.clone();
  const cam = new T.PerspectiveCamera(47, 1, 0.1, 200);
  function testView(x) {
    cam.position.x = x;
    cam.updateMatrixWorld();
    const frustum = new T.Frustum().setFromProjectionMatrix(
      cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse),
    );
    return m.intersectsFrustum(frustum);
  }
  assert.ok(testView(0));
  const material = m.material;
  const apply = visibility([m]);
  apply(true);
  assert.ok(!testView(0));
  assert.ok(testView(6));
  assert.ok(testView(-6));
  apply(false);
  assert.deepEqual(m.instanceMatrix.array, original);
  assert.ok(m.boundingSphere.equals(bounds));
  assert.equal(m.material, material);
});

test('Projection diagnostics keep the five photographs and all 42 checkpoints', async () => {
  const data = JSON.parse(await readFile('research/architecture/landmarks.json', 'utf8'));
  assert.equal(data.length, 5);
  assert.equal(data.flatMap((r) => r.marks).length, 42);
  for (const r of data)
    for (const m of r.marks) {
      for (const point of [m.photo, m.before, m.after]) assert.ok(point.every(Number.isFinite));
      assert.ok(
        Math.abs(
          (Math.hypot(m.photo[0] - m.after[0], m.photo[1] - m.after[1]) / r.w) * 100 - m.errors[2],
        ) < 0.00051,
      );
    }
});

test('The east light shares one centre, has twelve subdivisions and no overlapping duplicate panes', () => {
  const yard = new Yard({}, {});
  eastGlass(yard);
  const byPaint = (name) =>
    Array.from(yard.batches.values())
      .filter((b) => b.paint === name)
      .flatMap((b) => b.matrices);
  assert.equal(byPaint('sole').length, 1);
  assert.equal(byPaint('panes').length, 1);
  assert.equal(byPaint('lead').length, 11);
  assert.equal(byPaint('sole')[0].elements[13], roseCentre);
  easternBay(yard, 16.5, 0);
  const outside = byPaint('trim').filter(
    (m) => Math.abs(m.elements[13] - roseCentre) < 0.0001 && m.elements[14] > 0 && m.elements[0] > 4,
  );
  assert.equal(outside.length, 1);
  for (const id of [37, 38, 39, 40, 71, 72, 73, 74])
    assert.equal(mapped.find((s) => s.id === id).base, galleryTop);
  assert.ok(floor(0, 151, 40) < floor(0, 141, 40));
  assert.equal(floor(0, 151, 40), 32.12);
  assert.equal(floor(0, 111, 2), 1.56);
});

test('Aperture rejection preserves direct and reflected rays at the edges and on the stairs', () => {
  const V = T.Vector3;
  const roof = new T.Box3(new V(-27.65, 30.49, -50.76), new V(-24.91, 31.36, -45.49));
  const stair = new T.Box3(new V(7.75, -0.51, -12.83), new V(10.3, 0.31, -2.75));
  const tiny = new V(0.04, 0.04, 0.04);
  for (const [gap, up] of [
    [roof, true],
    [stair, false],
  ]) {
    for (const eye of [new V(0, 1.66, -11), new V(14.4, 1.66, -5), new V(-24.66, 22.9, -48)]) {
      for (const reflected of up ? [false, true] : [false]) {
        const origin = eye.clone();
        if (reflected) origin.y *= -1;
        for (const x of [gap.min.x, gap.max.x]) {
          for (const z of [gap.min.z, gap.max.z]) {
            for (const step of [1, 1.01, 1.2, 2.4, 3.9]) {
              const point = origin.clone().lerp(new V(x, up ? gap.min.y : 0, z), step);
              assert.ok(throughOpening(new T.Box3().setFromCenterAndSize(point, tiny), gap, eye, up));
            }
          }
        }
      }
    }
  }
  const occluded = new T.Box3(new V(-10, 38, -37), new V(-9, 44, -35));
  assert.equal(throughOpening(occluded, roof, new V(0, 1.66, -11), true), false);
});

test('The apse section keeps the four pose constraints separate from seven comparisons', async () => {
  const s = JSON.parse(await readFile('research/architecture/section.json', 'utf8'));
  assert.equal(s.controls.length, 4);
  assert.equal(s.marks.length, 7);
  for (const m of s.marks) {
    for (const [i, p] of [m.before, m.after].entries()) {
      assert.ok(Math.abs(Math.hypot(p[0] - m.photo[0], p[1] - m.photo[1]) - m.errors[i]) < 0.001);
    }
  }
});

test('The hood of the west door has four continuous mouldings, with matching profile seams', () => {
  const b = new Yard({}, {});
  hood(b);
  const bands = Array.from(b.batches.values(), (batch) => batch.geo.getAttribute('position'));
  assert.equal(bands.length, 4);
  for (const [i, g] of bands.entries()) {
    assert.equal(g.count, 73 * 5);
    assert.ok(g.getY(36) > g.getY(0) + 1.7);
    assert.ok(Math.abs(g.getY(0) - g.getY(72)) < 0.0001);
    if (i) {
      for (let x = 0; x < 73; x += 1) {
        const a = new T.Vector3().fromBufferAttribute(g, 4 * 73 + x);
        const z = new T.Vector3().fromBufferAttribute(bands[i - 1], x);
        assert.ok(a.distanceTo(z) < 0.0001);
      }
    }
  }
});
