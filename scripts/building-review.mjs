import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const [dir, ...views] = process.argv.slice(2);
assert.match(dir, /^[a-zA-Z0-9-]+$/);
const dest = 'tmp/building/' + dir;
await fs.mkdir(dest, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => {
    console.error(e.message.slice(0, 370));
    errors.push(e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && errors.length < 6) {
      console.error(m.text().slice(0, 400));
      errors.push(m.text().slice(0, 180));
    }
  });
  await page.goto(
    (process.env.URL || 'http://127.0.0.1:5186/') +
      '?mode=2&view=' +
      views[0] +
      '&fixed=1&hour=' +
      (process.env.HOUR || '15') +
      '&date=' +
      (process.env.DAY || '2025-06-04') +
      '&hold=1&qa=1&population=6&pace=0' +
      (process.env.PARAM || ''),
  );
  await page.waitForSelector('#ui:not([hidden])', { timeout: 36000 });
  for (const [i, id] of views.entries()) {
    if (i) {
      await page.keyboard.press('h');
      await page.click('#views');
      await page
        .locator('.place')
        .nth(Number(id) - 1)
        .click();
    }
    await page.keyboard.press('h');
    await page.waitForTimeout(i ? 910 : 2400);
    await page.screenshot({ path: dest + '/' + id + '.jpg', quality: 96 });
    const { xyz, calls, triangles } = await page
      .locator('canvas#world')
      .evaluate((e) => ({ ...e.dataset }));
    console.log(id, xyz, calls, triangles);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
