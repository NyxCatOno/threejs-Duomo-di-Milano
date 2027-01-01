// Compare lossless, fixed-camera frames from one build. No alignment or fuzzy matching.
import fs from 'node:fs/promises';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import os from 'node:os';
const [off = 'section0', on = 'aperture1', qhd = 'apertureQHD'] = process.argv.slice(2);
const load = async (name) =>
  JSON.parse(await fs.readFile('tmp/architect/' + name + '/stats.json', 'utf8'));
const baseline = await load(off);
const optimized = await load(on);
const large = qhd === '-' ? null : await load(qhd);
assert.equal(optimized.browser, baseline.browser);
assert.equal(optimized.mode, baseline.mode);
assert.equal(optimized.parameters, '&culling=1');
assert.equal(baseline.parameters, '&culling=0');
const comparisons = [];
for (const result of [optimized, baseline, large].filter(Boolean)) {
  assert.deepEqual(result.errors, []);
  for (const row of result.rows) {
    assert.equal(row.draws, result.frames);
    assert.equal(row.backend, 'WebGPU');
    assert.equal(row.w, result === large ? 2560 : 1920);
    assert.equal(row.h, result === large ? 1440 : 1080);
    if (row.walk) assert.notEqual(row.start, row.end);
  }
}
for (const row of optimized.rows) {
  if (row.walk) continue;
  const before = baseline.rows.find((t) => t.view === row.view && !t.walk);
  assert.equal(before.start, row.start);
  const read = async (name, expected) => {
    const rgb = await sharp('tmp/architect/' + name + '/' + row.view + '.png')
      .removeAlpha()
      .raw()
      .toBuffer();
    assert.equal(createHash('sha256').update(rgb).digest('hex'), expected.hash);
    assert.equal(rgb.length, row.w * row.h * 3);
    return rgb;
  };
  const [a, b] = await Promise.all([read(off, before), read(on, row)]);
  let pixels = 0,
    max = 0,
    mae = 0,
    mse = 0,
    big = 0;
  for (let i = 0; i < a.length; i += 3) {
    let worst = 0;
    for (let j = 0; j < 3; j += 1) {
      const delta = Math.abs(a[i + j] - b[i + j]);
      worst = Math.max(worst, delta);
      mae += delta;
      mse += delta ** 2;
    }
    if (worst) pixels += 1;
    if (worst > 8) big += 1;
    max = Math.max(max, worst);
  }
  const stats = {
    view: row.view,
    pixels,
    above8: big,
    unchanged: +(100 - (100 * pixels) / (a.length / 3)).toFixed(6),
    max,
    meanAbsoluteChannelError: +(mae / a.length).toFixed(8),
    psnr: mse ? +(10 * Math.log10((255 ** 2 * a.length) / mse)).toFixed(2) : null,
  };
  comparisons.push(stats);
}
assert.equal(comparisons.length, 10);
console.table(comparisons);
const proof = {
  hardware: os.cpus()[0].model,
  settings: {
    date: '2025-06-04',
    hour: 16.4,
    auto: false,
    people: 6,
    preset: 'Ultra',
    shadow: 3072,
    detail: 165,
    scale: 100,
  },
  methodology:
    'Delivered canvas draws divided by elapsed wall time. rAF intervals in ms. GPU presentation timing is not measured. PSNR null denotes identical RGB.',
  baseline,
  optimized,
  large,
  comparisons,
};
await fs.writeFile('research/architecture/performance.json', JSON.stringify(proof, null, 2) + '\n');
