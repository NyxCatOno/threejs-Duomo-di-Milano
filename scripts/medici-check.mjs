// QA protocol. The two full and the two optimized captures are compared
// separately. A mismatch within a pair is still a failure of repeatability.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const root = process.env.URL || 'http://127.0.0.1:5187/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-webgpu', '--use-angle=metal'],
});
const rows = [],
  errors = [];
const dir = 'tmp/medici/fixed/';
const render = async (p, partial) => {
  return p.evaluate(async (active) => {
    const canvas = document.querySelector('canvas#world');
    canvas.dispatchEvent(new CustomEvent('compare-ranges', { detail: active }));
    for (let n = 0; n < 7; n++) await new Promise(requestAnimationFrame);
    const { triangles, calls, xyz } = canvas.dataset;
    return { triangles: +triangles, calls: +calls, xyz };
  }, partial);
};
const diff = (a, b) => {
  let changed = 0,
    max = 0;
  assert.equal(a.length, b.length);
  for (let n = 0; n < a.length; n += 3) {
    const delta = Math.max(
      Math.abs(a[n] - b[n]),
      Math.abs(a[n + 1] - b[n + 1]),
      Math.abs(a[n + 2] - b[n + 2]),
    );
    if (delta) changed++;
    max = Math.max(max, delta);
  }
  return { changed, max };
};
try {
  await mkdir(dir, { recursive: true });
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200));
  });
  await p.goto(
    root +
      '?view=143&fixed=1&mode=2&qa=1&continuous=1&pair=1&date=2025-06-04&hour=16.4&hold=1&population=6&pace=0',
  );
  await p.waitForSelector('#ui:not([hidden])', { timeout: 42000 });
  for (const view of [143, 144, 145, 146, 147, 3, 31, 28, 41, 51, 125, 132, 128, 130]) {
    if (view !== 143) {
      await p.keyboard.press('h');
      await p.click('#views');
      await p
        .locator('.place')
        .nth(view - 1)
        .click();
    }
    await p.keyboard.press('h');
    await p.waitForTimeout(view === 143 ? 1950 : 770);
    const shots = [],
      stats = [];
    for (const flag of [false, false, true, true]) {
      const state = await render(p, flag);
      stats.push(state);
      const png = await p.screenshot({ path: dir + view + '-' + shots.length + '.png' });
      const raw = await sharp(png).removeAlpha().raw().toBuffer();
      assert.equal(raw.length, 1920 * 1080 * 3);
      shots.push(raw);
    }
    assert.equal(new Set(stats.map((s) => s.xyz)).size, 1);
    const row = {
      view,
      stats,
      triangles: [stats[0].triangles, stats[2].triangles],
      pixels: 1920 * 1080,
      repeatedFull: diff(shots[0], shots[1]),
      repeatedOptimized: diff(shots[2], shots[3]),
      ...diff(shots[1], shots[2]),
      second: diff(shots[0], shots[3]),
    };
    console.log(
      view,
      row.repeatedFull.changed,
      row.changed,
      row.repeatedOptimized.changed,
      row.second.changed,
      row.triangles,
    );
    rows.push(row);
  }
  await writeFile(
    'research/detail/medici-stills.json',
    JSON.stringify({ rows, errors }, null, 2) + '\n',
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
