import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
await fs.mkdir('tmp', { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const base = process.env.URL || 'http://127.0.0.1:5186/';
const mode = process.argv[2] || 'gpu';
const errors = [];
try {
  const mobile = mode === 'mobile';
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: mobile,
  });
  page.on('pageerror', (e) => {
    errors.push(String(e));
    console.error(e.stack?.slice(0, 500));
  });
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && errors.length < 16) {
      errors.push(m.text().slice(0, 370));
      console.log(m.type(), m.text().slice(0, 520));
    }
  });
  await page.goto(base + '?hold=1' + (mode === 'gl' ? '&gl=1' : ''));
  await page.waitForSelector('#ui:not([hidden])', { timeout: 30000 });
  const shot = async (n) => {
    await page.waitForTimeout(700);
    await page.screenshot({ path: 'tmp/' + mode + n + '.jpg', quality: 96 });
    console.log(n, await page.locator('#stats').textContent());
  };
  await shot('hero');
  if (mode === 'gpu') {
    await page.click('#settings');
    await shot('set');
    await page.click('#close');
    await page.click('#photo');
    await page.locator('input[type=checkbox]').last().check();
    await shot('dof');
    await page.click('#close');
    await page.keyboard.press('l');
    await shot('dusk');
    await page.keyboard.press('l');
    await page.keyboard.press('l');
    await shot('night');
    await page.keyboard.press('l');
    await page.keyboard.press('l');
    await page.keyboard.press('l');
    await page.keyboard.press('l');
    await page.click('#views');
    await page.locator('#search').fill('中殿');
    await page.locator('.place').first().click();
    await shot('nave');
  } else if (mobile) {
    await page.click('#views');
    await shot('views');
  }
  await page.keyboard.press('Escape');
  if (!(await page.isVisible('#views'))) await page.keyboard.press('h');
  await page.click('#views');
  await page.click('#spires');
  await page.locator('#search').fill('G57');
  assert.equal(await page.locator('.place').count(), 1);
  await page.locator('.place').click();
  assert.equal(new URL(page.url()).searchParams.get('g'), '57');
  await page.click('#caption');
  await shot('g57');
  await page.click('#close');
  await page.keyboard.press('h');
  await shot('joan');
  await page.reload();
  await page.waitForSelector('#ui:not([hidden])');
  assert.match(await page.locator('strong').innerText(), /GIOVANNA/i);
  await page.keyboard.press('ArrowLeft');
  assert.equal(new URL(page.url()).searchParams.has('g'), false);
  console.log('errors', errors.length);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
