// Pause just after a resize and inspect the browser's composited image.
// Reading the canvas directly can return the previous texture and hide a blank frame.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import sharp from 'sharp';

const root = process.env.URL || 'http://127.0.0.1:5186/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-webgpu', '--use-angle=metal'],
});
const folder = 'tmp/flash';
await mkdir(folder, { recursive: true });
const errors = [];
try {
  for (const gl of [0, 1]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (entry) => {
      if (entry.type() === 'error') errors.push(entry.text().slice(0, 200));
    });
    await page.addInitScript(() => {
      const next = window.requestAnimationFrame.bind(window);
      const writes = [];
      const probe = { paused: false, throttle: false, events: [] };
      window.probe = probe;
      for (const property of ['width', 'height']) {
        const prototype = HTMLCanvasElement.prototype;
        const original = Object.getOwnPropertyDescriptor(prototype, property);
        Object.defineProperty(prototype, property, {
          ...original,
          set(value) {
            if (this.id === 'world' && this.dataset.draws) {
              writes.push({ property, draw: Number(this.dataset.draws) });
            }
            original.set.call(this, value);
          },
        });
      }
      // Emulate a busy device by delivering fewer real browser callbacks. No
      // simulated clock, forced quality level changes or app code replacements.
      window.requestAnimationFrame = (fn) => {
        const start = performance.now();
        return next(function run(time) {
          if (probe.paused || (probe.throttle && time - start < 32)) return next(run);
          const canvas = document.querySelector('#world');
          const before = Number(canvas?.dataset.draws);
          fn(time);
          if (writes.length) {
            probe.events.push({
              before,
              after: Number(canvas.dataset.draws),
              width: canvas.width,
              height: canvas.height,
              writes: writes.splice(0),
              position: canvas.dataset.xyz,
            });
            probe.paused = true;
          }
        });
      };
    });
    await page.goto(root + '?view=3&mode=2&qa=1&hold=1&hour=15&population=0&gl=' + gl);
    await page.waitForSelector('#ui:not([hidden])', { timeout: 60000 });
    const api = gl ? 'WebGL 2' : 'WebGPU';
    await page.waitForFunction(
      (name) => document.querySelector('#stats').textContent.includes(name),
      api,
    );
    const initial = await page.getAttribute('#world', 'data-xyz');
    const resume = () =>
      page.evaluate(() => {
        window.probe.paused = false;
      });
    const check = async (label, width) => {
      await page.waitForFunction(() => window.probe.paused, null, { polling: 40, timeout: 18000 });
      const event = await page.evaluate(() => window.probe.events.at(-1));
      const image = await page.screenshot({ path: folder + '/' + gl + '-' + label + '.png' });
      const { data, info } = await sharp(image)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      let min = 255;
      let max = 0;
      // Ignore header, footer, toast and their gradients.
      for (let y = Math.floor(info.height * 0.3); y < info.height * 0.7; y += 5) {
        for (let x = 20; x < info.width - 20; x += 5) {
          const green = data[(y * info.width + x) * 3 + 1];
          min = Math.min(min, green);
          max = Math.max(max, green);
        }
      }
      console.log(
        api,
        label,
        event.before,
        event.after,
        event.width,
        event.height,
        'contrast',
        max - min,
      );
      assert.ok(max - min > 25, 'Empty scene at ' + api + ' ' + label);
      assert.equal(event.after, event.before + 1);
      assert.equal(event.width, width);
      assert.notEqual(event.position, initial);
      assert.deepEqual(event.writes, [
        { property: 'width', draw: event.before },
        { property: 'height', draw: event.before },
      ]);
    };
    // Wake an idle interior view, walk and turn while automatic scale changes.
    await page.evaluate(() => {
      window.probe.throttle = true;
    });
    await page.keyboard.down('w');
    await page.mouse.move(565, 360);
    await page.mouse.down();
    await page.mouse.move(680, 330, { steps: 20 });
    await check('walking', Math.floor(1280 * 0.92));
    await page.keyboard.up('w');
    await resume();
    // Keep turning until the next 66 active draws have accumulated.
    // A fixed duration can leave a fast or slow device idle before the resize.
    for (let i = 0; i < 180; i += 1) {
      if (await page.evaluate(() => window.probe.paused)) break;
      await page.mouse.move(i % 2 ? 605 : 720, 345, { steps: 4 });
      await page.waitForTimeout(35);
    }
    await check('turning', Math.floor(1280 * 0.84));
    await page.mouse.up();
    await page.evaluate(() => {
      window.probe.throttle = false;
    });
    await page.keyboard.press('m');
    await resume();
    await check('preset', 1280);
    await page.setViewportSize({ width: 1110, height: 672 });
    await resume();
    await check('viewport', 1110);
    await resume();
    await page.waitForTimeout(400);
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => window.probe.events.length), 4);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
