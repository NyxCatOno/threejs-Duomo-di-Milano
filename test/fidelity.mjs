import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from 'three/webgpu';
import { route, stepAt } from '../src/itinerary.ts';
import { readPeople, visitorBody } from '../src/visitorMesh.ts';
import { pose } from '../src/people.ts';
import { heights } from '../src/heightmap.ts';
import { studies } from '../src/attitudes.ts';
import { mapped, spireView } from '../src/spires.ts';
import { order } from '../src/rooftop.ts';
import { effigies } from '../src/effigies.ts';
import { Yard } from '../src/masonry.ts';

test('Odd-width height fields preserve every red byte in texture order', () => {
  const data = Uint8ClampedArray.from({ length: 24 }, (_, i) => i);
  assert.deepEqual([...heights(data, 3, 2)], [12, 16, 20, 0, 4, 8]);
  assert.throws(() => heights(data, 5, 1));
});
const buffer = await readFile('public/visitors/people.bin');
const forms = readPeople(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
test('Each documented spire has one assigned treatment and a source', () => {
  const profiles = order.filter((id) => !studies[id]);
  const all = [...profiles, ...Object.keys(studies).map(Number), 39, 57, 135];
  assert.equal(profiles.length, 16);
  assert.equal(all.length, mapped.length);
  assert.deepEqual(new Set(all), new Set(mapped.map((s) => s.id)));
  assert.equal(studies[39], undefined);
  assert.equal(studies[5][5], 'banner');
  assert.equal(studies[6][5], 'flag');
  for (const s of mapped) {
    assert.match(s.source, /^https:\/\/www\.duomomilano\.it\//);
    if (!studies[s.id]) continue;
    const { target } = spireView(s);
    assert.ok(Math.abs(target[1] - s.base - s.h - 1) < 0.31);
  }
});
test('Sculpture batches use finite transforms and no mirrored ghost terminals', () => {
  const b = new Yard({}, new T.Scene());
  effigies(b, forms);
  let heads = 0;
  for (const [key, { geo, matrices }] of b.batches) {
    assert.match(key, /^spire-(east|west|north|south)\//);
    if (geo.index?.count > 19000) heads += matrices.length;
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    for (const m of matrices)
      assert.ok(Number.isFinite(m.determinant()) && Math.abs(m.determinant()) > 1e-12);
  }
  assert.equal(heads, 96);
});
test('24 pedestrians keep clear of steps and one another over 15 minutes', () => {
  let min = Infinity;
  const ids = Array.from({ length: 24 }, (_, i) => i);
  let last;
  const seen = new Set();
  for (let frame = 0; frame <= 4500; frame += 1) {
    const crowd = ids.map((i) => route(i, frame * 0.2));
    for (const [id, a] of crowd.entries()) {
      assert.ok(a.z > 8.4);
      if (a.observe > 0.95 && a.stride === 0) seen.add(id);
      for (let j = 0; j < id; j += 1)
        min = Math.min(min, (crowd[j].x - a.x) ** 2 + (crowd[j].z - a.z) ** 2);
      if (last) {
        const dx = a.x - last[id].x,
          dz = a.z - last[id].z;
        assert.ok(Math.hypot(dx, dz) <= 0.29);
        assert.ok(dx * Math.sin(a.heading) + dz * Math.cos(a.heading) > -1e-6);
      }
    }
    last = crowd;
  }
  assert.equal(seen.size, 24);
  assert.ok(min > 0.65 ** 2);
});
test('A planted foot is stationary in world space and the returning toe lifts', () => {
  for (const len of [1.208, 1.388]) {
    for (let frame = 0; frame <= 200; frame += 1) {
      const phase = frame / 200;
      const foot = stepAt(phase, 1, len, 0.889 - 0.038 * Math.cos(4 * Math.PI * phase));
      assert.ok(Object.values(foot).every(Number.isFinite));
      if (phase <= 0.5) {
        assert.equal(foot.lift, 0);
        assert.ok(Math.abs(foot.forward + len * phase - len * 0.25) < 1e-6);
        assert.ok(Math.abs(foot.hip + foot.bend + foot.ankle) < 1e-6);
      }
    }
    assert.ok(stepAt(0.75, 1, len, 0.889).lift > 0.99);
  }
});
test('All six skinned figures lean, swing opposite legs, look and blink independently', () => {
  assert.equal(forms.length, 6);
  for (const [id, form] of forms.entries()) {
    const person = visitorBody(id, form, new T.MeshStandardMaterial());
    const { skinIndex, skinWeight } = person.geometry.attributes;
    const { bones } = person.skeleton;
    assert.equal(bones.length, 31);
    assert.ok(skinIndex.array.every((i) => i < bones.length));
    for (let i = 0; i < skinWeight.count; i += 1)
      assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1) < 1e-5);
    const blinks = [],
      legs = [],
      gaze = [];
    for (let j = 0; j < 450; j += 1) {
      const time = j / 16,
        path = route(id, time);
      pose(person, id, time, path, true);
      blinks.push(bones[13].rotation.x);
      legs.push(bones[3].rotation.x - bones[8].rotation.x);
      gaze.push(bones[2].rotation.x);
      if (path.observe > 0.9) {
        pose(person, id, time, path, false);
        assert.ok(bones[2].rotation.x > -0.04);
      }
    }
    assert.ok(Math.max(...blinks) > 0.36 && Math.min(...gaze) < -0.2);
    assert.ok(Math.max(...legs) > 0.2 && Math.min(...legs) < -0.2);
  }
});
