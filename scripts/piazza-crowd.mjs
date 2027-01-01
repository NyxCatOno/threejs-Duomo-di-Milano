// Keep the same joint weights, textile colours and proportions as the close portraits.
// Simplify offline so raising the population slider does not rebuild 48 portraits.
import * as T from 'three/webgpu';
import { MeshoptSimplifier } from 'meshoptimizer';
import { gzipSync } from 'node:zlib';
import { readFile, writeFile } from 'node:fs/promises';
import { visitorBody, readPeople } from '../src/visitorMesh.ts';
const files = await Promise.all(
  ['people', 'visages', 'portraitShade'].map(async (name) => {
    const raw = await readFile('public/visitors/' + name + '.bin');
    return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  }),
);
const forms = readPeople(...files);
await MeshoptSimplifier.ready;
const material = new T.MeshBasicMaterial();
const chunks = [];
for (let id = 0; id < 48; id++) {
  const src = visitorBody(id, forms[id % forms.length], material).geometry;
  const { position, skinIndex, skinWeight, features } = src.attributes;
  const locks = new Uint8Array(position.count);
  // Sample the upper lid on the face mesh. The separate lashes can be pruned at this distance.
  for (const side of [-1, 1]) {
    const lid = [];
    const socket = [];
    for (let i = 0; i < position.count; i += 1) {
      if (position.getX(i) * side <= 0 || position.getZ(i) < 0.08 || features.getX(i) !== 3) continue;
      if (skinIndex.getY(i) === 13 && skinWeight.getY(i) > 0.95) lid.push(i);
      if (skinWeight.getX(i) === 1) socket.push(i);
    }
    const pin = (vertices, x, y) => {
      const distance = (i) => Math.hypot(position.getX(i) * side - x, position.getY(i) - y);
      const nearest = vertices.reduce((a, b) => (distance(a) < distance(b) ? a : b));
      locks[nearest] = 1;
    };
    for (const x of [0.021, 0.03, 0.038]) pin(lid, x, 1.634);
    // Anchor the eye socket so the simplified lids cannot pull on the forehead or cheeks.
    pin(socket, 0.05, 1.63);
    // Move the inner support 1 mm outward on this face to keep the nasal bridge from
    // folding back across the lid at full closure.
    const inner = id === 41 ? 0.015 : 0.014;
    for (const x of [inner, 0.045]) {
      pin(socket, x, 1.644);
      pin(socket, x, 1.617);
    }
  }
  // Keep both corners of each heel and toe edge where visitorStride pivots the foot.
  for (const ankle of [5, 10]) {
    const sole = [];
    for (let i = 0; i < position.count; i += 1) {
      if (skinIndex.getX(i) === ankle && position.getY(i) < 0.009) sole.push(i);
    }
    const depths = sole.map((i) => position.getZ(i));
    const heel = Math.min(...depths);
    const toe = Math.max(...depths);
    for (const i of sole) {
      if (position.getZ(i) === heel || position.getZ(i) === toe) locks[i] = 1;
    }
  }
  const [indices] = MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(src.index.array),
    position.array,
    3,
    new Float32Array(0),
    0,
    [],
    locks,
    3 * 2000,
    0.024,
    ['Permissive', 'Prune'],
  );
  const [remap, count] = MeshoptSimplifier.compactMesh(indices);
  chunks.push(
    Buffer.from(new Uint32Array([count, indices.length]).buffer),
    Buffer.from(new Uint16Array(indices).buffer),
  );
  for (const key of ['position', 'skinIndex', 'skinWeight', 'color']) {
    const a = src.attributes[key];
    const array = key === 'position' ? new Int16Array(count * 3) : new Uint8Array(count * a.itemSize);
    for (let i = 0; i < a.count; i++) {
      const v = remap[i];
      if (v >= count) continue;
      for (let k = 0; k < a.itemSize; k++) {
        const value = a.array[i * a.itemSize + k];
        array[v * a.itemSize + k] = Math.round(
          key === 'position' ? value * 15000 : key === 'skinIndex' ? value : Math.min(1, value) * 255,
        );
      }
    }
    chunks.push(Buffer.from(array.buffer));
  }
}
await writeFile('public/visitors/street.bin', gzipSync(Buffer.concat(chunks), { level: 9 }));
