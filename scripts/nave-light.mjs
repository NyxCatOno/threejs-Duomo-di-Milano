// Independent exposures. Medians in display RGB describe the photograph,
// not colour temperature or physical illuminance. Avoid the scaffold and altar.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import sharp from 'sharp';

const folder = 'research/detail/light';
const stage = process.argv[2];
assert.ok(['before', 'first', 'final'].includes(stage));
const file = folder + '/' + stage + '.jpg';
await fs.mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1206 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(
    (process.env.URL || 'http://127.0.0.1:5186/') + '?ref=nave&mode=3&fixed=1&hold=1&population=0',
  );
  await page.waitForSelector('#ui:not([hidden])', { timeout: 60000 });
  await page.keyboard.press('h');
  await page.waitForTimeout(750);
  await page.screenshot({ path: file, quality: 96 });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
const regions = {
  vault: [[290, 10, 358, 169]],
  pierLeft: [
    [115, 111, 144, 204],
    [95, 235, 124, 335],
  ],
  pierRight: [
    [511, 111, 541, 204],
    [527, 235, 556, 335],
  ],
  highLeft: [[116, 20, 170, 74]],
  highRight: [[477, 20, 529, 74]],
  naveLeft: [
    [183, 215, 217, 352],
    [222, 244, 241, 342],
  ],
  naveRight: [
    [431, 215, 465, 352],
    [409, 244, 428, 342],
  ],
};
async function sample(src) {
  const pixels = await sharp(src)
    .autoOrient()
    .removeAlpha()
    .resize(650, 436, { fit: 'fill' })
    .raw()
    .toBuffer();
  const result = {};
  for (const [name, rects] of Object.entries(regions)) {
    const channels = [[], [], []];
    for (const [x0, y0, x1, y1] of rects) {
      for (let x = x0; x < x1; x += 1)
        for (let y = y0; y < y1; y += 1)
          channels.forEach((values, c) => values.push(pixels[(y * 650 + x) * 3 + c]));
    }
    result[name] = channels.map((a) => a.sort((a, b) => a - b)[a.length >> 1]);
  }
  return result;
}
const reference = await sample('references/nave.jpg');
const render = await sample(file);
const errors = Object.keys(regions).flatMap((r) =>
  render[r].map((x, i) => Math.abs(x - reference[r][i])),
);
const mean = errors.reduce((sum, x) => sum + x, 0) / errors.length;
console.log({ reference, render, mean });
await fs.writeFile(
  folder + '/' + stage + '.json',
  JSON.stringify({ stage, regions, reference, render, mean }, null, 2) + '\n',
);

if (stage === 'final') await fs.copyFile(file, 'research/building/plates/3.jpg');
