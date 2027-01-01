// Render only our own geometry. The published cards stay on duomomilano.it.
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { mapped } from '../src/spires.ts';
import { studies } from '../src/attitudes.ts';

const root = process.env.URL || 'http://127.0.0.1:5186/';
const dir = 'research/fidelity/spires-index/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const errors = [];
const items = [];
const only = process.argv.slice(2).map(Number);
try {
  await fs.mkdir(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 810, height: 636 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200));
  });
  await page.goto(root + '?hour=11.4&date=2025-06-04&fixed=1&mode=2&population=0&qa=1&hold=1');
  await page.waitForSelector('#ui:not([hidden])');
  for (const [index, s] of mapped.entries()) {
    const { id, title, source } = s;
    const method =
      id === 39
        ? '空座紀錄'
        : id === 135
          ? '聖母像'
          : id === 57
            ? '聖女貞德'
            : studies[id]
              ? '依圖建模'
              : '照片輪廓';
    const image = id + '.webp';
    items.push({ id, title, source, method, study: studies[id] ?? null, image });
    if (only.length && !only.includes(id)) continue;
    await page.evaluate(
      ({ index, id }) => {
        document.querySelector('#views').click();
        document.querySelector('#spires').click();
        const target = document.querySelectorAll('.place')[index];
        if (target.firstChild.textContent !== 'G' + id) throw Error('Index out of sequence at ' + id);
        target.click();
      },
      { index, id },
    );
    await page.keyboard.press('h');
    await page.waitForFunction(
      (id) => document.querySelector('#count').textContent.startsWith('G' + id + '  /'),
      id,
    );
    await page.waitForTimeout(290);
    const photo = await page.screenshot({ type: 'png' });
    await sharp(photo)
      .resize(460)
      .webp({ quality: 89 })
      .toFile(dir + image);
    await page.keyboard.press('h');
    if (index % 10 === 0) console.log('G' + id);
  }
  assert.deepEqual(errors, []);
  await fs.writeFile(dir + 'index.json', JSON.stringify(items, null, 2) + '\n');
} finally {
  await browser.close();
}
