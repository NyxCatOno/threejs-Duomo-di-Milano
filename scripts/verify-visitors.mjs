import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import sharp from 'sharp';

const root = process.env.URL || 'http://127.0.0.1:5186/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const errors = [];
const schema = [];
try {
  const dir = 'research/fidelity/';
  await fs.mkdir(dir, { recursive: true });
  for (const gl of [0, 1]) {
    const page = await browser.newPage({
      viewport: gl ? { width: 390, height: 844 } : { width: 1376, height: 806 },
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200));
    });
    await page.goto(root + '?view=106&mode=2&lang=0&hold=1&qa=1&hour=15&gl=' + gl);
    const canvas = page.locator('#world');
    const time = () => canvas.evaluate((c) => Number(c.dataset.pedestrians));
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('milano.render')));
    const setting = (text) => page.getByRole('button').filter({ hasText: text }).first().click();
    const input = async (name, value) => {
      const target = page.locator('label').filter({ hasText: name }).locator('input');
      await target.evaluate((e, v) => {
        e.value = String(v);
        e.dispatchEvent(new Event('input', { bubbles: true }));
      }, value);
    };
    const ready = () => page.waitForSelector('#ui:not([hidden])', { timeout: 50000 });
    const record = async (label) => {
      await page.waitForTimeout(500);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: dir + label + gl + '.jpg', quality: 91 });
    };
    await ready();
    const frame = () => canvas.screenshot({ type: 'png' });
    await page.keyboard.press('h');
    await page.waitForTimeout(610);
    const start = await time(),
      photo = await frame();
    await page.waitForTimeout(1560);
    const end = await time(),
      next = await frame();
    assert.ok(end - start > 0.25);
    const a = await sharp(photo).resize(360).greyscale().raw().toBuffer();
    const b = await sharp(next).resize(360).greyscale().raw().toBuffer();
    const changed = a.reduce((n, x, i) => n + Number(Math.abs(x - b[i]) > 19), 0);
    assert.ok(changed > 95);
    for (const [i, pic] of [photo, next].entries())
      await sharp(pic)
        .jpeg({ quality: 94 })
        .toFile(dir + 'walk' + gl + '-' + i + '.jpg');
    await page.keyboard.press('h');
    await page.click('#settings');
    await setting('廣場動態');
    await input('廣場行人', 24);
    await input('動作速度', 0);
    await page.locator('label').filter({ hasText: '抬頭觀賞' }).locator('input').uncheck();
    await record('activity');
    let t = await time();
    await page.waitForTimeout(620);
    assert.equal(await time(), t);
    const config = await saved();
    assert.equal(config.speed, 0);
    assert.equal(config.people, 24);
    assert.equal(config.look, false);
    await input('廣場行人', 0);
    await input('動作速度', 105);
    t = await time();
    await page.waitForTimeout(550);
    assert.equal(await time(), t);
    await setting('還原此頁預設值');
    assert.equal((await saved()).people, 96);
    assert.equal((await saved()).speed, 100);
    await setting('← 探索設定');
    await setting('建築光影與材質');
    await input('彩窗透光', 75);
    await input('空氣霧度', 0);
    await page
      .locator('label')
      .filter({ hasText: '斜角過濾' })
      .locator('select')
      .selectOption({ index: 2 });
    await record('lighting');
    await setting('← 探索設定');
    await setting('步行與視角');
    await input('步行速度', 155);
    await input('步伐起伏', 0);
    await record('motion');
    await page.reload();
    await ready();
    const reloaded = await saved();
    assert.equal(reloaded.glass, 75);
    assert.equal(reloaded.haze, 0);
    assert.equal(reloaded.filter, 4);
    assert.equal(reloaded.walking, 155);
    assert.equal(reloaded.sway, 0);
    await page.click('#settings');
    await setting('步行與視角');
    await setting('還原此頁預設值');
    assert.equal((await saved()).walking, 100);
    assert.equal((await saved()).filter, 4);
    await setting('← 探索設定');
    await setting('建築光影與材質');
    await setting('還原此頁預設值');
    assert.equal((await saved()).filter, 8);
    assert.equal((await saved()).glass, 100);
    schema.push({
      gl,
      width: page.viewportSize().width,
      changed,
      start,
      end,
      persistence: true,
      reset: true,
    });
    console.log(schema.at(-1));
    await page.close();
  }
  assert.deepEqual(errors, []);
  await fs.writeFile(dir + 'visitors.json', JSON.stringify(schema, null, 2) + '\n');
} finally {
  await browser.close();
}
