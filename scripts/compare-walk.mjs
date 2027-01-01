// Deterministic visual regression only. NO timing numbers come from this
// harness. walk-through.mjs measures native clocks without overrides.
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { chromium } from 'playwright';
const root = process.env.URL || 'http://127.0.0.1:5187/';
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-webgpu', '--use-angle=metal'],
});
const runs = [];
const errors = [];
const replay = process.argv.includes('--replay');
const compareSun = process.argv.includes('--sun');
const paired = compareSun || process.argv.includes('--paired');
const relit = process.argv.includes('--relit');
if (relit) assert.ok(paired && !compareSun);
const output = compareSun
  ? 'tmp/detail/sun/'
  : relit
    ? 'tmp/atlas/paired/'
    : paired
      ? 'tmp/detail/paired/'
      : replay
        ? 'tmp/detail/replay/'
        : 'tmp/detail/routes/';
await mkdir(output, { recursive: true });
try {
  for (const mode of paired ? ['paired'] : ['full', 'active']) {
    const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    p.on('pageerror', (error) => errors.push(error.message));
    p.on('console', (entry) => {
      if (entry.type() === 'error') errors.push(entry.text().slice(0, 300));
    });
    await p.addInitScript(() => {
      const native = window.requestAnimationFrame.bind(window);
      let t, prior;
      window.advanceBy = 0;
      window.requestAnimationFrame = (callback) =>
        native((now) => {
          if (t === undefined) t = now;
          if (now !== prior) t += window.advanceBy;
          prior = now;
          callback(t);
        });
    });
    await p.goto(
      root +
        '?view=31&fixed=1&mode=2&qa=1&continuous=1&date=2025-06-04&hour=16.4&hold=1&population=6&pace=0' +
        (paired ? '&pair=1' : mode === 'full' ? '&allDetails=1' : '') +
        (compareSun ? '&compareSun=1' : ''),
    );
    await p.waitForSelector('#ui:not([hidden])', { timeout: 40000 });
    await p.waitForFunction(() => Number(document.getElementById('world').dataset.draws) >= 6);
    for (const view of [31, 3, 28, 41]) {
      if (view !== 31) {
        await p.keyboard.press('h');
        await p.click('#views');
        await p
          .locator('.place')
          .nth(view - 1)
          .click();
      }
      await p.keyboard.press('h');
      await p.waitForTimeout(view === 31 ? 2000 : 710);
      const steps = compareSun ? [16, 22] : [35, 62];
      let previous = await p.locator('#world').getAttribute('data-xyz');
      for (let i = 1; i <= 5; i++) {
        const [xyz, triangles] = await p.evaluate(
          async ({ n, code }) => {
            const next = () => new Promise(requestAnimationFrame);
            await next();
            window.dispatchEvent(new KeyboardEvent('keydown', { code }));
            window.advanceBy = 62.5;
            for (let j = 0; j < n; j += 1) await next();
            window.advanceBy = 0;
            window.dispatchEvent(new KeyboardEvent('keyup', { code }));
            await next();
            await next();
            const { dataset } = document.getElementById('world');
            return [dataset.xyz, +dataset.triangles];
          },
          { n: steps[view === 41 ? 0 : 1], code: view === 41 && i > 3 ? 'KeyS' : 'KeyW' },
        );
        assert.notEqual(xyz, previous, 'Camera did not move on route ' + view);
        previous = xyz;
        const path = output + view + '-' + i;
        if (paired) {
          for (const partial of [false, true]) {
            const current = await p.evaluate(async (enabled) => {
              const canvas = document.getElementById('world');
              canvas.dispatchEvent(new CustomEvent('compare-ranges', { detail: enabled }));
              for (let k = 0; k < 5; k++) await new Promise(requestAnimationFrame);
              return { xyz: canvas.dataset.xyz, triangles: +canvas.dataset.triangles };
            }, partial);
            assert.equal(current.xyz, xyz);
            if (!partial) {
              await p.screenshot({ path: path + '.png' });
              await writeFile(path + '.json', JSON.stringify(current));
            } else assert.equal(current.triangles, triangles);
          }
        }
        const shot = await p.screenshot();
        if (mode === 'full') {
          await writeFile(path + '.png', shot);
          await writeFile(path + '.json', JSON.stringify({ xyz, triangles }));
        } else {
          const baseline = JSON.parse(await readFile(path + '.json', 'utf8'));
          assert.equal(xyz, baseline.xyz);
          const rgb = (x) => sharp(x).removeAlpha().raw().toBuffer();
          const a = await rgb(path + '.png'),
            b = await rgb(shot);
          assert.equal(a.length, 1920 * 1080 * 3);
          assert.equal(a.length, b.length);
          let changed = 0,
            max = 0;
          for (let k = 0; k < a.length; k += 3) {
            const diff = Math.max(
              Math.abs(a[k] - b[k]),
              Math.abs(a[k + 1] - b[k + 1]),
              Math.abs(a[k + 2] - b[k + 2]),
            );
            if (diff) {
              changed += 1;
              max = Math.max(max, diff);
            }
          }
          runs.push({
            view,
            step: i,
            xyz,
            changed,
            max,
            pixels: a.length / 3,
            triangles: [baseline.triangles, triangles],
          });
          console.log(view, i, xyz, changed, max);
        }
      }
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
  assert.equal(runs.length, 20);
  for (const view of [31, 3, 28, 41])
    assert.equal(new Set(runs.filter((r) => r.view === view).map((r) => r.xyz)).size, 5);
  await writeFile(
    compareSun
      ? 'tmp/detail/sun/check.json'
      : relit
        ? 'research/detail/light/paired.json'
        : paired
          ? 'research/detail/routes-paired.json'
          : replay
            ? 'research/detail/routes-second.json'
            : 'research/detail/routes.json',
    JSON.stringify(
      { purpose: 'Fixed physics steps for image comparison only', paired, runs, errors },
      null,
      2,
    ) + '\n',
  );
  if (compareSun) {
    for (const run of runs) {
      assert.equal(run.changed, 0, 'Different pixels at ' + run.xyz);
      assert.ok(run.triangles[1] <= run.triangles[0]);
    }
  }
} finally {
  await browser.close();
}
