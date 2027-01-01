import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import assert from 'node:assert/strict';

const root = process.env.URL || 'http://127.0.0.1:5186/';
const references = JSON.parse(await fs.readFile('research/registration.json', 'utf8'));
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 250));
  });
  for (const { file, width, height, view } of references) {
    await page.setViewportSize({ width: width * 2, height: height * 2 });
    await page.goto(root + '?ref=' + file + '&mode=3&population=0');
    await page.waitForSelector('#ui:not([hidden])');
    assert.equal(parseInt(await page.locator('#count').innerText(), 10), view);
    await page.keyboard.press('h');
    await page.waitForTimeout(850);
    await page.screenshot({ path: 'research/views/registered-' + file + '.jpg', quality: 96 });
    console.log(file, await page.locator('#stats').textContent());
    if (['facade', 'Door'].includes(file)) {
      await page.keyboard.press('l');
      await page.keyboard.press('l');
      await page.keyboard.press('l');
      await page.keyboard.press('l');
      await page.waitForTimeout(410);
      await page.screenshot({ path: 'research/views/lit-' + file + '.jpg', quality: 96 });
    }
  }
  for (const src of JSON.parse(await fs.readFile('references/sources.json', 'utf8'))) {
    await sharp('references/' + src.file + '.jpg')
      .autoOrient()
      .resize({ width: 1280, height: 1420, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 91 })
      .toFile('research/views/photo-' + src.file + '.jpg');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
