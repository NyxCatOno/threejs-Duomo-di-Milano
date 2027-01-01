import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const root = process.env.URL || 'http://127.0.0.1:5186/';
const b = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  await fs.mkdir('tmp/architect', { recursive: true });
  for (const [width, height] of [
    [1440, 980],
    [390, 844],
  ]) {
    const p = await b.newPage({ viewport: { width, height } });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.goto(root + 'research/architecture/');
    await p.waitForSelector('#regions button');
    await p.check('#markers');
    let total = 0;
    for (const region of await p.locator('#regions button').all()) {
      await region.click();
      const name = await region.getAttribute('data-name');
      const rows = await p.locator('#measure tr').count();
      total += rows;
      assert.equal(await p.locator('#field .point').count(), rows);
      assert.equal(await p.locator('#sim .point').count(), rows);
      for (const variant of ['old', 'new']) {
        await p.click('#' + variant);
        await p.evaluate(() => Promise.all(Array.from(document.images, (x) => x.decode())));
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        const src = await p.locator('#model').getAttribute('src');
        assert.equal(src.includes('before/'), variant === 'old');
      }
      await p.locator('#measure tr').first().click();
      assert.equal(await p.locator('.point.active').count(), 2);
      if ((name === 'roof' && width > 700) || (name === 'nave' && width < 700)) {
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.screenshot({ path: 'tmp/architect/sheet-' + width + '.jpg' });
      }
    }
    assert.equal(total, 42);
    await p.goto(root + 'research/architecture/section.html');
    await p.waitForSelector('tbody tr');
    await p.locator('img').evaluate((x) => x.decode());
    assert.equal(await p.locator('tbody tr').count(), 7);
    assert.equal(await p.locator('svg circle').count(), 14);
    await p.click('#before');
    await p.locator('tbody tr').first().click();
    assert.equal(await p.locator('svg circle').count(), 2);
    await p.click('#plain');
    assert.equal(await p.locator('svg circle').count(), 0);
    await p.click('#after');
    await p.locator('tbody tr').first().click();
    assert.equal(await p.locator('svg circle').count(), 14);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.screenshot({ path: 'tmp/architect/section-' + width + '.jpg', fullPage: true });
    await p.close();
    console.log(width, total, 'points verified');
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
