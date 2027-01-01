import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from 'three/webgpu';
import { visitorBody, readPeople } from '../src/visitorMesh.ts';
import { refineVisitor } from '../src/refineVisitor.ts';

const data = await Promise.all(
  ['people', 'visages', 'portraitShade'].map(async (name) => {
    const raw = await readFile('public/visitors/' + name + '.bin');
    return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  }),
);
const forms = readPeople(...data);

// Opposite half-edges cancel. A split on only one side leaves a new boundary.
function boundary(indices, stride) {
  const edges = new Set();
  for (let i = 0; i < indices.length; i += 1) {
    const a = indices[i];
    const b = indices[i % 3 === 2 ? i - 2 : i + 1];
    assert.notEqual(a, b);
    if (!edges.delete(b * stride + a)) edges.add(a * stride + b);
  }
  return edges;
}

function checkTopology(source, detail) {
  const { faceLength } = source.userData;
  const { position } = detail.attributes;
  const added = position.count - source.attributes.position.count;
  const end = faceLength + 6 * added;
  const indices = detail.index.array;
  assert.ok(added > 0);
  assert.equal(indices.length, source.index.count + 6 * added);
  assert.ok(indices.every((i) => i < position.count));
  // The extra vertices can promote the index buffer to 32 bits.
  assert.deepEqual(
    indices.subarray(end),
    new indices.constructor(source.index.array.subarray(faceLength)),
  );
  const seams = boundary(source.index.array.subarray(0, faceLength), position.count);
  assert.ok(seams.size > 0);
  assert.deepEqual(boundary(indices.subarray(0, end), position.count), seams);
  for (const edge of seams) {
    const i = edge % position.count;
    assert.deepEqual(
      position.array.subarray(i * 3, i * 3 + 3),
      source.attributes.position.array.subarray(i * 3, i * 3 + 3),
    );
  }
}

function checkAttributes(source, detail) {
  const { position, features, response, skinIndex, skinWeight, uv } = detail.attributes;
  assert.ok(source.userData.eyes.length > 0);
  assert.deepEqual(detail.userData.eyes, source.userData.eyes);
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const refined = detail.getAttribute(name);
    assert.equal(refined.count, position.count);
    assert.equal(refined.itemSize, attribute.itemSize);
    assert.ok(refined.array.every(Number.isFinite), name);
    if (name !== 'position') {
      assert.deepEqual(refined.array.subarray(0, attribute.array.length), attribute.array);
    }
  }
  for (let i = 0; i < source.attributes.position.count; i += 1) {
    // Only facial skin and hair roots can move.
    if (features.getX(i) !== 3 && features.getX(i) !== 2) {
      for (let k = 0; k < 3; k += 1)
        assert.equal(position.getComponent(i, k), source.attributes.position.getComponent(i, k));
    }
  }
  let blended = false;
  for (let i = source.attributes.position.count; i < position.count; i += 1) {
    assert.equal(features.getX(i), 3);
    assert.equal(features.getY(i), source.attributes.features.getY(0));
    assert.equal(response.getX(i), 1);
    assert.ok(uv.getX(i) > 0 && uv.getX(i) <= 1);
    assert.ok(uv.getY(i) > 0 && uv.getY(i) <= 1);
    const [head, jaw, neck, other] = skinWeight.array.subarray(4 * i, 4 * i + 4);
    assert.ok(head >= 0 && jaw >= 0 && neck >= 0 && other === 0);
    assert.ok(Math.abs(head + jaw + neck - 1) < 1e-6);
    if (neck > 0 && jaw > 0) {
      assert.ok(head > 0);
      assert.deepEqual([...skinIndex.array.subarray(4 * i, 4 * i + 3)], [2, 14, 1]);
      blended = true;
    }
  }
  assert.ok(blended, 'jaw and neck both contribute along the chin');
}

test('Close portraits preserve seams, eye coordinates, surface data and joint weights', () => {
  const material = new T.MeshStandardMaterial();
  const heads = [];
  for (const id of [0, 24, 5]) {
    const form = forms[id % forms.length];
    const { geometry, skeleton } = visitorBody(id, form, material);
    const original = geometry.clone();
    const metadata = structuredClone(geometry.userData);
    const detail = refineVisitor(geometry);
    assert.deepEqual(geometry.index.array, original.index.array);
    for (const [name, attribute] of Object.entries(original.attributes))
      assert.deepEqual(geometry.getAttribute(name).array, attribute.array);
    assert.deepEqual(geometry.userData, metadata);
    checkTopology(geometry, detail);
    checkAttributes(geometry, detail);
    heads.push(detail.attributes.position.array.slice(0, (3 * form.head.points.length) / 10));
    original.dispose();
    detail.dispose();
    geometry.dispose();
    skeleton.dispose();
  }
  assert.notDeepEqual(
    heads[0],
    heads[1],
    'visitors 0 and 24 share a base mesh but have distinct faces',
  );
  material.dispose();
});

test('Background portrait transfer preserves the original half-floats and all rig data', async () => {
  const { buildPortrait, packPortrait, unpackPortrait } = await import('../src/portraitCache.ts');
  const geometry = buildPortrait(forms, 1);
  const data = packPortrait(geometry);
  const snapshot = geometry.clone();
  const transfer = [data.indices.buffer, ...data.attributes.map((a) => a.array.buffer)];
  const result = unpackPortrait(structuredClone(data, { transfer }));
  assert.equal(data.indices.byteLength, 0);
  assert.deepEqual(result.index.array, snapshot.index.array);
  for (const [name, value] of Object.entries(snapshot.attributes)) {
    const copy = result.attributes[name];
    assert.equal(copy.itemSize, value.itemSize);
    assert.equal(copy.isFloat16BufferAttribute, value.isFloat16BufferAttribute);
    assert.deepEqual(copy.array, value.array);
  }
  assert.ok(result.userData.eyes);
  geometry.dispose();
  snapshot.dispose();
  result.dispose();
});
