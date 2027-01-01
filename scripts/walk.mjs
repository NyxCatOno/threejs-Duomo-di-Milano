import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const base = process.env.URL || 'http://127.0.0.1:5186/';
const prefix = process.env.WALK_DIR || 'research/walk';
await fs.mkdir(prefix, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const report = {};
const errors = [];
async function scene(id, opts = {}, suffix = '') {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...opts });
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 280)));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 280));
  });
  await p.goto(base + '?qa=1&hold=1&view=' + id + suffix);
  await p.waitForSelector('#ui:not([hidden])');
  await p.waitForTimeout(440);
  assert.equal(await p.getAttribute('#move', 'data-mode'), 'walk');
  return p;
}
const xyz = async (p) => (await p.getAttribute('#world', 'data-xyz')).split(',').map(Number);
const at = async (p, z) =>
  p.waitForFunction((z) => Number(document.getElementById('world').dataset.xyz.split(',')[2]) < z, z, {
    timeout: 24000,
  });
async function snap(p, name) {
  const pos = await xyz(p);
  const buffer = await p.screenshot({ type: 'jpeg', quality: 95, path: prefix + '/' + name + '.jpg' });
  const pixels = await sharp(buffer).resize({ width: 336 }).removeAlpha().raw().toBuffer();
  let white = 0;
  for (let i = 0; i < pixels.length; i += 3)
    if (pixels[i] >= 248 && pixels[i + 1] >= 248 && pixels[i + 2] >= 248) white++;
  report[name] = { pos, whiteFraction: +((white * 3) / pixels.length).toFixed(5) };
  console.log(name, pos, report[name].whiteFraction);
}
async function visit(p, n) {
  await p.click('#views');
  await p
    .locator('.place')
    .nth(n - 1)
    .click();
  await p.waitForTimeout(660);
}
try {
  const p = await scene(1);
  await snap(p, 'plaza');
  await p.click('#enter');
  await at(p, 81);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(420);
  const halted = await xyz(p);
  await p.waitForTimeout(350);
  assert.deepEqual(await xyz(p), halted);
  await p.keyboard.press('f');
  assert.equal(await p.getAttribute('#move', 'data-mode'), 'fly');
  await p.keyboard.press('f');
  assert.equal(await p.getAttribute('#move', 'data-mode'), 'walk');
  await visit(p, 7);
  await p.mouse.click(468, 808);
  await at(p, 26.4);
  await snap(p, 'click');
  await visit(p, 7);
  await p.keyboard.down('Shift');
  await p.keyboard.down('w');
  await at(p, 4);
  await snap(p, 'opening');
  await at(p, -6);
  await p.keyboard.up('w');
  await p.keyboard.up('Shift');
  await p.waitForTimeout(450);
  await snap(p, 'manual');
  assert.ok(Math.abs((await xyz(p))[1] - 1.66) < 0.03);
  await visit(p, 7);
  await p.keyboard.press('g');
  await p.keyboard.down('Shift');
  await at(p, 1.3);
  await snap(p, 'threshold');
  await at(p, -11.7);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(810);
  await snap(p, 'nave');
  assert.ok((await p.locator('strong').first().textContent()).includes('Navata'));
  for (const n of [2, 4, 81, 91, 92, 93, 94, 100, 101, 102, 103, 104, 105]) {
    await visit(p, n);
    await snap(p, 'view-' + n);
    assert.ok(report['view-' + n].whiteFraction < 0.12);
  }
  await p.close();
  const gl = await scene(7, { viewport: { width: 1080, height: 675 } }, '&gl=1&walk=1');
  await gl.keyboard.down('Shift');
  await at(gl, -11.7);
  await gl.keyboard.up('Shift');
  await gl.waitForTimeout(670);
  await snap(gl, 'gl-inside');
  assert.ok(Math.abs((await xyz(gl))[1] - 1.66) < 0.026);
  await gl.close();
  const mobile = await scene(1, {
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const touch = await mobile.context().newCDPSession(mobile);
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await mobile.setViewportSize({ width, height });
    await mobile.waitForTimeout(490);
    const pad = await mobile.locator('#joystick').boundingBox();
    assert.ok(pad);
    await snap(mobile, 'touch-' + width);
    const [, y, z] = await xyz(mobile);
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: pad.x + 39, y: pad.y + 11 }],
    });
    await at(mobile, z - 0.71);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await mobile.waitForTimeout(650);
    const pos = await xyz(mobile);
    assert.ok(Math.abs(pos[1] - y) < 0.035);
    report['joystick-' + width] = pos;
  }
  await mobile.close();
  assert.deepEqual(errors, []);
} finally {
  await fs.writeFile(prefix + '/report.json', JSON.stringify({ report, errors }, null, 2) + '\n');
  await browser.close();
}
