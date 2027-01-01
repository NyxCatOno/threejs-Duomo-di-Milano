// Projection check on three views. No part of the scene is fitted
// here. Estimate a camera from the shaft centres and the two tablets, then
// report residuals on the other features without moving the camera again.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import exifr from 'exifr';
import { cast, casts, plinth } from '../src/medeghino.ts';

const files = ['W118097079', 'W1584346', 'W50977149'];
// Local coordinates use the same units as medeghino.ts before scale and yaw.
// The first photo is 750 × 1000. The second one is 750 × 682.
const control = [
  ['左側紅柱腳', [-317, 202, 91], [172, 754], [111, 491]],
  ['左側紅柱頭', [-317, 484, 91], [197, 535], [111, 255]],
  ['左側青柱腳', [-121, 202, 104], [325, 762], [276, 484], [150, 740]],
  ['左側青柱頭', [-121, 484, 104], [334, 530], [271, 246], [156, 420]],
  ['右側青柱腳', [121, 202, 104], [524, 768], [474, 476], [400, 749]],
  ['右側青柱頭', [121, 484, 104], [518, 525], [464, 239], [400, 387]],
  ['右側紅柱腳', [317, 202, 91], [711, 775], [636, 469], [663, 753]],
  ['右側紅柱頭', [317, 484, 91], [685, 517], [620, 237], [650, 356]],
  ['左銘文中心', [-214, 677.5, 82], [290, 396], [201, 100], [126, 243]],
  ['右銘文中心', [214, 677.5, 82], [585, 372], [519, 90], [527, 150]],
];
function crown(name, x, z) {
  const g = cast(name),
    pos = g.getAttribute('position');
  const h = pos.getY(0);
  let l = Infinity,
    r = -Infinity;
  for (let i = 0; i < pos.count && pos.getY(i) === h; i++) {
    r = Math.max(r, pos.getX(i));
    l = Math.min(l, pos.getX(i));
  }
  assert.ok(casts[name].length > 8);
  return [x + (l + r) / 2, h + (name === 'general' ? plinth.general : plinth.seated), z + pos.getZ(0)];
}
const checks = [
  ['主像頭頂', crown('general', 5, 94), [417, 547], [358, 266], [273, 439]],
  ['武備盔頂', crown('militia', plinth.left, 111), [245, 673], [182, 403]],
  ['和平頭頂', crown('peace', plinth.right, 112), [606, 678], [550, 389], [518, 612]],
  ['左側河神中心', [-216, plinth.relief + 34, 70], [277, 578], [201, 303], [105, 499]],
  ['右側河神中心', [216, plinth.relief + 34, 70], [598, 572], [536, 294], [539, 458]],
  ['左側花環中心', [-216, plinth.garland + 24, 60], [268, 643], [199, 366], [98, 594]],
  ['右側花環中心', [216, plinth.garland + 24, 60], [604, 644], [540, 351], [537, 570]],
  ['中央座前沿', [0, plinth.general, 128], [430, 798], [370, 511], [270, 787]],
  ['武備座前沿', [plinth.left, plinth.seated, 154], [235, 865], [197, 586]],
  ['和平座前沿', [plinth.right, plinth.seated, 154], [625, 896], [561, 580], [529, 925]],
  ['中央檐口', [0, 576, 151], [424, 448], [365, 160], [266, 278]],
  ['浮雕上沿', [0, 964, 67], [433, 213]],
  ['頂部盾徽', [0, 1223, 57], [431, 65]],
];
const results = [];
for (const [i, file] of files.entries()) {
  const w = 750,
    h = [1000, 682, 1132][i];
  const data = await exifr.parse('references/' + file + '.jpg');
  const mm = data?.FocalLengthIn35mmFormat;
  // Rodrigues-free pinhole pose, expressed in yaw, pitch and roll.
  const project = ([x, y, z], [cx, cy, cz, a, b, c, f]) => {
    const X = x - cx,
      Y = y - cy,
      Z = cz - z;
    const u = X * Math.cos(a) - Z * Math.sin(a);
    const d = X * Math.sin(a) + Z * Math.cos(a);
    const v = Y * Math.cos(b) - d * Math.sin(b);
    const depth = Y * Math.sin(b) + d * Math.cos(b);
    return [
      w / 2 + (f * (u * Math.cos(c) + v * Math.sin(c))) / depth,
      h / 2 - (f * (v * Math.cos(c) - u * Math.sin(c))) / depth,
    ];
  };
  const measure = (rows, pose) =>
    rows
      .filter((r) => r[i + 2])
      .map((row) => {
        const expected = row[i + 2],
          predicted = project(row[1], pose);
        const residual = predicted.map((n, k) => n - expected[k]);
        return {
          name: row[0],
          xyz: row[1],
          expected,
          predicted,
          residual,
          pixels: Math.hypot(...residual),
        };
      });
  const rms = (rows) => Math.sqrt(rows.reduce((n, row) => n + row.pixels ** 2, 0) / rows.length);
  const pose =
    i === 2
      ? [238, 178, 925, -0.16, 0.18, -0.07, mm ? (1132 * mm) / 36 : 900]
      : i
        ? [0, 163, 1060, 0, 0.242, -0.027, 800]
        : [-200, 180, 905, 0.158, 0.365, 0, (Math.max(w, h) * mm) / 36];
  const scale = [24, 24, 19, 0.023, 0.021, 0.015, mm ? 0 : 18];
  const loss = () => rms(measure(control, pose));
  let best = loss();
  // Coupled translation and rotation avoid a poorly conditioned local fit.
  const axes = pose.map((_, j) => [j]);
  axes.push([0, 3], [1, 4], [2, 6]);
  for (let n = 0; n < 22; n++) {
    for (let k = 0; k < 100; k++) {
      let improved = false;
      for (const axis of axes) {
        if (axis[0] === 2 && axis.length === 2 && mm) continue;
        for (const sign of [-1, 1]) {
          const step = sign * scale[axis[0]] * 0.62 ** n;
          const prev = pose.slice();
          pose[axis[0]] += step;
          if (axis.length === 2)
            pose[axis[1]] += (step * (axis[0] === 2 ? pose[6] : -1)) / (pose[2] - 90);
          const cost = loss();
          if (cost < best && pose[6] > 350 && pose[6] < 1800 && pose[1] > 50 && pose[1] < 315) {
            best = cost;
            improved = true;
          } else pose.splice(0, 7, ...prev);
        }
      }
      if (!improved) break;
    }
  }
  const holdout = measure(checks, pose);
  const test = rms(holdout);
  const output = {
    file,
    w,
    h,
    exifEquivalentMM: mm || null,
    pose,
    calibrationRms: best,
    holdoutRms: test,
    widthPercent: (100 * test) / w,
    calibration: measure(control, pose),
    holdout,
  };
  console.log(
    file,
    best.toFixed(2),
    test.toFixed(2),
    ((test / w) * 100).toFixed(2),
    pose.map((x) => +x.toFixed(3)),
    holdout.map((x) => [x.name, ...x.residual.map(Math.round)]),
  );
  results.push(output);
}
await writeFile(
  'research/detail/alignment.json',
  JSON.stringify(results, (key, value) => (typeof value === 'number' ? +value.toFixed(6) : value), 2) +
    '\n',
);
