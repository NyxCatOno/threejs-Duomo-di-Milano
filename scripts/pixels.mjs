// Exact screenshots from the interior-bench runs. Do not rescale or colour-match.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const [prior, after, name = 'pixels'] = process.argv.slice(2);
if (!prior || !after) throw Error('Supply two saved benchmark run names');
const load = async (directory) => {
  const root = 'tmp/architect/' + directory + '/';
  const data = JSON.parse(await readFile(root + 'stats.json', 'utf8'));
  assert.deepEqual(data.errors, []);
  const image = async (view) =>
    sharp(root + view + '.png')
      .removeAlpha()
      .raw()
      .toBuffer();
  return { data, image };
};
const a = await load(prior);
const b = await load(after);
const rows = [];
for (const last of b.data.rows.filter((r) => !r.walk)) {
  const first = a.data.rows.find((r) => !r.walk && r.view === last.view);
  if (!first) continue;
  for (const key of ['w', 'h', 'start', 'end', 'backend']) assert.equal(first[key], last[key]);
  const left = await a.image(last.view);
  const right = await b.image(last.view);
  assert.equal(left.length, right.length);
  assert.equal(left.length, last.w * last.h * 3);
  let count = 0,
    max = 0,
    sum = 0;
  for (let i = 0; i < left.length; i += 3) {
    let changed = false;
    for (let c = i; c < i + 3; c += 1) {
      const delta = Math.abs(right[c] - left[c]);
      if (delta) changed = true;
      max = Math.max(max, delta);
      sum += delta * delta;
    }
    if (changed) count += 1;
  }
  const row = {
    view: last.view,
    pixels: left.length / 3,
    changed: count,
    max,
    rms: Math.sqrt(sum / left.length),
    triangles: [Number(first.triangles), Number(last.triangles)],
    calls: [Number(first.calls), Number(last.calls)],
    hashes: [first.hash, last.hash],
  };
  console.log(row.view, row.changed, row.max, row.rms, row.triangles);
  rows.push(row);
}
assert.ok(rows.length);
await writeFile(
  'research/fidelity/' + name + '.json',
  JSON.stringify({ prior, after, parameters: [a.data.parameters, b.data.parameters], rows }, null, 2) +
    '\n',
);
