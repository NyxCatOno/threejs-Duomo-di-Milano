import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const root = process.env.URL || 'http://127.0.0.1:5186/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const saved = JSON.stringify({
  mode: 1,
  auto: true,
  scale: 73,
  shadow: 1024,
  detail: 50,
  people: 6,
  stats: false,
});
const errors = [];
try {
  for (const backend of ['WebGPU', 'WebGL']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((s) => localStorage.setItem('milano.render', s), saved);
    await page.goto(
      root +
        '?view=3&mode=2&fixed=1&date=2025-06-04&hour=16.4&hold=1&qa=1' +
        (backend === 'WebGL' ? '&gl=1' : ''),
    );
    await page.waitForSelector('#ui:not([hidden])');
    await page.waitForTimeout(1200);
    const position = () => page.locator('#world').getAttribute('data-xyz');
    const initial = await position();
    await page.keyboard.down('w');
    await page.waitForTimeout(400);
    await page.keyboard.up('w');
    const end = await position();
    assert.ok(initial && end && initial !== end);
    const canvas = await page.locator('#world').evaluate((el) => [el.width, el.height]);
    assert.deepEqual(canvas, [1280, 720]);
    const stats = await page.locator('#stats').textContent();
    assert.ok(stats.trim().startsWith(backend), stats);
    assert.equal(await page.evaluate(() => localStorage.getItem('milano.render')), saved);
    console.log(backend, canvas, initial, end);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
