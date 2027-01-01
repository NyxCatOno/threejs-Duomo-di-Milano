import fs from 'node:fs/promises';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
// Fixed canvas by disabling adaptive scale. Time the interval between submissions.
// This is not a GPU timestamp benchmark.
const base = process.env.URL || 'http://127.0.0.1:5186/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const result = { browser: browser.version(), errors: [], profiles: [] };
try {
  for (const [mode, width, height] of [
    [1, 1920, 1080],
    [2, 2560, 1440],
    [3, 3840, 2160],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on('pageerror', (e) => result.errors.push(e.message));
    await page.addInitScript(() =>
      localStorage.setItem(
        'milano.render',
        JSON.stringify({ mode: 2, auto: false, scale: 0, shadow: 0, detail: 0, people: 6 }),
      ),
    );
    await page.goto(base + '?mode=' + mode + '&hour=16.4&hold=1&continuous=1');
    await page.waitForSelector('#ui:not([hidden])');
    for (const view of [1, 3, 4, 13, 41]) {
      if (view !== 1) {
        await page.keyboard.press('h');
        await page.click('#views');
        await page
          .locator('.place')
          .nth(view - 1)
          .click();
      }
      await page.keyboard.press('h');
      await page.waitForTimeout(850);
      const frame = await page.evaluate(async () => {
        const intervals = [];
        let start = await new Promise(requestAnimationFrame);
        for (let i = 0; i < 90; i += 1) {
          const t = await new Promise(requestAnimationFrame);
          intervals.push(t - start);
          start = t;
        }
        const canvas = document.querySelector('canvas');
        const ms = intervals.reduce((a, b) => a + b) / intervals.length;
        intervals.sort((a, b) => a - b);
        return {
          width: canvas.width,
          height: canvas.height,
          fps: +(1000 / ms).toFixed(2),
          p95: +intervals[85].toFixed(2),
          backend: document.querySelector('#stats').innerText.split(' ')[0],
        };
      });
      assert.equal(width, frame.width);
      assert.equal(height, frame.height);
      result.profiles.push({ mode, view, ...frame });
      console.log(mode, view, frame.fps, frame.p95);
    }
    await page.close();
  }
  await fs.writeFile('research/views/fixed.json', JSON.stringify(result, null, 2));
  assert.deepEqual(result.errors, []);
} finally {
  await browser.close();
}
