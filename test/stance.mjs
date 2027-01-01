import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import * as T from 'three/webgpu';
import { route } from '../src/itinerary.ts';
import { articulate, readPeople, visitorBody } from '../src/visitorMesh.ts';
import { pose, strideLength } from '../src/visitorPose.ts';

test('Both ends of the skinned sole hold the pavement on straights, bends and while looking up', async () => {
  const bytes = await readFile('public/visitors/people.bin');
  const [form] = readPeople(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const body = visitorBody(0, form, new T.MeshStandardMaterial());
  const { position, skinIndex } = body.geometry.attributes;
  const soles = [5, 10].map((ankle) => {
    const sole = [];
    for (let i = 0; i < position.count; i += 1) {
      if (skinIndex.getX(i) === ankle && position.getY(i) < 0.009) sole.push(i);
    }
    sole.sort((a, b) => position.getZ(a) - position.getZ(b));
    assert.ok(position.getZ(sole.at(-1)) - position.getZ(sole[0]) > 0.27);
    return [sole[0], sole.at(-1)];
  });
  for (const id of [0, 144]) {
    const anchors = [null, null];
    let curved = 0;
    let standing = 0;
    for (let frame = 0; frame < 60 * 48; frame += 1) {
      const time = frame / 60;
      const path = route(id, time);
      pose(body, id, time, path, true);
      body.updateMatrixWorld(true);
      const cycle = path.distance / (strideLength(id, path.pace) * body.scale.x) + id * 0.347;
      if (path.observe === 1) standing += 1;
      let planted = 0;
      for (const [side, sole] of soles.entries()) {
        const phase = (cycle + 0.5 * side) % 1;
        const points = sole.map((i) =>
          body.getVertexPosition(i, new T.Vector3()).applyMatrix4(body.matrixWorld),
        );
        if (path.stride === 1 && phase > 0.23 && phase < 0.27) {
          assert.ok(body.skeleton.bones[0].position.x * (side ? 1 : -1) > 0.02);
        }
        if (path.stride === 1 && phase > 0.73 && phase < 0.77) {
          assert.ok(points.every((p) => p.y > -0.83));
        }
        assert.ok(points.every((p) => p.y >= -0.900001));
        const grounded = points.every((p) => Math.abs(p.y + 0.9) < 1e-7);
        if (path.stride === 1 && phase <= 0.5) assert.ok(grounded);
        if (!grounded) {
          anchors[side] = null;
          continue;
        }
        planted += 1;
        anchors[side] ??= { points, heading: path.heading };
        const yaw = anchors[side].heading - path.heading;
        if (Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw))) > 0.05) curved += 1;
        points.forEach((point, i) => {
          assert.ok(point.distanceTo(anchors[side].points[i]) < 1e-6);
        });
      }
      assert.ok(planted >= (path.stride === 0 ? 2 : 1));
    }
    assert.ok(standing > 30 && curved > 30);
  }
});

test('A target crossing behind the head never spins the body or snaps the neck', () => {
  const body = articulate(0, new T.BufferGeometry(), new T.MeshBasicMaterial());
  const path = route(0, 11.5);
  const away = Math.atan2(path.x, path.z);
  const rotations = [];
  for (const heading of [away - 1e-6, away + 1e-6]) {
    pose(body, 0, 11.5, { ...path, heading }, true);
    assert.equal(body.rotation.y, heading);
    rotations.push(body.skeleton.bones[2].getWorldQuaternion(new T.Quaternion()));
  }
  assert.ok(rotations[0].angleTo(rotations[1]) < 0.001);
});
