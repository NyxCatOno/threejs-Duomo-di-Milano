import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import * as T from 'three/webgpu';
import { Yard } from '../src/masonry.ts';
import { apostle, apostleMesh, carvedPart } from '../src/bartolomeo.ts';
import { blocked } from '../src/navigation.ts';
import { metro, cityBlocked } from '../src/streets.ts';
import { apron, stations } from '../src/metro.ts';
import { levels } from '../src/levels.ts';
import { roofPlanes, inRoofShadow } from '../src/roofShadow.ts';
import { renderFrustum } from '../src/instanceVisibility.ts';
import { views } from '../src/views.ts';

test('The retrocoro figure has separate closed sections, a supported plinth and clearance', () => {
  const g = apostleMesh();
  for (const name of ['position', 'uv', 'normal'])
    assert.ok(g.attributes[name].array.every(Number.isFinite));
  const size = g.boundingBox.getSize(new T.Vector3());
  assert.ok(size.y > 2.3 && size.y < 2.5 && size.z > 0.55);
  const face = carvedPart('head');
  const p = face.attributes.position;
  for (let i = 0; i < p.count; i += 65) {
    assert.ok(Math.abs(p.getX(i) - p.getX(i + 64)) < 1e-4);
    assert.ok(Math.abs(p.getZ(i) - p.getZ(i + 64)) < 1e-4);
  }
  assert.ok(blocked(apostle.x, apostle.d, 1.66));
  for (const {
    p: [x, y, z],
  } of views.slice(158, 161))
    assert.ok(!blocked(x, -z, y));
});

function yard() {
  const scene = new T.Scene();
  const b = new Yard({}, scene);
  levels(b);
  b.zone = 'city';
  b.put(apron(), 'paving', [0, -1.12, 0]);
  stations(b);
  b.flush();
  return scene.children;
}

test('Both stair openings penetrate every paving layer, with real descending treads and guardrails', () => {
  const objects = yard();
  const deck = objects.filter((o) => o.name.endsWith('/paving'));
  const steps = objects.filter((o) => o.name.endsWith('/granito'));
  const drop = (x, z, group) =>
    new T.Raycaster(new T.Vector3(x, 1, z), new T.Vector3(0, -1, 0)).intersectObjects(group);
  for (const sign of [-1, 1]) {
    const x = metro.x * sign;
    assert.ok(cityBlocked(x, metro.z));
    assert.equal(drop(x, metro.z, deck).length, 0);
    assert.ok(drop(x + metro.w + 1, metro.z, deck).length > 0);
    assert.ok(drop(x, metro.z, steps)[0].point.y < drop(x, metro.z + 3, steps)[0].point.y - 1);
  }
});

test('Sun-ray rejection is conservative at eave edges and inactive for perspective and reflection', () => {
  const planes = roofPlanes(yard());
  assert.ok(planes.length > 4);
  const light = new T.OrthographicCamera(-95, 95, 95, -95, 1, 488);
  light.position.set(0, 200, -40);
  light.up.set(0, 0, -1);
  light.lookAt(0, 0, -40);
  light.updateMatrixWorld();
  const frustum = renderFrustum();
  const box = new T.Box3().setFromCenterAndSize(new T.Vector3(0, 15, -39), new T.Vector3(0.6, 2, 0.6));
  assert.ok(inRoofShadow(box, frustum(light), planes));
  assert.ok(!inRoofShadow(box, frustum(new T.PerspectiveCamera(50, 1, 0.12, 2000)), planes));
  box.translate(new T.Vector3(9.62, 0, 0));
  assert.ok(!inRoofShadow(box, frustum(light), planes));
  light.position.set(0, -200, -40);
  light.lookAt(0, 0, -40);
  light.updateMatrixWorld();
  assert.ok(!inRoofShadow(box, frustum(light), planes));
});

test('New marble and glazing derivatives retain upright dimensions and per-file public credit', async () => {
  const credits = await readFile('public/credits.txt', 'utf8');
  const sources = JSON.parse(await readFile('references/sources.json', 'utf8'));
  for (const [name, w, h, files] of [
    ['lancets', 4608, 4608, [128027531, 128031398, 73005127, 128026982, 128026974]],
    ['bartolomeo', 1440, 3132, [118097168]],
  ]) {
    const meta = await sharp('public/assets/' + name + '.webp').metadata();
    assert.deepEqual([meta.width, meta.height], [w, h]);
    for (const id of files) {
      const item = sources.find((r) => r.file === 'W' + id);
      assert.ok(
        credits.includes(item.author) && credits.includes(item.terms) && credits.includes(item.url),
      );
    }
  }
});

test('The three photographed nave windows clear the low vault rib and still span V32', async () => {
  const { aisleSill, aisleClear } = await import('../src/aisleWindow.ts');
  assert.ok(aisleClear >= 18.76 && aisleSill + aisleClear < 24 - 0.4);
});
