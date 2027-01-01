// Wall-clock browser presentation cadence with fixed camera presets, then live walking.
// Deliberately keep the same render size, detail, visitors, shadows, light and continuous rendering.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
const url = process.env.URL || 'http://127.0.0.1:5186/';
const [name = 'sample', widthArg = '1920', nArg = '120', ...rest] = process.argv.slice(2);
const selected = rest.length ? rest.map(Number) : [3, 28, 31, 41, 51];
const width = Number(widthArg);
const height = (width * 9) / 16;
const mode = width >= 3840 ? 3 : Number(process.env.MODE || 2);
const frames = Number(nArg);
const dir = 'tmp/architect/' + name;
const errors = [];
const rows = [];
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
try {
  const p = await browser.newPage({ viewport: { width, height } });
  p.on('pageerror', (e) => {
    console.error(e.message.slice(0, 192));
    errors.push(e.message.slice(0, 150));
  });
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 150));
      console.error(errors.at(-1));
    }
  });
  await p.addInitScript(
    (mode) =>
      localStorage.setItem(
        'milano.render',
        JSON.stringify({ mode, auto: false, people: 6, shadow: 0, detail: 0, scale: 0, stats: false }),
      ),
    mode,
  );
  await p.goto(
    url +
      '?continuous=1&qa=1&date=2025-06-04&hour=16.4&hold=1&view=' +
      selected[0] +
      (process.env.PARAM || ''),
  );
  await p.waitForSelector('#ui:not([hidden])', { timeout: 35000 });
  async function measure(view, walk) {
    const record = await p.evaluate(
      async ({ frames, walk }) => {
        const gl = document.getElementById('world');
        await new Promise(requestAnimationFrame);
        const begin = globalThis.performance.now();
        const start = gl.dataset.xyz;
        const initial = Number(gl.dataset.draws);
        let last = begin;
        const intervals = [];
        if (walk) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
        for (let j = 0; j < frames; j += 1) {
          await new Promise(requestAnimationFrame);
          const now = performance.now();
          intervals.push(now - last);
          last = now;
        }
        const count = Number(gl.dataset.draws) - initial;
        if (walk) window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }));
        intervals.sort((a, b) => a - b);
        return {
          backend: document.getElementById('stats').textContent.trim().split(/\s/)[0],
          seconds: +((last - begin) / 1000).toFixed(4),
          p50: +intervals[Math.floor(frames * 0.5)].toFixed(2),
          start,
          end: gl.dataset.xyz,
          draws: count,
          w: gl.width,
          h: gl.height,
          fps: +((count * 1000) / (last - begin)).toFixed(2),
          p95: +intervals[Math.floor(frames * 0.95)].toFixed(2),
          triangles: gl.dataset.triangles,
          calls: gl.dataset.calls,
        };
      },
      { frames, walk },
    );
    assert.equal(record.w, width);
    assert.equal(record.h, height);
    assert.equal(record.draws, frames);
    assert.equal(record.backend, 'WebGPU');
    if (walk) assert.notEqual(record.start, record.end);
    const row = { view, walk, ...record };

    if (!walk) {
      const bytes = await p.screenshot({ path: dir + '/' + view + '.png' });
      const rgb = await sharp(bytes).removeAlpha().raw().toBuffer();
      row.hash = createHash('sha256').update(rgb).digest('hex');
    }
    console.log(
      view,
      walk ? 'walking' : 'still',
      record.fps,
      record.p95,
      record.triangles || '',
      record.calls || '',
    );
    rows.push(row);
  }
  for (const [i, n] of selected.entries()) {
    if (i) {
      await p.keyboard.press('h');
      await p.click('#views');
      await p
        .locator('.place')
        .nth(n - 1)
        .click();
    }
    await p.keyboard.press('h');
    await p.waitForTimeout(Number(process.env.WARM || 1250));
    await measure(n, false);
    if (!process.env.STILL && [3, 28, 31, 41].includes(n)) await measure(n, true);
  }
  await fs.writeFile(
    dir + '/stats.json',
    JSON.stringify(
      { browser: browser.version(), frames, mode, parameters: process.env.PARAM || '', rows, errors },
      null,
      2,
    ) + '\n',
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
