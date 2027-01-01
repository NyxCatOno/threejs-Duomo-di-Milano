// Audit the recordings without running a browser. Keep performance and visual
// acceptance independent. The optional strict mode is for a release gate.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
const source = 'research/detail/';
const load = async (name) => JSON.parse(await readFile(source + name + '.json', 'utf8'));
const groups = ['final', 'swapped', 'adjusted', 'relit', 'controls'];
const names = { 3: '中殿', 31: '南側廊', 28: '中央跨間', 41: '聖所' };
const summary = [];
const lines = [
  '# 固定畫質逐幀紀錄',
  '',
  'Apple M5，Chrome WebGPU，1920 × 1080。六位動態訪客，固定太陽時間，持續繪製。校正前兩輪每條路線前進 1,200 幀，聖所遇到祭壇前折返。調整紀念碑局部尺寸和中殿光影後各進行一輪短測，每條路線各走 300 幀，分開計算。最後一輪保持介面可見，其餘均隱藏介面。各路線均用鍵盤走動。',
  '',
  '「逾時」以 performance.now() 相鄰兩幀間隔大於 1000 / 60 毫秒計算。「漏刷」按瀏覽器動畫時戳與 60 Hz 週期四捨五入估算。第 99 百分位和最慢視窗都保留，沒有剔除尖峰。完整逐幀資料含座標、三角形數和繪製呼叫次數。',
  '',
  '| 輪次 | 路線 | 距離 m | 最慢連續 60 幀 fps | P99 ms | 最長幀間隔 ms | 逾時 | 最長動畫時戳間隔 ms | 漏刷估計 |',
  '|---|---|---:|---:|---:|---:|---:|---:|---:|',
];
for (const [i, id] of groups.entries()) {
  const run = await load(id);
  assert.deepEqual(run.errors, []);
  assert.equal(run.profiling, false);
  assert.equal(run.controls ?? false, id === 'controls');
  assert.deepEqual(
    run.rows.map((r) => r.view),
    i === 1 ? [41, 28, 3, 31] : [31, 3, 28, 41],
  );
  const params = new URLSearchParams(run.base);
  for (const [key, value] of Object.entries({
    mode: 2,
    fixed: 1,
    continuous: 1,
    hold: 1,
    population: 6,
    pace: 100,
  }))
    assert.equal(params.get(key), String(value));
  for (const r of run.rows) {
    assert.equal(r.backend, 'WebGPU');
    assert.deepEqual([r.width, r.height, r.draws], [1920, 1080, i >= 2 ? 300 : 1200]);
    for (const field of ['positions', 'intervals', 'costs', 'clocks'])
      assert.equal(r[field].length, r.draws);
    assert.ok(r.distance > r.draws * 0.018 && r.staticFrames < r.draws * 0.02);
    const missed = r.clocks.reduce((n, dt) => n + Math.max(0, Math.round((dt * 60) / 1000) - 1), 0);
    assert.equal(missed, r.missedRefreshes);
    assert.equal(Math.max(...r.clocks), r.rafWorst);
    assert.equal(r.intervals.filter((ms) => ms > 1000 / 60).length, r.overBudget);
    let windowMs = 0,
      start = 0;
    for (let j = 0; j <= r.draws - 60; j++) {
      const sum = r.intervals.slice(j, j + 60).reduce((a, b) => a + b, 0);
      if (sum > windowMs) {
        windowMs = sum;
        start = j;
      }
    }
    assert.ok(Math.abs(r.worstWindow - 60000 / windowMs) < 0.002);
    const passed = r.overBudget === 0 && r.rafWorst <= 1000 / 60;
    assert.equal(passed, r.strictPass);
    summary.push({
      run: id,
      view: r.view,
      frames: r.draws,
      distance: r.distance,
      overBudget: r.overBudget,
      missed,
      wallWorst: r.worst,
      rafWorst: r.rafWorst,
      minimumFps: r.worstWindow,
      worstWindowStart: start + 1,
      position: r.positions[start],
      passed,
    });
    lines.push(
      '| [' +
        ['長測', '換序', '校正後', '採光版隱藏介面', '採光版顯示介面'][i] +
        '](' +
        id +
        '.json) | ' +
        [
          names[r.view],
          r.distance,
          r.worstWindow,
          r.p99,
          r.worst,
          r.overBudget,
          r.rafWorst,
          missed,
        ].join(' | ') +
        ' |',
    );
  }
}
const { rows } = await load('fullbuild');
const total = (values, key) => values.reduce((sum, r) => sum + r[key], 0);
const comparisons = [];
const compare = (name, file, samples) => {
  comparisons.push({
    name,
    file,
    views: samples.length,
    pixels: total(samples, 'pixels'),
    changed: total(samples, 'changed'),
    max: Math.max(...samples.map((r) => r.max)),
  });
};
assert.equal(rows.length, 9);
compare('前版定點', 'fullbuild', rows);
let locations;
for (const [label, id] of [
  ['前版沿路首輪', 'routes'],
  ['前版沿路複測', 'routes-second'],
  ['尺寸校正後同頁切換', 'routes-paired'],
  ['採光調整後同頁切換', 'light/paired'],
]) {
  const record = await load(id);
  assert.deepEqual(record.errors, []);
  assert.equal(record.runs.length, 20);
  const centres = record.runs.map((r) => [r.view, r.step, r.xyz]);
  locations ??= centres;
  assert.deepEqual(centres, locations);
  if (id.endsWith('paired')) assert.equal(record.paired, true);
  compare(label, id, record.runs);
}
const changed = total(comparisons, 'changed');
const same = changed === 0 && comparisons.every((r) => !r.max);
const passed = summary.every((r) => r.passed);
const stats = (r) => ({
  frames: total(r, 'frames'),
  missed: total(r, 'missed'),
  overBudget: total(r, 'overBudget'),
  worstWindow: Math.min(...r.map((s) => s.minimumFps)),
  worstWall: Math.max(...r.map((s) => s.wallWorst)),
  passed: r.every((s) => s.passed),
});
const long = stats(summary.slice(0, 8)),
  adjusted = stats(summary.slice(8, 12)),
  relit = stats(summary.slice(12, 16)),
  latest = stats(summary.slice(16));
const metrics = {
  long,
  adjusted,
  relit,
  latest,
  summary,
  frames: total(summary, 'frames'),
  missed: total(summary, 'missed'),
  overBudget: total(summary, 'overBudget'),
  worstWindow: Math.min(...summary.map((r) => r.minimumFps)),
  worstWall: Math.max(...summary.map((r) => r.wallWorst)),
  worstRAF: Math.max(...summary.map((r) => r.rafWorst)),
  passed,
  comparisons,
  pixels: total(comparisons, 'pixels'),
  changed,
  same,
};
lines.push(
  '',
  '長測與換序合計 ' +
    long.frames +
    ' 幀，逾時 ' +
    long.overBudget +
    ' 幀。尺寸校正後 ' +
    adjusted.frames +
    ' 幀，逾時 ' +
    adjusted.overBudget +
    ' 幀。採光調整後隱藏介面 ' +
    relit.frames +
    ' 幀，逾時 ' +
    relit.overBudget +
    ' 幀。保留介面 ' +
    latest.frames +
    ' 幀，逾時 ' +
    latest.overBudget +
    ' 幀。',
  '',
  '五次測試分屬不同版本和介面狀態，合計 ' +
    metrics.frames +
    ' 幀，' +
    metrics.overBudget +
    ' 幀逾時，估計漏刷 ' +
    metrics.missed +
    ' 次。嚴格連續 60 fps 驗收' +
    (passed ? '通過。' : '未通過。'),
  '',
  '## 相同位置逐像素比較',
  '',
  '沿路四段各五個位置。前三組為加入紀念碑之前的分頁測試，末兩組分別在調整紀念碑高度及中殿採光後進行，均在同頁、同相機及同一模擬時刻切換。使用同一解析度、色調、陰影、反射與細節。步行畫面使用固定物理步長，僅作畫質對照。單一色彩通道的最大差異以 255 為上限。',
  '',
  '| 試驗 | 畫面 | 像素 | 差異像素 | 最大通道差 |',
  '|---|---:|---:|---:|---:|',
  ...comparisons.map(
    (row) =>
      '| [' +
      row.name +
      '](' +
      row.file +
      '.json) | ' +
      [
        row.views,
        row.pixels.toLocaleString('en-US'),
        row.changed.toLocaleString('en-US'),
        row.max,
      ].join(' | ') +
      ' |',
  ),
  '',
  '所有批次逐像素一致的驗收' +
    (same ? '通過。' : '未通過。') +
    '結果只涵蓋列出的樣本。各輪原始記錄分別保存。',
  '',
);
await writeFile(source + 'metrics.json', JSON.stringify(metrics, null, 2) + '\n');
await writeFile(source + 'frames.md', lines.join('\n'));
console.log(metrics.frames, metrics.overBudget, metrics.missed, metrics.worstWindow, metrics.changed);
if (!same || (!passed && process.argv.includes('--require-60'))) process.exitCode = 1;
