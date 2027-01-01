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
  const [indices] = MeshoptSimplifier.simplify(
    new Uint32Array(src.index.array),
    src.attributes.position.array,
    3,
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
        const tone =
          key === 'color' && src.attributes.response.getX(i) > 0 ? value * [0.81, 0.5, 0.36][k] : value;
        array[v * a.itemSize + k] = Math.round(
          key === 'position' ? tone * 15000 : key === 'skinIndex' ? tone : Math.min(1, tone) * 255,
        );
      }
    }
    chunks.push(Buffer.from(array.buffer));
  }
}
await writeFile('public/visitors/street.bin', gzipSync(Buffer.concat(chunks), { level: 9 }));
