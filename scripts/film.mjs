// Silent screen recording of the live scene. This uses the public walking controls.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const url = process.env.URL || 'http://127.0.0.1:5186/';
const plaza = process.argv[2] === 'piazza';
const destination = plaza ? 'tmp/visitors.webm' : 'tmp/navata.webm';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(
    url +
      (plaza
        ? '?view=106&hour=15&mode=2&fixed=1&hold=1&continuous=1&population=6&pace=80&qa=1'
        : '?view=7&hour=15.7&mode=2&fixed=1&hold=1&continuous=1&population=0&qa=1'),
  );
  await page.waitForSelector('#ui:not([hidden])');
  await page.waitForTimeout(plaza ? 400 : 1800);
  await page.evaluate(() => {
    const canvas = document.querySelector('#world');
    if (canvas.width !== 1600 || canvas.height !== 900) throw new Error('Unexpected capture size');
    const stream = canvas.captureStream(30);
    const rec = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 15_000_000,
    });
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    window.finished = new Promise((resolve) => {
      rec.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(new Blob(chunks));
      };
    });
    window.finish = () => rec.stop();
    window.captureStart = performance.now();
    rec.start(500);
  });
  if (plaza) await page.waitForTimeout(6940);
  else {
    await page.waitForTimeout(1100);
    await page.keyboard.press('g');
    await page.waitForFunction(
      () => document.querySelector('strong').textContent === 'Navata centrale',
      null,
      { timeout: 65000 },
    );
    // Keep the final view live for the balance of the shot when the walk ends early.
    const elapsed = await page.evaluate(() => performance.now() - window.captureStart);
    await page.waitForTimeout(Math.max(950, 20360 - elapsed));
  }
  const movie = await page.evaluate(() => {
    window.finish();
    return window.finished;
  });
  await fs.mkdir('output', { recursive: true });
  await fs.writeFile(destination, Buffer.from(movie, 'base64'));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-y',
  '-i',
  destination,
  '-vf',
  'fps=30',
  '-pix_fmt',
  'yuv420p',
  '-movflags',
  '+faststart',
  '-c:v',
  'libx264',
  '-crf',
  '17',
  '-preset',
  'fast',
  '-metadata',
  'comment=Duomo di Milano study. Footprints (c) OpenStreetMap contributors, ODbL. See credits.txt.',
  '-an',
  plaza ? 'output/Piazza.mp4' : 'output/Walk.mp4',
]);
