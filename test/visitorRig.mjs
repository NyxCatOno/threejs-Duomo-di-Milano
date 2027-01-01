import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { poseHand } from '../src/handRig.ts';
import { route } from '../src/itinerary.ts';
import { decodeWardrobe } from '../src/streetCrowd.ts';
import { drape } from '../src/visitorDrape.ts';
import { articulate, readPeople, visitorBody } from '../src/visitorMesh.ts';
import { pose } from '../src/visitorPose.ts';

const material = new T.MeshBasicMaterial();
const bytes = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const forms = readPeople(bytes(await readFile('public/visitors/people.bin')));

function checkRig(body, id) {
  const { skinIndex, skinWeight } = body.geometry.attributes;
  const { bones } = body.skeleton;
  assert.equal(bones.length, 31);
  const used = new Set();
  skinIndex.array.forEach((joint, i) => {
    assert.ok(joint < bones.length);
    if (skinWeight.array[i] > 0.25) used.add(joint);
  });
  // Both wrists, all finger groups and both clavicles survive simplification.
  for (let joint = 15; joint <= 26; joint += 1) {
    assert.ok(used.has(joint), `outfit ${id} missing joint ${joint}`);
  }
  assert.equal(used.has(28), id % 3 === 1);
  assert.equal(used.has(29), id % 3 === 1);
  assert.equal(used.has(30), id % 3 === 0 || id % 5 === 3);
}

test('All 48 street outfits can use the portrait skeleton in motion', async () => {
  const outfits = decodeWardrobe(bytes(gunzipSync(await readFile('public/visitors/street.bin'))));
  assert.equal(outfits.length, 48);
  outfits.forEach((geometry, id) => {
    const body = articulate(id, geometry, material);
    checkRig(body, id);
    const { position, skinIndex, skinWeight } = geometry.attributes;
    const lids = [0, 0];
    const tread = [0, 0, 0, 0];
    for (let i = 0; i < position.count; i += 1) {
      if (skinIndex.getY(i) === 13 && skinWeight.getY(i) > 0.9) lids[Number(position.getX(i) > 0)] += 1;
      const ankle = skinIndex.getX(i);
      if ((ankle !== 5 && ankle !== 10) || position.getY(i) > 0.009) continue;
      const foot = ankle === 5 ? 0 : 2;
      if (position.getZ(i) < -0.0929) tread[foot] += 1;
      if (position.getZ(i) > 0.1899) tread[foot + 1] += 1;
    }
    assert.ok(
      lids.every((n) => n >= 2),
      'both eyelids must close on outfit ' + id,
    );
    assert.ok(
      tread.every((n) => n >= 2),
      'missing heel or toe edge on outfit ' + id,
    );
    pose(body, id, 2, route(id, 2), true);
    body.updateMatrixWorld(true);
    body.computeBoundingBox();
    const { min, max } = body.boundingBox;
    assert.ok(max.distanceTo(min) < 3, `invalid bounds on outfit ${id}`);
    assert.ok(min.y >= -0.001 && min.y < 0.02 && max.y > 1.5 && max.y < 2.5);
  });
});

test('All six scans retain their rest shape and point with each hand', () => {
  const rest = new T.Vector3();
  const point = new T.Vector3();
  for (const [id, form] of forms.entries()) {
    const body = visitorBody(id, form, material);
    checkRig(body, id);
    const { position, skinIndex, skinWeight } = body.geometry.attributes;
    body.updateMatrixWorld(true);
    for (let i = 0; i < position.count; i += 1) {
      rest.fromBufferAttribute(position, i);
      assert.ok(body.getVertexPosition(i, point).distanceTo(rest) < 1e-6);
    }
    for (const side of [-1, 1]) poseHand(body.skeleton.bones, side, 0, 1, 0);
    body.updateMatrixWorld(true);
    const moved = new Set();
    skinIndex.array.forEach((joint, slot) => {
      if (joint < 15 || joint > 24 || skinWeight.array[slot] < 0.99) return;
      const i = Math.floor(slot / 4);
      rest.fromBufferAttribute(position, i);
      const side = joint % 2 ? -1 : 1;
      assert.equal(Math.sign(rest.x), side);
      body.getVertexPosition(i, point);
      // The index extends away from the body as the other fingers curl inward.
      const outward = side * (point.x - rest.x);
      if (joint <= 16) assert.ok(point.distanceTo(rest) < 0.001);
      else if ([19, 20].includes(joint) ? outward > 0.01 : outward < -0.005) moved.add(joint);
    });
    assert.deepEqual(moved, new Set([17, 18, 19, 20, 21, 22, 23, 24]));
  }
});

test('Scarf knots and front straps follow the chest while fringes and packs swing', () => {
  for (const id of [13, 28]) {
    const body = visitorBody(id, forms[id % forms.length], material);
    const { position, features } = body.geometry.attributes;
    const { bones, boneInverses } = body.skeleton;
    bones[1].rotation.y = 0.3;
    drape(bones, id, 1, 2, 1, 0);
    body.updateMatrixWorld(true);
    const chest = new T.Matrix4().multiplyMatrices(bones[1].matrixWorld, boneInverses[1]);
    const fixed = new Set();
    const loose = new Set();
    const rest = new T.Vector3();
    const point = new T.Vector3();
    for (let i = 0; i < position.count; i += 1) {
      const kind = features.getX(i);
      if (kind !== 17 && kind !== 20) continue;
      rest.fromBufferAttribute(position, i);
      const pinned = kind === 17 ? rest.y > 1.35 : rest.z > 0;
      const free = kind === 17 ? rest.y < 1.12 : rest.z < -0.25;
      const offset = body.getVertexPosition(i, point).distanceTo(rest.applyMatrix4(chest));
      if (pinned) {
        assert.ok(offset < 1e-6);
        fixed.add(kind);
      }
      if (free && offset > 0.004) loose.add(kind);
    }
    assert.deepEqual(fixed, new Set([17, 20]));
    assert.deepEqual(loose, fixed);
  }
});
