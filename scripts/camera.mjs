import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs/promises';
await fs.mkdir('tmp', { recursive: true });
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, acceptDownloads: true });
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.warn(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
      console.log(m.text().slice(0, 300));
    }
  });
  await page.goto((process.env.URL || 'http://127.0.0.1:5186/') + '?view=1&hold=1');
  await page.waitForSelector('#ui:not([hidden])');
  await page.click('#photo');
  for (const w of [3840, 7680]) {
    await page
      .locator('select')
      .last()
      .selectOption({ index: Number(w === 7680) });
    const event = page.waitForEvent('download', { timeout: 110000 });
    await page.getByText('拍攝 PNG').click();
    const photo = await event;
    const path = 'tmp/' + w + '.png';
    await photo.saveAs(path);
    const m = await sharp(path).metadata();
    console.log('Capture', m.width, m.height);
    assert.equal(m.width, w);
    assert.equal(m.height, (w * 9) / 16);
    await sharp(path)
      .resize(1080)
      .toFile('tmp/thumb' + w + '.jpg');
  }
  await page.click('#close');
  await page.click('#sky');
  const sel = page.locator('select').last();
  for (const i of [4, 6, 3, 5, 2, 1, 0]) {
    await sel.selectOption({ index: i });
    await page.waitForTimeout(180);
  }
  await page.click('#close');
  await page.click('#settings');
  for (const i of [0, 1, 2, 3]) {
    await page.locator('[data-quality="' + i + '"]').click();
    assert.equal(await page.locator('#quality').inputValue(), String([0, 50, 75, 100][i]));
    assert.equal(await page.locator('[data-adaptive="true"]').isDisabled(), false);
    if (i === 3)
      assert.equal(await page.locator('[data-adaptive="false"]').getAttribute('aria-pressed'), 'true');
    await page.waitForTimeout(580);
  }
  await page.locator('select').first().selectOption({ index: 1 });
  await page.locator('select').first().selectOption({ index: 2 });
  await page.click('#close');
  await page.keyboard.press('h');
  assert.ok(!(await page.isVisible('#ui')));
  await page.keyboard.press('h');
  await page.keyboard.press('f');
  await page.keyboard.down('w');
  await page.waitForTimeout(350);
  await page.keyboard.up('w');
  await page.keyboard.press('f');
  await page.keyboard.press('p');
  await page.keyboard.press('m');
  await page.keyboard.press('l');
  console.log('Controls OK');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
