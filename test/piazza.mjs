import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { advanceSun, daylight } from '../src/dayCycle.ts';
import { capacity, route } from '../src/itinerary.ts';
import { decodeWardrobe } from '../src/streetCrowd.ts';
import { cityBlocked, prepare } from '../src/streets.ts';
import { readPeople } from '../src/visitorMesh.ts';
import { castRosa } from '../src/rosa.ts';
import { views } from '../src/views.ts';

function bytes(buffer) {
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
}
test('Equal light and dark phases stay locked to Milan sunrise and sunset', () => {
  for (const date of ['2026-12-21', '2026-06-21', '2026-03-29', '2026-10-25']) {
    const { sunrise, sunset } = daylight(date);
    assert.ok(sunrise > 4 && sunrise < 9 && sunset > 15 && sunset < 22);
    for (const [from, to] of [
      [sunrise, sunset],
      [sunset, sunrise],
    ]) {
      assert.ok(Math.abs(advanceSun(date, from, 150) - to) < 1e-6);
      let h = from;
      for (let i = 0; i < 300; i++) h = advanceSun(date, h, 1);
      assert.ok(Math.abs(h - from) < 1e-6);
    }
    assert.ok(Math.abs(advanceSun(date, 9, 1200, 1200) - 9) < 1e-6);
  }
});
test('Full crowd stays clear of other walkers, steps, street lamps and railings', async () => {
  const city = JSON.parse(await readFile('public/milano.json', 'utf8'));
  prepare(city.buildings);
  assert.equal(capacity, 192);
  for (let t = 0; t < 600; t += 0.9) {
    const all = Array.from({ length: capacity }, (_, id) => route(id, t));
    for (const [id, p] of all.entries()) {
      assert.ok(p.z > 8.4 && !cityBlocked(p.x, p.z), 'blocked visitor ' + id);
      for (let j = 0; j < id; j++) {
        const other = all[j];
        assert.ok((other.x - p.x) ** 2 + (other.z - p.z) ** 2 > 0.8 ** 2);
      }
    }
  }
});
test('Street portraits keep the skeleton and normalized weights', async () => {
  const forms = decodeWardrobe(bytes(gunzipSync(await readFile('public/visitors/street.bin'))));
  assert.equal(forms.length, 48);
  for (const geo of forms) {
    assert.ok(geo.index.count > 3000 && geo.index.count < 9000);
    assert.ok(Math.max(...geo.index.array) < geo.attributes.position.count);
    assert.ok(Math.max(...geo.attributes.skinIndex.array) < 15);
    const w = geo.attributes.skinWeight.array;
    for (let i = 0; i < w.length; i += 4)
      assert.ok(Math.abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 1) < 1e-5);
  }
});
test('Monument studies are indexed and all four sides use distinct relief panels', async () => {
  const shapes = await Promise.all(
    ['people', 'visages', 'portraitShade'].map(async (name) =>
      bytes(await readFile('public/visitors/' + name + '.bin')),
    ),
  );
  const cast = castRosa(
    {
      sculpture: bytes(gunzipSync(await readFile('public/assets/rosa.bin'))),
      relief: bytes(await readFile('public/assets/rosa-frieze.bin')),
    },
    readPeople(...shapes),
  );
  assert.equal(views[147].name, 'Il cavallo di Ercole Rosa');
  for (const geo of [cast.horse, cast.lion, ...cast.sides]) {
    geo.computeBoundingBox();
    assert.ok(Number.isFinite(geo.boundingBox.min.y));
    assert.ok(geo.index.count > 80000);
    assert.ok(geo.index.array.every((x) => x < geo.attributes.position.count));
  }
  assert.equal(new Set(cast.sides.map((g) => g.attributes.uv.getY(0))).size, 4);
});

test('The city can cull the apron independently of the eastern façades', async () => {
  const { Yard } = await import('../src/masonry.ts');
  const yard = new Yard({}, null);
  yard.zone = 'city';
  yard.box('pietra', 0, 6, -177, 1, 2, 3);
  yard.at([0, 0, 107], Math.PI, () => yard.box('pietra', 0, 2, 0, 1, 2, 3));
  assert.equal(yard.batches.size, 2);
  const batches = [...yard.batches.values()];
  assert.equal(batches[0].geo, batches[1].geo);
  assert.deepEqual(
    batches.map((b) => b.matrices[0].elements[14]),
    [-177, 107],
  );
});

test('Covered seating leaves both the arcade and the open promenade walkable', async () => {
  const { terrace } = await import('../src/streets.ts');
  const city = JSON.parse(await readFile('public/milano.json', 'utf8'));
  prepare(city.buildings);
  for (let i = 0; i < terrace.count; i++) {
    const z = terrace.start + i * terrace.pitch;
    assert.ok(cityBlocked(terrace.x, z));
    assert.ok(cityBlocked(terrace.x + 1.85, z));
    assert.ok(!cityBlocked(-56, z));
    assert.ok(!cityBlocked(-68, z));
  }
});
