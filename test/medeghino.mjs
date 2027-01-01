import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import * as T from 'three/webgpu';
import { Yard } from '../src/masonry.ts';
import { medeghino, casts, cast } from '../src/medeghino.ts';
import { aisleScreens } from '../src/pierVisibility.ts';
import { blocked } from '../src/navigation.ts';
import { views } from '../src/views.ts';

test('Medici profiles have individual head, torso and base sections, bounded UVs and actual depth', () => {
  const unique = new Set();
  for (const id of Object.keys(casts)) {
    const profile = casts[id];
    for (let i = 0; i < profile.length; i++) {
      const [y, l, r, d] = profile[i];
      assert.ok(l < r && d > 0 && (!i || y > profile[i - 1][0]));
    }
    const shape = cast(id);
    shape.computeBoundingBox();
    assert.ok(shape.boundingBox.max.z - shape.boundingBox.min.z > 22);
    unique.add(shape.getAttribute('position').array.join(','));
    for (const x of shape.getAttribute('uv').array) assert.ok(x >= 0 && x <= 1);
  }
  assert.equal(unique.size, 5);
  const scene = new T.Scene();
  const b = new Yard(
    {
      breccia: new T.MeshBasicMaterial(),
      patina: new T.MeshBasicMaterial(),
      allegorie: new T.MeshBasicMaterial(),
    },
    scene,
  );
  medeghino(b);
  b.flush();
  assert.equal(scene.children.length, 3);
  for (const mesh of scene.children) {
    for (const v of mesh.geometry.getAttribute('uv').array) assert.ok(v >= 0 && v <= 1);
    mesh.computeBoundingBox();
    assert.ok(mesh.boundingBox.min.x > 31.8 && mesh.boundingBox.max.x < 40.2);
    assert.ok(mesh.boundingBox.min.z > -82 && mesh.boundingBox.max.z < -79.75);
  }
  assert.equal(blocked(36, 81.4, 1.66), true);
  assert.equal(blocked(36, 83, 1.66), false);
  assert.equal(views.slice(142, 147).length, 5);
  for (const view of views.slice(142, 147)) assert.ok(!blocked(view.p[0], -view.p[2], view.p[1]));
});

test('Three independent camera fits keep the same controls before and after local corrections', async () => {
  const load = async (suffix) =>
    JSON.parse(await readFile('research/detail/alignment' + suffix + '.json', 'utf8'));
  const before = await load('-before');
  const after = await load('');
  assert.equal(after.length, 3);
  for (const [i, row] of after.entries()) {
    assert.deepEqual(row.pose, before[i].pose);
    assert.deepEqual(row.calibration, before[i].calibration);
    assert.deepEqual(
      row.holdout.map((x) => x.expected),
      before[i].holdout.map((x) => x.expected),
    );
    assert.ok(row.holdoutRms < before[i].holdoutRms);
    const mse =
      row.holdout.reduce((sum, r) => sum + r.residual[0] ** 2 + r.residual[1] ** 2, 0) /
      row.holdout.length;
    assert.ok(Math.abs(Math.sqrt(mse) - row.holdoutRms) < 1e-5);
  }
});

test('Opaque pier screen leaves tangent edges, full-height boxes and the reflected pavement visible', () => {
  const eye = new T.Vector3(0, 1.66, 0);
  const hide = aisleScreens([new T.Vector3(0, 0, -5)]);
  const target = new T.Box3(new T.Vector3(-0.65, 0.12, -11), new T.Vector3(0.65, 3, -10));
  assert.ok(hide(target, eye, false));
  assert.ok(!hide(target, eye, true));
  assert.ok(!hide(target.clone().translate(new T.Vector3(1.5, 0, 0)), eye, false));
  const raised = target.clone();
  raised.max.y = 53;
  assert.ok(!hide(raised, eye, false));
  eye.x = 5;
  assert.ok(!hide(target, eye, false));
});
