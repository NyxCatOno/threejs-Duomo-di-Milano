import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import assert from 'node:assert/strict';
const base = process.env.URL || 'http://127.0.0.1:5186/';
const label = process.argv[2] || 'after';
const dir = 'research/walk';
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const result = [];
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() =>
    localStorage.setItem(
      'milano.render',
      JSON.stringify({ mode: 2, auto: false, people: 6, shadow: 0, detail: 0, scale: 0 }),
    ),
  );
  await page.goto(base + '?qa=1&hold=1&hour=16.4');
  await page.waitForSelector('#ui:not([hidden])');
  for (const n of [1, 3, 4, 7, 91]) {
    if (n !== 1) {
      await page.keyboard.press('h');
      await page.click('#views');
      await page
        .locator('.place')
        .nth(n - 1)
        .click();
    }
    await page.keyboard.press('h');
    await page.waitForTimeout(1850);
    const sample = await page.evaluate(async () => {
      const c = document.querySelector('canvas');
      const start = Number(c.dataset.draws);
      const t = performance.now();
      await new Promise((r) => setTimeout(r, 1800));
      return {
        w: c.width,
        h: c.height,
        ms: Math.round(performance.now() - t),
        draws: Number(c.dataset.draws) - start,
      };
    });
    assert.ok(sample.w === 1920 && sample.h === 1080);
    const data = await page.screenshot({ path: 'tmp/' + label + '-' + n + '.png' });
    const hash = createHash('sha256')
      .update(await sharp(data).removeAlpha().raw().toBuffer())
      .digest('hex');
    const start = Number(await page.getAttribute('canvas', 'data-draws'));
    const pos = await page.getAttribute('canvas', 'data-xyz');
    await page.keyboard.down('s');
    await page.waitForTimeout(1500);
    await page.keyboard.up('s');
    const active = Number(await page.getAttribute('canvas', 'data-draws')) - start;
    assert.notEqual(await page.getAttribute('canvas', 'data-xyz'), pos);
    assert.ok(active > 4);
    result.push({ view: n, ...sample, hash, active });
    console.log(n, 'idle', sample.draws, 'moving', active);
  }
  assert.deepEqual(errors, []);
  await fs.writeFile(dir + '/' + label + '.json', JSON.stringify(result, null, 2) + '\n');
} finally {
  await browser.close();
}
