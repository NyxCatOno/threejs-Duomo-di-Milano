import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const base = process.env.URL || 'http://127.0.0.1:5186/';
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const errors = [];
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status());
  });
  await p.goto(base + 'research/walk/');
  assert.equal(await p.locator('button').count(), 5);
  for (const button of await p.locator('button').all()) {
    await button.click();
    await p.locator('img').evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
    await p.locator('input').press('ArrowRight');
  }
  await p.waitForFunction(() => document.querySelector('video').readyState >= 1);
  const video = await p.locator('video').evaluate((v) => [v.duration, v.videoWidth, v.videoHeight]);
  assert.ok(Math.abs(video[0] - 20.3) < 1);
  assert.deepEqual(video.slice(1), [1600, 900]);
  await p.goto(base + '?view=101&qa=1&walk=1');
  await p.waitForSelector('#ui:not([hidden])');
  await p.keyboard.down('Shift');
  await p.waitForFunction(
    () => document.querySelector('strong').textContent === 'Ottagono della Galleria',
    null,
    { timeout: 48000 },
  );
  await p.keyboard.up('Shift');
  await p.waitForTimeout(800);
  const xyz = await p.getAttribute('#world', 'data-xyz');
  assert.ok(Math.abs(parseFloat(xyz) + 157) < 0.3);
  await p.screenshot({ path: 'research/walk/arrival.jpg', quality: 94 });
  await p.waitForTimeout(3200);
  const draws = () => p.getAttribute('#world', 'data-draws').then(Number);
  const idle = await draws();
  await p.waitForTimeout(600);
  assert.equal(idle, await draws());
  await p.keyboard.press('p');
  await p.waitForTimeout(600);
  assert.ok((await draws()) > idle + 2);
  await p.keyboard.press('p');
  await p.setViewportSize({ width: 1920, height: 1080 });
  const reviewViews = [5, 11, 77, 1, 2, 7, 13, 3, 31, 41, 83, 88];
  for (const kind of ['gpu', 'gl']) {
    await p.goto(base + '?view=5&mode=2&hold=1&hour=16.4' + (kind === 'gl' ? '&gl=1' : ''));
    await p.waitForSelector('#ui:not([hidden])');
    for (const id of reviewViews) {
      if (id !== 5) {
        await p.keyboard.press('h');
        await p.click('#views');
        await p
          .locator('.place')
          .nth(id - 1)
          .click();
      }
      await p.keyboard.press('h');
      await p.waitForTimeout(700);
      await p.screenshot({ path: 'research/views/' + kind + id + '.jpg', quality: 94 });
    }
  }
  await fs.writeFile(
    'research/walk/review.json',
    JSON.stringify(
      { comparisons: 5, position: xyz, backends: ['gpu', 'gl'], views: reviewViews, video, errors },
      null,
      2,
    ),
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
