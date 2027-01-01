import { chromium } from 'playwright';
import { views } from '../src/views.ts';
import sharp from 'sharp';
import fs from 'node:fs/promises';

const root = process.env.URL || 'http://127.0.0.1:5186/';
const mode = process.argv[2] || 'gpu',
  full = mode === 'all';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const errors = [];
const list = full
  ? Array.from({ length: views.length }, (_, i) => i + 1)
  : [
      1, 2, 3, 4, 5, 7, 11, 12, 13, 14, 16, 17, 18, 23, 25, 28, 31, 33, 41, 43, 45, 49, 50, 51, 59, 64,
      71, 81, 83, 86, 87, 96,
    ];
const dir = full ? 'tmp/views/' : 'research/views/';
await fs.mkdir(dir, { recursive: true });
try {
  const page = await browser.newPage({
    viewport: full ? { width: 896, height: 560 } : { width: 1920, height: 1080 },
  });
  page.on('pageerror', (e) => {
    errors.push(String(e));
    console.error(e.stack?.slice(0, 500));
  });
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && errors.length < 20) {
      errors.push(m.text().slice(0, 370));
      console.log(m.type(), m.text().slice(0, 520));
    }
  });
  await page.goto(root + '?hour=16.4&continuous=1&hold=1&mode=2' + (mode === 'gl' ? '&gl=1' : ''));
  await page.waitForSelector('#ui:not([hidden])', { timeout: 30000 });
  const rows = [];
  const thumbs = [];
  for (const n of list) {
    if (n !== 1) {
      if (full) await page.keyboard.press('ArrowRight');
      else {
        await page.keyboard.press('h');
        await page.click('#views');
        await page
          .locator('.place')
          .nth(n - 1)
          .click();
        await page.keyboard.press('h');
      }
    } else await page.keyboard.press('h');
    await page.waitForTimeout(full ? 200 : 600);
    const frames = await page.evaluate(
      async (count) => {
        const intervals = [];
        let last = await new Promise(requestAnimationFrame);
        for (let i = 0; i < count; i++) {
          const now = await new Promise(requestAnimationFrame);
          intervals.push(now - last);
          last = now;
        }
        return intervals;
      },
      full ? 3 : 32,
    );
    const stats = await page.evaluate(() => [
      document.querySelector('strong').textContent,
      document.querySelector('canvas').width,
      document.querySelector('canvas').height,
      document.querySelector('#stats').textContent,
    ]);
    rows.push({
      n,
      stats,
      fps: +((1000 * frames.length) / frames.reduce((a, v) => a + v, 0)).toFixed(2),
      p95: +frames.sort((a, b) => a - b)[Math.floor(frames.length * 0.95)].toFixed(2),
    });
    const path = dir + mode + n + '.jpg';
    await page.screenshot({ path, quality: full ? 82 : 94 });
    if (full) {
      thumbs.push({
        input: await sharp(path).resize(232, 145).jpeg().toBuffer(),
        top: Math.floor(((n - 1) % 25) / 5) * 145,
        left: ((n - 1) % 5) * 232,
      });
      if (n % 25 === 0 || n === list.length) {
        await sharp({
          create: {
            width: 1160,
            height: 145 * Math.ceil((((n - 1) % 25) + 1) / 5),
            channels: 3,
            background: '#111',
          },
        })
          .composite(thumbs)
          .jpeg({ quality: 90 })
          .toFile('tmp/sheet' + n + '.jpg');
        thumbs.length = 0;
      }
    }
    if (n % 5 === 0) console.log(n, stats[0], rows.at(-1).fps);
  }
  await fs.writeFile(dir + mode + '.json', JSON.stringify({ mode, errors, rows }, null, 2));
} finally {
  await browser.close();
}
