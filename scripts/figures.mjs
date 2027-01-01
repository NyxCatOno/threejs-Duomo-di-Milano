import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const root = process.env.URL || 'http://127.0.0.1:5186/';
const ids = [10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 91, 90, 89, 88, 87, 114, 113, 112, 111, 110];
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 640 } });
  const photos = [],
    errors = [],
    meshes = new Set();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.url().endsWith('-142.bin') && r.ok()) meshes.add(r.url());
  });
  await page.goto(root + '?hour=12.5&mode=2');
  await page.waitForSelector('#ui:not([hidden])');
  for (const [i, id] of ids.entries()) {
    if (i) await page.keyboard.press('h');
    await page.click('#views');
    await page.click('#spires');
    await page.fill('#search', 'G' + id);
    await page.locator('.place').click();
    assert.equal(new URL(page.url()).searchParams.get('g'), String(id));
    await page.keyboard.press('h');
    await page.waitForTimeout(430);
    const f = await page.screenshot({ type: 'jpeg', quality: 93 });
    photos.push({
      input: await sharp(f).resize(250).jpeg().toBuffer(),
      left: (i % 5) * 250,
      top: Math.floor(i / 5) * 200,
    });
  }
  await sharp({ create: { width: 1250, height: 800, channels: 3, background: '#222' } })
    .composite(photos)
    .jpeg({ quality: 94 })
    .toFile('research/views/figures.jpg');
  await fs.writeFile(
    'research/views/figures.json',
    JSON.stringify({ ids, meshes: meshes.size, errors }, null, 2),
  );
  console.log(
    'Visited',
    ids.length,
    'Decoded tile requests',
    meshes.size,
    'page errors',
    errors.length,
  );
  assert.equal(meshes.size, 20);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
