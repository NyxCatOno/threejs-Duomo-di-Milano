import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getPosition } from 'suncalc';
import sharp from 'sharp';
import * as T from 'three/webgpu';
import { Yard } from '../src/masonry.ts';
import { aperture, diameter, northX, registers, solarImage } from '../src/meridian.ts';
import { instant } from '../src/light.ts';
import { tower } from '../src/scala.ts';
import { doorRelief, sacristies } from '../src/vestry.ts';
import { fields } from '../src/vestryAtlas.ts';
import { renderFrustum, trimInstances, visiblePrefix } from '../src/instanceVisibility.ts';
import { views } from '../src/views.ts';

function ray(day, hour) {
  const { azimuth, altitude } = getPosition(instant(day, hour), 45.4642, 9.1919);
  const az = T.MathUtils.degToRad(azimuth),
    alt = T.MathUtils.degToRad(altitude);
  return new T.Vector3(-Math.cos(az) * Math.cos(alt), Math.sin(alt), -Math.sin(az) * Math.cos(alt));
}
test('Milan summer noon reaches the Cancer plate, winter noon the wall, night neither', () => {
  assert.equal(diameter, 0.0252);
  assert.equal(aperture.y, 23.82);
  const a = solarImage(ray('2025-06-21', 13.4185));
  const b = solarImage(ray('2025-12-21', 12.35693));
  assert.equal(a.vertical, false);
  assert.equal(b.vertical, true);
  assert.ok(Math.abs(a.centre.x - (aperture.x - registers[3])) < 0.005);
  assert.ok(Math.abs(b.centre.x - northX) < 1e-6);
  assert.ok(Math.abs(b.centre.y - 2.5) < 0.025);
  assert.ok(Math.abs(b.centre.z - aperture.z) < 0.001);
  assert.ok(a.radius < a.major && b.radius < b.major);
  assert.equal(solarImage(ray('2025-12-21', 0)), undefined);
  assert.equal(solarImage(ray('2025-12-21', 10)), undefined);
  assert.ok(tower.d + aperture.z > tower.r + 0.49);
});
test('All the relief fields are isolated and in bounds, including the new northern doorway', async () => {
  const { images, layers, width, height } = JSON.parse(await readFile('research/detail/vestry.json'));
  const sources = JSON.parse(await readFile('references/sources.json'));
  const credits = await readFile('public/credits.txt', 'utf8');
  const meta = await sharp('public/assets/vestry.webp').metadata();
  assert.deepEqual([meta.width, meta.height], [width, height]);
  for (const [file] of images) {
    assert.ok(sources.some((s) => s.file === file));
    assert.ok(credits.includes(file));
  }
  for (const [i, [name, , bounds]] of layers.entries()) {
    const [x, y, w, h] = bounds;
    assert.deepEqual(fields[name], bounds);
    assert.ok(x >= 0 && y >= 0 && x + w <= width && y + h <= height);
    for (const [, , [l, t, a, b]] of layers.slice(0, i)) {
      assert.ok(x + w <= l || y + h <= t || l + a <= x || t + b <= y);
    }
    const g = doorRelief(name, w / 450, h / 450);
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
    const uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j) * width,
        v = (1 - uv.getY(j)) * height;
      assert.ok(u > x && u < x + w && v > y && v < y + h);
    }
  }
  const scene = new T.Scene();
  const b = new Yard({}, scene);
  sacristies(b);
  b.flush();
  const panels = scene.children.filter((mesh) => mesh.name.endsWith('/vestry'));
  assert.equal(panels.filter((mesh) => mesh.userData.zone === 'sacristy-north').length, 7);
  assert.equal(panels.filter((mesh) => mesh.userData.zone === 'sacristy-south').length, 10);
  assert.equal(scene.children.filter((mesh) => mesh.name.endsWith('/standard')).length, 3);
});
test('Main and reflected cameras use separate limits and leave instance IDs, colours and shadow draws intact', () => {
  const lens = new T.PerspectiveCamera(50, 1, 0.1, 30);
  const reflected = lens.clone();
  reflected.rotation.y = Math.PI;
  reflected.updateMatrixWorld();
  const getFrustum = renderFrustum();
  const geometry = new T.BoxGeometry(1, 1, 1);
  const batch = new T.InstancedMesh(geometry, new T.MeshBasicMaterial(), 7);
  const boxes = [-8, -5, 8, 10].map((z) =>
    new T.Box3().setFromCenterAndSize(new T.Vector3(0, 0, z), new T.Vector3(1, 1, 1)),
  );
  for (let i = 0; i < 7; i++) {
    batch.setColorAt(i, new T.Color(i / 8, 0.5, 0.3));
    batch.setMatrixAt(i, new T.Matrix4().makeTranslation(0, 0, i - 4));
  }
  const matrices = batch.instanceMatrix.array.slice();
  const colours = batch.instanceColor.array.slice();
  let inside = true;
  trimInstances(batch, boxes, 2, () => inside, getFrustum);
  const check = (camera, want) => {
    batch.onBeforeRender(null, null, camera);
    assert.equal(batch.count, want);
    batch.onAfterRender();
    assert.equal(batch.count, 7);
  };
  check(lens, 4);
  check(reflected, 7);
  check(lens, 4);
  check(new T.OrthographicCamera(), 7);
  inside = false;
  check(lens, 7);
  assert.deepEqual(batch.instanceMatrix.array, matrices);
  assert.deepEqual(batch.instanceColor.array, colours);
  lens.position.x = 70;
  lens.updateMatrixWorld();
  assert.equal(visiblePrefix(boxes, getFrustum(lens), 2, 7), 0);
});
test('The three San Giacomo photographs have four individual lights, the floor stone and case are local', async () => {
  const { registers, proof, cell } = JSON.parse(
    await readFile('research/detail/san-giacomo.json', 'utf8'),
  );
  assert.deepEqual(registers.map((r) => r.source).sort(), ['W25688047', 'W25688048', 'W25688049']);
  const sizes = JSON.parse(await readFile('references/dimensions.json', 'utf8'));
  for (const { source, boxes } of registers) {
    assert.equal(boxes.length, 4);
    const { width, height } = sizes[source];
    for (const [left, right, top, l, r, bottom] of boxes) {
      assert.ok(left >= 0 && left < right && right < proof && l >= 0 && l < r && r < proof);
      assert.ok(top >= 0 && top < bottom && (bottom * width) / proof < height);
    }
  }
  for (const slot of [14, 15]) {
    const mask = new Uint8Array(cell[1]);
    for (const row of registers.filter((r) => r.slot === slot)) {
      for (let i = row.top; i < row.top + row.rows; i++) mask[i] += 1;
    }
    assert.ok(mask.every((n) => n === 1));
  }
  for (const [file, w, h] of [
    ['meridian', 1024, 768],
    ['tarsie', 768, 512],
    ['banner', 1280, 1344],
    ['vetrate', 4096, 5120],
  ]) {
    const { width, height } = await sharp('public/assets/' + file + '.webp').metadata();
    assert.deepEqual([width, height], [w, h]);
  }
  for (const view of views.slice(125, 142))
    assert.ok([...view.p, ...view.target, view.mm].every(Number.isFinite));
  assert.ok(views.length >= 142);
});

test('Each iteration uses the original whole-building denominator and preserves the baseline', async () => {
  const read = async (path) => JSON.parse(await readFile('research/' + path + '.json', 'utf8'));
  const base = await read('detail/baseline-scores'),
    current = await read('building/assessment');
  const { weights, categories, rounds } = await read('detail/iterations');
  assert.deepEqual(
    base.map((r) => r[0]),
    categories,
  );
  assert.deepEqual(
    base.map((r) => r[1]),
    weights,
  );
  assert.equal(
    weights.reduce((a, b) => a + b, 0),
    100,
  );
  assert.deepEqual(
    rounds[0].scores,
    base.map((r) => r[2]),
  );
  assert.deepEqual(
    rounds.at(-1).scores,
    current.map((r) => r[2]),
  );
  for (const round of rounds) {
    assert.equal(round.scores.length, 9);
    assert.ok(round.scores.every((n, i) => n >= 0 && n <= weights[i]));
    assert.equal(
      round.scores.reduce((a, b) => a + b, 0),
      round.total,
    );
    assert.ok(round.views.every((id) => views[id - 1]));
  }
});

test('A sunlight refresh trims off-screen instances independently in each camera', () => {
  const direct = new T.PerspectiveCamera(50, 1, 0.1, 30);
  const light = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
  const boxes = [-8, -5, 8, 10].map((z) =>
    new T.Box3().setFromCenterAndSize(new T.Vector3(0, 0, z), new T.Vector3(1, 1, 1)),
  );
  const batch = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 4);
  let refresh = false;
  trimInstances(
    batch,
    boxes,
    1,
    () => false,
    renderFrustum(),
    () => refresh,
  );
  const draw = (camera, expected) => {
    camera.updateMatrixWorld();
    batch.onBeforeRender(null, null, camera);
    assert.equal(batch.count, expected);
    batch.onAfterRender();
    assert.equal(batch.count, 4);
  };
  draw(light, 4);
  refresh = true;
  draw(light, 2);
  draw(direct, 2);
  direct.rotation.y = Math.PI;
  draw(direct, 4);
  light.position.z = 13;
  draw(light, 4);
  light.position.z = -6;
  draw(light, 1);
  refresh = false;
  draw(light, 4);
});
