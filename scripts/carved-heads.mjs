// Topology only. Faces receive their own morph and carved profile in stonePortrait.ts.
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { readFile, writeFile } from 'node:fs/promises';
import { readPeople } from '../src/visitorMesh.ts';
await MeshoptSimplifier.ready;
const data = await readFile('public/visitors/people.bin');
const forms = readPeople(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
const indices = forms.map(({ head }) => {
  const p = new Float32Array((head.points.length / 10) * 3);
  for (let i = 0; i < head.points.length; i += 10) {
    for (let j = 0; j < 3; j += 1) p[i * 0.3 + j] = head.points[i + j] / 25000 - 0.5;
  }
  const [idx] = MeshoptSimplifier.simplify(Uint32Array.from(head.triangles), p, 3, 3 * 320, 0.055, [
    'Permissive',
    'Prune',
  ]);
  console.log(idx.length / 3);
  return [...idx];
});
await writeFile('public/visitors/capital-indices.json', JSON.stringify(indices) + '\n');
