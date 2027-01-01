import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';

const [name, count = '900', ...views] = process.argv.slice(2);
assert.match(name, /^[A-Za-z0-9-]+$/);
const root = process.env.URL || 'http://127.0.0.1:5187/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const errors = [];
const profiling = process.env.QUEUE === '1';
const controls = process.env.CONTROLS === '1';
const rows = [];
const profiles = views.length ? views.map(Number) : [3, 31, 41];
const crowd = process.env.CROWD === '1';
const base =
  '?mode=2&fixed=1&continuous=1&qa=1&date=2025-06-04&hour=16.4' +
  (crowd ? '&hold=0&population=96' : '&hold=1&population=6') +
  '&pace=100' +
  (process.env.PARAM || '');
try {
  for (const view of profiles) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300));
    });
    if (profiling)
      await page.addInitScript(() => {
        const submit = GPUQueue.prototype.submit;
        GPUQueue.prototype.submit = function capture(commands) {
          window.lastQueue = this;
          return submit.call(this, commands);
        };
      });
    await page.goto(root + base + '&view=' + view);
    await page.waitForSelector('#ui:not([hidden])', { timeout: 45000 });
    if (!controls) await page.keyboard.press('h');
    assert.equal(await page.isVisible('#ui'), controls);
    await page.waitForTimeout(3600);
    const row = await page.evaluate(
      async ({ total, viewId, measureQueue }) => {
        const canvas = document.getElementById('world');
        const { dataset } = canvas;
        const tick = () => new Promise(requestAnimationFrame);
        const first = await tick();
        let previousClock = first;
        const clocks = [];
        const waits = [];
        const afterSubmit = [];
        const samples = [];
        const positions = [];
        const costs = [];
        const backend = document.querySelector('#stats').textContent.trim().split(/\s/)[0];
        const start = dataset.xyz;
        const initial = Number(dataset.draws);
        const times = [];
        const timeline = [];
        const begin = performance.now();
        let prev = begin;
        let code = 'KeyW';
        let [x, , z] = start.split(',').map(Number);
        let distance = 0;
        let staticFrames = 0;
        const turns = [];
        window.dispatchEvent(new KeyboardEvent('keydown', { code }));
        for (let i = 0; i < total; i += 1) {
          const clock = await tick();
          const now = performance.now();
          clocks.push(+(clock - previousClock).toFixed(3));
          previousClock = clock;
          positions.push(dataset.xyz);
          costs.push([+dataset.triangles, +dataset.calls]);
          if (measureQueue) {
            const queue = window.lastQueue;
            if (!queue) throw Error('Missing WebGPU queue');
            waits.push(
              queue.onSubmittedWorkDone().then(() => {
                const done = performance.now();
                afterSubmit[i] = +(done - now).toFixed(3);
                samples[i] = done;
              }),
            );
          }
          const delta = now - prev;
          times.push(delta);
          const [nextX, , nextZ] = dataset.xyz.split(',').map(Number);
          const moved = Math.hypot(nextX - x, nextZ - z);
          if (moved < 0.001) staticFrames += 1;
          distance += moved;
          x = nextX;
          z = nextZ;
          // Reverse before reaching the choir rail. Do not benchmark pushing into a barrier.
          if (viewId === 41 && ((code === 'KeyW' && z < -106) || (code === 'KeyS' && z > -95))) {
            window.dispatchEvent(new KeyboardEvent('keyup', { code }));
            code = code === 'KeyW' ? 'KeyS' : 'KeyW';
            turns.push({ frame: i + 1, code, xyz: dataset.xyz });
            window.dispatchEvent(new KeyboardEvent('keydown', { code }));
          }
          if (i % 60 === 59 || delta > 25)
            timeline.push({
              frame: i + 1,
              ms: +delta.toFixed(2),
              xyz: dataset.xyz,
              triangles: +dataset.triangles,
              calls: +dataset.calls,
            });
          prev = now;
        }
        window.dispatchEvent(new KeyboardEvent('keyup', { code }));
        const draws = Number(dataset.draws) - initial;
        const end = dataset.xyz;
        await Promise.all(waits);
        const ms = prev - begin;
        const sorted = [...times].sort((a, b) => a - b);
        const q = (percent) => +sorted[Math.ceil(total * percent) - 1].toFixed(2);
        const seconds = Array.from({ length: Math.floor(total / 60) }, (_, i) =>
          times.slice(i * 60, i * 60 + 60).reduce((a, b) => a + b, 0),
        );
        return {
          backend,
          width: canvas.width,
          height: canvas.height,
          start,
          end,
          distance: +distance.toFixed(3),
          staticFrames,
          turns,
          draws,
          ms: +ms.toFixed(1),
          fps: +((1000 * draws) / ms).toFixed(2),
          p50: q(0.5),
          overBudget: times.filter((x) => x > 1000 / 60).length,
          worstWindow: +(
            60000 /
            Math.max(
              ...times.slice(59).map((_, i) => times.slice(i, i + 60).reduce((a, b) => a + b, 0)),
            )
          ).toFixed(3),
          rafOver17: clocks.filter((x) => x > 17).length,
          missedRefreshes: clocks.reduce(
            (sum, x) => sum + Math.max(0, Math.round((x * 60) / 1000) - 1),
            0,
          ),
          slowFrames: clocks.flatMap((x, i) =>
            x > 17
              ? [
                  {
                    frame: i + 1,
                    interval: x,
                    xyz: positions[i],
                    triangles: costs[i][0],
                    calls: costs[i][1],
                  },
                ]
              : [],
          ),
          strictPass: times.every((x) => x <= 1000 / 60) && clocks.every((x) => x <= 1000 / 60),
          rafWorst: Math.max(...clocks),
          clocks,
          positions,
          costs,
          afterSubmit,
          completionIntervals: samples.slice(1).map((x, i) => +(x - samples[i]).toFixed(3)),
          p95: q(0.95),
          p99: q(0.99),
          worst: q(1),
          above25: times.filter((x) => x > 25).length,
          slowest60: +(60000 / Math.max(...seconds)).toFixed(2),
          timeline,
          intervals: times.map((x) => +x.toFixed(2)),
        };
      },
      { total: Number(count), viewId: view, measureQueue: profiling },
    );
    assert.equal(row.draws, Number(count));
    assert.equal(row.backend, 'WebGPU');
    assert.equal(row.width, 1920);
    assert.equal(row.height, 1080);
    assert.ok(row.distance > Number(count) * 0.018);
    assert.ok(row.staticFrames < 0.02 * Number(count));
    console.log(view, row.fps, row.p95, row.p99, row.above25, row.slowest60, row.start, row.end);
    rows.push({ view, ...row });
    await page.close();
    await fs.writeFile(
      (process.env.DETAIL ? 'research/detail/' : 'research/building/') + name + '.json',
      JSON.stringify({ browser: browser.version(), base, profiling, controls, rows, errors }, null, 2) +
        '\n',
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
