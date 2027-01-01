import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const root = process.env.URL || 'http://127.0.0.1:5186/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url() + ' ' + res.status());
  });
  for (const backend of ['gpu', 'gl']) {
    await page.goto(root + '?view=81&hour=9.5&mode=2' + (backend === 'gl' ? '&gl=1' : ''));
    await page.waitForSelector('#ui:not([hidden])');
    await page.keyboard.press('h');
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'research/views/' + backend + 'apse.jpg', quality: 95 });
  }
  await page.goto(root + 'research/compare.html');
  await page.waitForSelector('#title:not(:empty)');
  const count = await page.locator('#pair option').count();
  assert.equal(count, 26);
  const paths = [];
  for (let i = 0; i < count; i += 1) {
    await page.selectOption('#pair', String(i));
    const modes = await page.locator('#variant option').count();
    for (let j = 0; j < modes; j += 1) {
      await page.selectOption('#variant', { index: j });
      const item = await page.evaluate(async () => {
        const images = Array.from(document.querySelectorAll('figure img'));
        await Promise.all(images.map((img) => img.decode()));
        return images.map((img) => [img.getAttribute('src'), img.naturalWidth]);
      });
      paths.push(item);
    }
  }
  await page.selectOption('#pair', '0');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'tmp/comparison.png', fullPage: true });
  console.log('Comparisons', count, 'variants', paths.length);
  await page.goto(root + 'references/');
  await page.waitForSelector('article');
  await page.locator('#term').fill('Julian Lupyan');
  assert.equal(await page.locator('article').count(), 12);
  await page.locator('#term').fill('');
  await page.selectOption('#mode', 'all');
  await page.locator('#next').click();
  assert.match(await page.locator('#current').innerText(), /^2 /);
  await page.selectOption('#mode', 'source');
  const checkArchive = async () =>
    page.evaluate(async () => {
      const images = [...document.querySelectorAll('article img')];
      images.forEach((img) => {
        img.loading = 'eager';
      });
      await Promise.all(images.map((pic) => pic.decode()));
      return images.map((pic) => pic.getAttribute('src'));
    });
  const archive = await checkArchive();
  await page.screenshot({ path: 'tmp/archive.png' });
  if (await page.locator('#next').isEnabled()) {
    await page.locator('#next').click();
    archive.push(...(await checkArchive()));
  }
  const sources = JSON.parse(await fs.readFile('references/sources.json', 'utf8'));
  assert.equal(new Set(archive).size, sources.length);
  assert.ok(archive.every((path) => path.includes('views/photo-')));
  console.log(await page.locator('#summary').innerText());
  await page.goto(root + 'research/matches.html');
  await page.waitForSelector('canvas');
  assert.equal(await page.locator('figure').count(), 3);
  for (const mode of ['test', 'discard', 'all', 'keep']) {
    await page.selectOption('#group', mode);
    await page.click('#next');
    assert.match(await page.locator('output').innerText(), /^2 /);
    await page.click('#prev');
  }
  await page
    .locator('canvas')
    .nth(1)
    .click({ position: { x: 158, y: 203 } });
  console.log(await page.locator('#summary').innerText());
  await page.screenshot({ path: 'tmp/photogrammetry.jpg', quality: 92, fullPage: true });
  await fs.writeFile('research/views/comparisons.json', JSON.stringify(paths, null, 2));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
