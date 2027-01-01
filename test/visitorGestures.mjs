import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BufferGeometry, MeshBasicMaterial, Vector3 } from 'three/webgpu';
import { encounter } from '../src/encounters.ts';
import { capacity, route } from '../src/itinerary.ts';
import { attention } from '../src/visitorAttention.ts';
import { articulate } from '../src/visitorMesh.ts';
import { pose } from '../src/visitorPose.ts';

const visitor = (id) => articulate(id, new BufferGeometry(), new MeshBasicMaterial());

function hand(body, side, frame = body) {
  const { bones } = body.skeleton;
  const offset = side < 0 ? 0 : 1;
  const joint = (id) => frame.worldToLocal(bones[id + offset].getWorldPosition(new Vector3()));
  const wrist = joint(15);
  const middle = joint(17);
  const index = joint(19);
  // The wrist and knuckles form a triangle with opposite winding on each hand.
  const normal = middle.sub(wrist).cross(index.clone().sub(wrist)).normalize().multiplyScalar(side);
  return { wrist, index, normal, knuckle: joint(23) };
}

test('Waving walkers raise their fingers and face the open palm forward on either side', () => {
  for (const [id, start] of [
    [0, 4.1],
    [108, 8],
  ]) {
    const body = visitor(id);
    for (const time of [start, start + 0.15, start + 0.3]) {
      const paths = Array.from({ length: capacity }, (_, i) => route(i, time));
      const greeting = encounter(id, paths[id], paths, paths.length);
      assert.ok(greeting.wave > 0.95);
      pose(body, id, time, paths[id], true, greeting);
      const { wrist, index, normal, knuckle } = hand(body, greeting.side);
      assert.ok(normal.z > 0.75 && wrist.y > 1.2);
      assert.ok(index.y > wrist.y + 0.06 && knuckle.y > wrist.y + 0.1);
    }
  }
});

test('Both visor hands cross the brow and move smoothly through lift and release', () => {
  for (const id of [3, 45]) {
    const body = visitor(id);
    const { elapsedStop, pause } = route(id, 0);
    const head = body.skeleton.bones[2];
    let previous;
    let held = 0;
    for (let frame = 0; frame < pause * 60; frame += 1) {
      const time = frame / 60 - elapsedStop;
      const path = route(id, time);
      const { hand: side, shade } = attention(id, time, path, true);
      pose(body, id, time, path, true);
      const current = hand(body, side, head);
      const { wrist, knuckle, index, normal } = current;
      if (previous) {
        assert.ok(normal.angleTo(previous.normal) < 0.25, `palm flip at ${time}s`);
        assert.ok(knuckle.distanceTo(previous.knuckle) < 0.1, `hand jump at ${time}s`);
      }
      previous = current;
      if (shade < 0.999) continue;
      held += 1;
      assert.ok(side * wrist.x > 0.05 && side * knuckle.x < 0 && normal.y < -0.8);
      assert.ok(index.y > 0.11 && index.y < 0.21 && index.z > 0.12 && index.z < 0.24);
    }
    assert.ok(held > 30);
  }
});

test('At a stop the hand rests on the hip, opens upwards or points up at the facade', () => {
  for (const [id, gesture] of [
    [2, 'hip'],
    [6, 'hip'],
    [1, 'palm'],
    [5, 'palm'],
    [9, 'point'],
    [13, 'point'],
  ]) {
    const body = visitor(id);
    const { elapsedStop, pause } = route(id, 0);
    const time = pause / 2 - elapsedStop;
    const path = route(id, time);
    const cue = attention(id, time, path, true);
    assert.ok(cue[gesture] > 0.95, `expected ${gesture} for visitor ${id}`);
    pose(body, id, time, path, true);
    const { bones } = body.skeleton;
    const pelvis = bones[0];
    const { wrist, index, normal } = hand(body, cue.hand, pelvis);
    if (gesture === 'hip') {
      assert.ok(wrist.distanceTo(new Vector3(cue.hand * 0.22, 0.05, 0)) < 0.12);
      assert.ok(normal.x * cue.hand < -0.5);
    } else if (gesture === 'palm') {
      assert.ok(normal.y > 0.4 && index.z > 0.28 && wrist.y > 0.15);
    } else {
      const finger = bones[cue.hand < 0 ? 19 : 20];
      const tip = pelvis.worldToLocal(finger.localToWorld(new Vector3(0, -0.06, 0)));
      const direction = tip.sub(index).normalize();
      const facade = pelvis.worldToLocal(new Vector3()).setY(0).normalize();
      assert.ok(index.y > 0.5 && direction.y > 0.3 && direction.dot(facade) > 0.6);
    }
  }
});

test('The visor drops at night and returns at exactly the same daylight pose', () => {
  const body = visitor(7);
  const time = 1.3;
  const path = route(7, time);
  const sample = (daylight) => {
    pose(body, 7, time, path, true, undefined, daylight);
    return hand(body, -1).wrist;
  };
  const day = sample(1);
  assert.ok(day.y > 1.5 && sample(0).y < 1.05);
  assert.ok(day.distanceTo(sample(1)) < 1e-8);
});
