import fs from 'node:fs/promises';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const root = process.env.URL || 'http://127.0.0.1:5186/';
await fs.mkdir('output', { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, acceptDownloads: true });
  const memorial = process.argv.includes('--medici');
  const nave = process.argv.includes('--nave');
  const indoor = process.argv.includes('--interior') || memorial || nave;
  const details = memorial
    ? [
        [143, 15, 'Medeghino'],
        [144, 15, 'Medici'],
        [145, 15, 'Pace'],
        [146, 15, 'Milizia'],
      ]
    : [
        [3, 14, 'Navata'],
        [41, 14.5, 'Presbiterio'],
        [135, 15, 'Sacrestia'],
        [127, 15, 'Tarsie'],
        [140, 15, 'San-Giacomo'],
        [142, 15, 'Meridiana'],
      ];
  for (const [view, hour, title] of indoor
    ? details
    : [
        [3, 14, 'Navata'],
        [4, 9, 'Terrazze'],
        [13, 16, 'Bronzo'],
        [41, 14.5, 'Presbiterio'],
        [81, 9.5, 'Abside'],
        [91, 12, 'Galleria'],
        [102, 13, 'Ottagono'],
      ]) {
    if (nave && view !== 3) continue;
    await page.goto(root + '?view=' + view + '&mode=3&hour=' + hour + '&hold=1&population=0');
    await page.waitForSelector('#ui:not([hidden])');
    await page.waitForTimeout(1500);
    const download = page.waitForEvent('download', { timeout: 120000 });
    await page.keyboard.press('c');
    const path = 'output/' + title + '-4K.png';
    await (await download).saveAs(path);
    const { width, height } = await sharp(path).metadata();
    assert.equal(width, 3840);
    assert.equal(height, 2160);
    await sharp(path)
      .resize(1080)
      .jpeg({ quality: 92 })
      .toFile('tmp/out' + title + '.jpg');
    console.log(title, width, height);
  }
  if (!indoor)
    for (const [w, label] of [
      [3840, '4K'],
      [7680, '8K'],
    ]) {
      await fs.copyFile('tmp/' + w + '.png', 'output/Piazza-' + label + '.png');
    }
  await fs.copyFile('public/credits.txt', 'output/credits.txt');
} finally {
  await browser.close();
}
