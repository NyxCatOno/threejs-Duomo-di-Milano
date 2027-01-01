import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import sharp from 'sharp';
import { reliefFields, leafScale } from '../src/carvings.ts';

test('Thirty-nine separate carved sections retain their atlas bounds and three surface resolutions', async () => {
  const { data, info } = await sharp('public/assets/carvings.png')
    .ensureAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(info.channels, 4);
  assert.equal(info.height, info.width);
  assert.equal(info.width, 768);
  let last = 0;
  for (const res of [0.035, 0.095, 0.31]) {
    const g = reliefFields(new Uint8ClampedArray(data), info.width, res);
    const { position, uv } = g.attributes;
    assert.ok(position.count > last);
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(uv.array.every((n) => n > 0 && n < 1));
    assert.ok(g.index.array.every((n) => n >= 0 && n < position.count));
    // Grids are merged, but never join vertices from distinct panels.
    const sets = Array.from({ length: position.count }, (_, k) => k);
    const root = (i) => {
      let n = i;
      while (sets[n] !== n) {
        sets[n] = sets[sets[n]];
        n = sets[n];
      }
      return n;
    };
    for (let i = 0; i < g.index.count; i += 3) {
      const a = root(g.index.array[i]);
      sets[root(g.index.array[i + 1])] = a;
      sets[root(g.index.array[i + 2])] = a;
    }
    assert.equal(new Set(sets.map(root)).size, 39);
    last = position.count;
    g.dispose();
  }
});
test('Central opening agrees with the ratio of the full doorway study', () => {
  assert.ok(Math.abs((5.26 * leafScale[0]) / (8.64 * leafScale[1]) - 176 / 355) < 0.01);
});
test('Each photograph has recorded dimensions, a public file page and a licence', async () => {
  const sizes = JSON.parse(await readFile('references/dimensions.json', 'utf8'));
  const sources = JSON.parse(await readFile('references/sources.json', 'utf8'));
  assert.equal(new Set(sources.map((s) => s.title)).size, sources.length);
  for (const f of sources) {
    const { width, height } = sizes[f.file];
    assert.ok(width && height && f.author && f.license);
    assert.match(f.url, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.match(f.terms, /^https?:\/\//);
  }
});

const hasOriginals = (await readdir('references')).some((file) => file.endsWith('.jpg'));
test(
  'The offline photograph archive decodes at the recorded dimensions',
  {
    skip: hasOriginals ? false : 'Optional high-resolution archive is not present',
  },
  async () => {
    const sources = JSON.parse(await readFile('references/sources.json', 'utf8'));
    const sizes = JSON.parse(await readFile('references/dimensions.json', 'utf8'));
    for (const { file } of sources) {
      const { width, height } = await sharp('references/' + file + '.jpg').metadata();
      assert.deepEqual({ width, height }, sizes[file], file);
    }
  },
);
