import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import * as T from 'three/webgpu';
import sharp from 'sharp';
import { focusCapitals } from '../src/niches.ts';
import { pose } from '../src/people.ts';
import { route } from '../src/itinerary.ts';
import { visitorBody, readPeople } from '../src/visitorMesh.ts';
import { capitalHeads } from '../src/stonePortrait.ts';
import { visage } from '../src/effigies.ts';
import { studies } from '../src/attitudes.ts';
import { Yard } from '../src/masonry.ts';
import { interior } from '../src/interior.ts';
import { screened } from '../src/pierVisibility.ts';

const json = async (path) => JSON.parse(await readFile(path, 'utf8'));
const data = await Promise.all(
  ['people', 'visages', 'portraitShade'].map(async (name) => {
    const raw = await readFile('public/visitors/' + name + '.bin');
    return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  }),
);
const forms = readPeople(...data);

function geometryKey(geo) {
  const positions = geo.getAttribute('position').array;
  assert.ok(positions.every(Number.isFinite));
  return createHash('sha256').update(positions).digest('hex');
}
test('52 capitals each preserve eight different figures after merging', async () => {
  const scene = new T.Scene();
  const yard = new Yard({}, scene);
  yard.heads = capitalHeads(forms, await json('public/visitors/capital-indices.json'));
  interior(yard);
  const models = new Set();
  const sockets = new Set();
  for (const [key, { geo, paint }] of yard.batches) {
    if (paint !== 'niche') yard.batches.delete(key);
    else {
      models.add(geometryKey(geo));
      sockets.add(geo.userData.pier + '/' + geo.userData.slot);
    }
  }
  assert.equal(models.size, 416);
  assert.equal(sockets.size, 416);
  yard.flush();
  assert.equal(scene.children.length, 52);
  const focus = focusCapitals(scene.children, forms);
  const pier = scene.children[0];
  const plain = pier.geometry;
  const centre = plain.userData.range.centre;
  const floor = centre.clone().setY(1.65);
  focus(floor);
  assert.equal(pier.geometry, plain);
  focus(centre);
  const detail = pier.geometry;
  assert.ok(detail.index.count > plain.index.count * 2);
  assert.ok(detail.attributes.position.array.every(Number.isFinite));
  let disposals = 0;
  detail.addEventListener('dispose', () => {
    disposals += 1;
  });
  focus(centre.clone().add(new T.Vector3(11, 0, 0)));
  assert.equal(pier.geometry, detail);
  focus(floor);
  assert.equal(pier.geometry, plain);
  assert.equal(disposals, 1);
  for (const { geometry } of scene.children) {
    const { boxes, offsets, size } = geometry.userData.range;
    assert.equal(boxes.length, 8);
    assert.equal(offsets.length, 9);
    assert.equal(offsets[0], 0);
    assert.equal(offsets[8], geometry.index.count);
    assert.equal(size, geometry.index.count);
    for (let i = 0; i < 8; i += 1) {
      assert.ok(offsets[i] < offsets[i + 1]);
      assert.ok(!boxes[i].isEmpty());
    }
  }
});
test('The 96 spire portraits have distinct local face geometry', () => {
  const models = Object.keys(studies)
    .map(Number)
    .map((id) => geometryKey(visage(forms[id % 6], id)));
  assert.equal(new Set(models).size, 96);
});
test('Pier occlusion keeps the silhouette, adjacent figures, high views and openings', () => {
  const centre = new T.Vector3();
  const eye = new T.Vector3(0, 1.66, 10);
  const back = new T.Box3(new T.Vector3(-0.3, 19, -2.1), new T.Vector3(0.3, 22, -1.5));
  assert.ok(screened(back, centre, eye));
  assert.ok(!screened(back.clone().expandByScalar(1.3), centre, eye));
  assert.ok(!screened(back.clone().translate(new T.Vector3(0, 0, 4)), centre, eye));
  assert.ok(!screened(back.clone().translate(new T.Vector3(0, 10, 0)), centre, eye));
  assert.ok(!screened(back, centre, new T.Vector3(0, 25, 10)));
  assert.ok(!screened(back, centre, new T.Vector3(0, 16, 1.8)));
});
test('Each sampled slab and contour can be traced to its licensed source', async () => {
  const sources = new Set((await json('references/sources.json')).map((s) => s.file));
  const { traces } = await json('research/fidelity/saints.json');
  assert.equal(traces.length, 11);
  for (const [name] of traces) assert.ok(sources.has(name));
  const { cuts, additional, file, aisle } = await json('research/detail/stone.json');
  assert.ok(sources.has(aisle[0]));
  assert.ok(sources.has(file));
  for (const [name] of additional) assert.ok(sources.has(name));
  assert.equal(cuts.length + additional.flatMap(([, parts]) => parts).length + aisle[2].length, 64);
  const { width, height } = await sharp('public/assets/ashlar.webp').metadata();
  assert.deepEqual([width, height], [3072, 1536]);
});

test('All 24 visitors retain skin, separate eye highlights and an animated gaze without shifting face UVs', () => {
  const material = new T.MeshStandardMaterial();
  for (let id = 0; id < 24; id += 1) {
    const body = visitorBody(id, forms[id % 6], material);
    const { geometry } = body;
    const { response, uv, position } = geometry.attributes;
    assert.equal(position.count, response.count);
    assert.equal(uv.count, response.count);
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(uv.array.every(Number.isFinite));
    const eyes = geometry.userData.eyes;
    assert.ok(eyes.length > 100);
    const saved = uv.array.slice();
    pose(body, id, 1.7, route(id, 1.7), true);
    assert.ok(eyes.some(([i]) => uv.getX(i) !== saved[2 * i]));
    for (let i = 0; i < uv.count; i += 1)
      if (response.getX(i) === 1) {
        assert.equal(uv.getX(i), saved[i * 2]);
        assert.equal(uv.getY(i), saved[i * 2 + 1]);
      }
    geometry.dispose();
    body.skeleton.dispose();
  }
  material.dispose();
});
