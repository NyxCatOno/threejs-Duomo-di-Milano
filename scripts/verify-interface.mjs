import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.URL || 'http://127.0.0.1:5186/';
const dir = 'tmp/atlas';
await fs.mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--enable-unsafe-webgpu'],
});
const issues = [];
let checks = 0;

async function layout(page, dimensions) {
  for (const [width, height] of dimensions) {
    await page.setViewportSize({ width, height });
    const problems = await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const problems = [];
      const rects = [];
      const selectors =
        'header button,header a,footer button,#hints>span,#hint,.compass,#joystick,#rise button,#attribution';
      for (const element of document.querySelectorAll(selectors)) {
        const box = element.getBoundingClientRect();
        if (!box.width || !box.height || getComputedStyle(element).visibility === 'hidden') continue;
        const id = element.id || element.className || element.textContent;
        if (
          box.left < -0.5 ||
          box.right > innerWidth + 0.5 ||
          box.bottom > innerHeight + 0.5 ||
          box.top < 0
        )
          problems.push('bounds ' + id);
        for (const [name, other] of rects) {
          if (
            Math.min(other.right, box.right) - Math.max(other.left, box.left) > 1 &&
            Math.min(other.bottom, box.bottom) - Math.max(other.top, box.top) > 1
          )
            problems.push(name + ' / ' + id);
        }
        rects.push([id, box]);
      }
      return problems;
    });
    if (problems.length) {
      issues.push({ width, height, lang: await page.locator('html').getAttribute('lang'), problems });
      await page.screenshot({ path: dir + '/error-' + width + '.jpg' });
    }
    checks += 1;
  }
}

try {
  for (const touch of [false, true]) {
    const viewport = touch ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
    page.on('pageerror', (e) => issues.push(e.message));
    page.setDefaultTimeout(15000);
    await page.goto(base + '?qa=1&lang=0&mode=2&hold=1&fixed=1');
    await page.waitForSelector('#ui:not([hidden])', { timeout: 60000 });
    const shot = async (name) => {
      await page.waitForTimeout(350);
      await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 96 });
    };
    const links = ['https://github.com/NyxCatOno/threejs-Duomo-di-Milano', 'https://www.luckyfish.app/'];
    async function checkLinks(container, visible) {
      const anchors = page.locator(container + ' .project-link');
      assert.equal(await anchors.count(), 2);
      for (const [i, href] of links.entries()) {
        const anchor = anchors.nth(i);
        assert.equal(await anchor.getAttribute('href'), href);
        assert.equal(await anchor.getAttribute('target'), '_blank');
        assert.equal(await anchor.getAttribute('rel'), 'noopener noreferrer');
        assert.equal(await anchor.isVisible(), visible);
      }
    }
    await checkLinks('header', !touch);
    await shot(touch ? 'Mobile' : 'Interface');
    const dimensions = touch
      ? [
          [320, 640],
          [360, 800],
          [375, 812],
          [390, 844],
          [417, 890],
          [430, 900],
          [568, 320],
          [680, 375],
          [844, 390],
          [1024, 768],
        ]
      : [
          [1920, 1080],
          [1660, 900],
          [1440, 900],
          [1431, 850],
          [1261, 760],
          [1151, 720],
          [981, 720],
          [1371, 795],
          [1280, 720],
          [1201, 690],
          [1051, 768],
          [1024, 768],
          [911, 670],
          [820, 790],
          [781, 770],
          [680, 760],
          [600, 770],
        ];
    for (const lang of [0, 1, 2]) {
      await layout(page, dimensions);
      await page.setViewportSize(viewport);
      await page.click('#settings');
      assert.equal(await page.locator('#quality').inputValue(), '75');
      assert.equal(await page.locator('[data-adaptive=false]').getAttribute('aria-pressed'), 'true');
      if (!lang) {
        await shot(touch ? 'MobileSettings' : 'Settings');
        await page.click('[data-people="100"]');
        assert.equal(await page.locator('#density').inputValue(), '100');
        await page.click('[data-people="50"]');
        await page.click('[data-adaptive=true]');
        assert.equal(await page.locator('#quality').inputValue(), '75');
        await page.click('[data-adaptive=false]');
        await page.click('#advanced-toggle');
        await page.waitForSelector('#advanced-panel:not([hidden])');
        await shot(touch ? 'MobileAdvanced' : 'Advanced');
        await page.click('#advanced-toggle');
      }
      await page.locator('.quick-settings select').selectOption({ index: (lang + 1) % 3 });
      await page.click('#close');
    }
    await page.click('#clock');
    assert.equal(await page.getAttribute('#play-state', 'data-paused'), 'false');
    await page.click('#sky');
    await page.locator('#content button.action').first().click();
    assert.equal(await page.getAttribute('#play-state', 'data-paused'), 'true');
    await page.click('#close');
    await page.click('#clean');
    assert.equal(await page.isVisible('#ui'), false);
    if (touch) await page.click('#unhide');
    else await page.keyboard.press('h');
    await page.click('#enter');
    await page.waitForSelector('body.guided', { state: 'attached' });
    await page.click('#settings');
    await page.locator('.quick-settings input').check();
    await page.click('#close');
    await page.waitForFunction(() => document.querySelector('#stats').textContent.includes('超時'));
    assert.equal(await page.locator('body.guided').count(), 1);
    await page.click('#enter');
    await page.click('#views');
    await page.fill('#search', '梅迪奇紀念碑');
    assert.equal(await page.locator('.place').count(), 1);
    await page.locator('.place').click();
    await page.waitForFunction(() => document.querySelector('#count').textContent.includes('143'));
    await page.click('#help');
    assert.equal(await page.getAttribute('#help', 'aria-expanded'), 'true');
    await checkLinks('#content', touch);
    if (touch) await shot('MobileLinks');
    await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('#panel'), false);
    await page.close();
    console.log({ touch, checks, issues });
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
