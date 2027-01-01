import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
const expected = 41;
const grades = JSON.parse(await fs.readFile('research/building/assessment.json', 'utf8'));
const total = grades.reduce(
  (sum, [, max, points]) => {
    assert.ok(points >= 0 && max >= points);
    return [sum[0] + max, sum[1] + points];
  },
  [0, 0],
);
assert.equal(total[0], 100);
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url());
    });
    await page.goto((process.env.URL || 'http://127.0.0.1:5186/') + 'research/building/?view=124');
    await page.waitForSelector('#list button', { timeout: 5500 });
    assert.equal(await page.locator('#results article').count(), grades.length);
    assert.ok((await page.locator('#total').innerText()).includes(total[1] + ' / 100'));
    assert.ok((await page.locator('#model').getAttribute('src')).endsWith('124.jpg'));
    const buttons = page.locator('#list button');
    assert.equal(await buttons.count(), expected);
    assert.equal(await page.locator('#walks h3').count(), 5);
    assert.equal(await page.locator('#walks p').count(), 20);
    assert.equal(await page.locator('#rounds span').count(), 6);
    assert.equal(await page.locator('#walks details').count(), 20);
    const record = page.locator('#walks details').first();
    await record.locator('summary').click();
    await record.locator('input').fill('415');
    assert.match(await record.locator('output').innerText(), /第 415 \/ 1200 幀/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await record.locator('summary').click();
    const seen = new Set();
    await page.locator('video').evaluate(async (movie) => {
      movie.load();
      await new Promise((resolve, reject) => {
        movie.onloadedmetadata = resolve;
        movie.onerror = () => reject(Error('Video unavailable'));
      });
      if (!(movie.duration > 5 && movie.videoWidth >= 1280)) throw Error('Invalid movie');
    });
    for (let j = 0; j < expected; j += 1) {
      await buttons.nth(j).click();
      const id = new URL(page.url()).searchParams.get('view');
      seen.add(id);
      const path = new URL(await page.locator('#photoLink').getAttribute('href'), page.url());
      assert.ok(path.pathname.startsWith('/references/'));
      await fs.access('.' + path.pathname);
      await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
      assert.equal(await page.locator('#model').getAttribute('src'), 'plates/' + id + '.jpg');
      assert.ok((await page.locator('#scene').getAttribute('href')).endsWith('view=' + id));
      assert.match(await page.locator('#source').getAttribute('href'), /^https:/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    assert.equal(seen.size, expected);
    await page.click('#next');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
    await page.screenshot({ path: 'tmp/building/gallery-' + width + '.jpg', quality: 90 });
    console.log(width, seen.size, total, errors.length);
    await page.goto((process.env.URL || 'http://127.0.0.1:5186/') + 'research/detail/alignment.html');
    await page.waitForSelector('#features tr');
    for (const [index, count] of [13, 11, 9].entries()) {
      await page.selectOption('#file', { index });
      await page.evaluate(() => document.getElementById('shot').decode());
      assert.equal(await page.locator('#features tr').count(), count);
      const score = await page.innerText('#score');
      await page.click('#before');
      assert.notEqual(await page.innerText('#score'), score);
      await page.click('#after');
      assert.equal(await page.innerText('#score'), score);
      await page.check('#control');
      assert.equal(await page.locator('#marks rect').count(), index === 2 ? 8 : 10);
      await page.locator('#features tr').first().click();
      assert.equal(await page.locator('#marks line').count(), 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.screenshot({ path: 'tmp/medici/alignment-' + width + '.jpg' });
    await page.goto((process.env.URL || 'http://127.0.0.1:5186/') + 'research/detail/light/');
    await page.waitForSelector('#rows button');
    assert.equal(await page.locator('#rows button').count(), 7);
    const final = Number(await page.innerText('#measure'));
    await page.click('[data-stage=before]');
    const before = Number(await page.innerText('#measure'));
    await page.click('[data-stage=first]');
    const first = Number(await page.innerText('#measure'));
    assert.ok(final < first && first < before);
    await page.click('[data-stage=final]');
    await page.click('[data-area=pierLeft]');
    assert.equal(await page.locator('svg rect').count(), 2);
    await page.locator('.track input').fill('62');
    assert.equal(
      await page.locator('#stage').evaluate((node) => node.style.getPropertyValue('--x')),
      '62%',
    );
    await page.evaluate(() => Promise.all(Array.from(document.images, (img) => img.decode())));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: 'tmp/medici/nave-light-' + width + '.jpg', fullPage: true });
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
