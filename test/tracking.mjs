import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BufferGeometry, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three/webgpu';
import { capacity, route } from '../src/itinerary.ts';
import { controls } from '../src/navigation.ts';
import { views } from '../src/views.ts';
import { articulate } from '../src/visitorMesh.ts';
import { pose } from '../src/visitorPose.ts';

globalThis.window = { matchMedia: () => ({ matches: false }), addEventListener: () => {} };

test('Portraits and full-length views frame the moving subject through turns from a late start', () => {
  for (const number of [115, 116, 169, 170, 171, 172, 173]) {
    const view = views[number - 1];
    const { subject } = view;
    assert.ok(Number.isInteger(subject), view.name);
    const body = articulate(subject, new BufferGeometry(), new MeshBasicMaterial());
    const { bones } = body.skeleton;
    // Portraits include the head and eyes. Full-length views also keep hands and feet in frame.
    const landmarks = number <= 116 ? [bones[2], bones[13]] : bones;
    const camera = new PerspectiveCamera(40, 16 / 9);
    const nav = controls(camera, {});
    const start = 23.5;
    nav.go(view);
    pose(body, subject, 0, route(subject, 0), true);
    const offset = body.worldToLocal(camera.position.clone());
    nav.portrait(subject, start);
    let reversed = false;
    const initial = route(subject, start);
    pose(body, subject, start, initial, true);
    assert.ok(body.worldToLocal(camera.position.clone()).distanceTo(offset) < 1e-6, view.name);
    for (let seconds = start; seconds < start + 90; seconds += 0.5) {
      nav.step(0.5, seconds, capacity);
      camera.updateMatrixWorld();
      const path = route(subject, seconds);
      if (Math.cos(path.heading - initial.heading) < -0.9) reversed = true;
      pose(body, subject, seconds, path, true);
      body.updateMatrixWorld(true);
      const position = body.worldToLocal(camera.position.clone());
      const label = `${view.name} at ${seconds}s`;
      // Walking presets settle vertically to eye level on their first step.
      assert.ok(Math.hypot(position.x - offset.x, position.z - offset.z) < 1e-6, label);
      landmarks.forEach((joint) => {
        const { x, y, z } = joint.getWorldPosition(new Vector3()).project(camera);
        assert.ok(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 1, label);
      });
    }
    assert.ok(reversed, view.name);
  }
});

test('Manual movement releases the camera even after the key is lifted', () => {
  const nav = controls(new PerspectiveCamera(), {});
  const view = views[168];
  nav.go(view);
  nav.portrait(view.subject, 0);
  const start = nav.position.clone();
  nav.keys.add('KeyW');
  nav.step(1 / 60, 20, capacity);
  nav.keys.clear();
  assert.ok(nav.position.distanceTo(start) > 0);
  assert.ok(nav.position.distanceTo(start) < 0.5);
  nav.step(1 / 60, 30, capacity);
  assert.ok(nav.position.distanceTo(start) < 0.5);
});

test('Full-length tracking shots start at portrait detail and leave room for passers-by', () => {
  const shots = views.slice(168, 173);
  for (let frame = 0; frame < 1800; frame += 1) {
    const paths = Array.from({ length: capacity }, (_, id) => route(id, frame / 10));
    for (const {
      subject: id,
      p: [x, y, z],
    } of shots) {
      const start = route(id, 0);
      const target = paths[id];
      const yaw = target.heading - start.heading;
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      const px = target.x + (x - start.x) * c + (z - start.z) * s;
      const pz = target.z + (z - start.z) * c - (x - start.x) * s;
      assert.ok((px - target.x) ** 2 + (pz - target.z) ** 2 + y * y < 4 ** 2);
      for (const walker of paths) {
        assert.ok((walker.x - px) ** 2 + (walker.z - pz) ** 2 > 0.55 ** 2);
      }
    }
  }
});
