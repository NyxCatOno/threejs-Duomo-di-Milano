import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome' });
const url = process.env.URL || 'http://127.0.0.1:5186/';
const errors = [];
try {
  const listing = JSON.parse(await readFile('research/fidelity/spires-index/index.json', 'utf8'));
  assert.equal(listing.length, 115);
  for (const [width, height] of [
    [1420, 936],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto(url + 'research/fidelity/');
    await page.waitForSelector('article');
    const layout = async () => {
      await page.evaluate(() =>
        Promise.all([...document.querySelectorAll('figure img')].map((img) => img.decode())),
      );
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    };
    await layout();
    assert.equal(await page.locator('article').count(), 115);
    assert.equal(await page.locator('#phase option').count(), 9);
    assert.equal(await page.locator('#places button').count(), 5);
    await page.screenshot({ path: 'tmp/fidelity/compare' + width + '.jpg', quality: 92 });
    for (const button of await page.locator('#places button').all()) {
      await button.click();
      const frame = new URL(await page.locator('#frame').getAttribute('href'), page.url());
      assert.equal(frame.searchParams.get('ref'), await button.getAttribute('data-file'));
      assert.equal(
        frame.searchParams.get('hour'),
        ['facade', 'Door'].includes(frame.searchParams.get('ref')) ? '16' : null,
      );
      for (let phase = 1; phase <= 9; phase += 1) {
        await page.selectOption('#phase', String(phase));
        await layout();
      }
    }
    await page.uncheck('#compare');
    assert.equal(await page.locator('#part button').count(), 8);
    for (const button of await page.locator('#part button').all()) {
      await button.click();
      await page.evaluate(() =>
        Promise.all([...document.querySelectorAll('#diptych img')].map((img) => img.decode())),
      );
      await layout();
    }
    assert.equal(await page.locator('figure:visible').count(), 2);
    await page.locator('summary').click();
    await layout();
    await page.locator('#lookup').fill('G5');
    assert.equal(await page.locator('article').count(), 1);
    assert.equal(
      await page.locator('article a').last().getAttribute('href'),
      listing.find((row) => row.id === 5).source,
    );
    await page.locator('#lookup').fill('');
    await page.selectOption('#kind', '依圖建模');
    assert.equal(await page.locator('article').count(), 96);
    await page.selectOption('#kind', '');
    await page.evaluate(() =>
      Promise.all(
        [...document.querySelectorAll('article img')].map((img) => {
          img.loading = 'eager';
          return img.decode();
        }),
      ),
    );
    await page.locator('#towers').scrollIntoViewIfNeeded();
    await layout();
    await page.screenshot({ path: 'tmp/fidelity/index' + width + '.jpg', quality: 91 });
    console.log(width, 'verified 45 comparisons, 8 details and 115 spires');
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
