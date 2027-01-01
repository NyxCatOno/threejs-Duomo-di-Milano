import { roseCentre } from '../src/apse.ts';
// Reprojection diagnostics on the same photo proofs. They are not survey control.
// Each entry gives label, observed u/v, 3D coordinates, and (if moved) old coordinates.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { pedestal } from '../src/carvings.ts';
import { order, heights } from '../src/rooftop.ts';
import { mapped } from '../src/spires.ts';
const root = 'research/architecture/';
const read = async (path) => JSON.parse(await fs.readFile(path, 'utf8'));
const old = await read(root + 'before/registration.json');
const current = await read('research/registration.json');
const left = [191, 260, 303, 328, 350, 365];
const bases = [106, 230, 310, 360, 397, 422];
const lights = [
  ['左一', 91, 39, 22, 2.04],
  ['左二', 90, 146, 167, 2.13],
  ['左三', 89, 208, 251, 2.08],
  ['左四', 88, 260, 315, 2.38],
  ['左五', 87, 321, 314, 2.56],
  ['右一', 110, 855, 20, 2.08],
  ['右二', 111, 741, 172, 2.24],
  ['右三', 112, 676, 257, 2.09],
  ['右四', 113, 625, 317, 2.34],
  ['右五', 114, 564, 315, 2.48],
];
const points = {
  facade: [
    900,
    605,
    [
      ['中央輪花', 448, 217, [0, 36.566, 0.216]],
      ['北輪花', 278, 346, [-15.4, 25.354, 0.216]],
      ['南輪花', 619, 346, [15.4, 25.354, 0.216]],
      ['題字中央', 449, 333, [0, 23.951, 1.84]],
      ['北側像足座', 406, 420, [-pedestal, 16.36, 1.975], [-3.62, 16.31, 1.33]],
      ['南側像足座', 493, 420, [pedestal, 16.36, 1.975], [3.62, 16.31, 1.33]],
      ['北內門浮雕', 252, 434, [-15.4, 16.85, 1.47]],
      ['南內門浮雕', 647, 434, [15.4, 16.85, 1.47]],
    ],
  ],
  nave: [
    900,
    603,
    [
      ...left.map((x, i) => [
        '北柱環 ' + (i + 3),
        x,
        bases[i],
        [-9.6, 18.28, -29.2 - i * 9.6],
        [-9.6, 27.15, -29.2 - i * 9.6],
      ]),
      ['東窗輪心', 450, 491, [0, roseCentre, -154.6], [0, 30.62, -154.6]],
      ['華蓋頂十字', 450, 554, [0, 10.49, -116]],
    ],
  ],
  Chancel: [
    900,
    600,
    [
      ['北環下緣', 225, 106, [-9.6, 18.28, -105.86], [-9.6, 27.15, -105.86]],
      ['北講壇簷', 206, 321, [-9.6, 9.404, -104.3], [-9.6, 10.353, -104.3]],
      ['北講壇腰帶', 201, 408, [-9.6, 5.92, -104.3]],
      ['東窗輪心', 450, 301, [0, roseCentre, -154.6], [0, 30.62, -154.6]],
      ['祭壇北角', 397, 495, [-2.5, 3.03, -109.965], [-2.5, 2.55, -109.965]],
      ['祭壇南角', 503, 495, [2.5, 3.03, -109.965], [2.5, 2.55, -109.965]],
      ['北座燭台', 377, 470, [-3.606, 4.235, -114.8], [-3.606, 3.275, -114.8]],
      ['南座燭台', 522, 470, [3.606, 4.235, -114.8], [3.606, 3.275, -114.8]],
    ],
  ],
  roof: [
    900,
    745,
    lights.map(([label, id, u, v, h], index) => {
      const slot = index < 5 ? index : 14 - index;
      const p = mapped.find((row) => row.id === order[slot]);
      const former = mapped.find((row) => row.id === id);
      return [
        label + '像頂',
        u,
        v,
        [p.x, p.h + p.base - 0.024 + heights[slot], -p.d],
        [former.x, former.h + former.base - 0.024 + h, -former.d],
      ];
    }),
  ],
  Door: [
    430,
    650,
    [
      ...[-3.12, -1.86, 1.86, 3.12].map((x, i) => [
        '獅首托架 ' + (i + 1),
        [109, 155, 277, 323][i],
        112,
        [x, 14.81, 1.86],
      ]),
      ['左側立像足座', 123, 73, [-pedestal, 16.36, 1.975], [-3.62, 16.31, 1.33]],
      ['右側立像足座', 307, 73, [pedestal, 16.36, 1.975], [3.62, 16.31, 1.33]],
      ['左門框面具', 68, 283, [-3.006, 8.209, 1.481], [-3.006, 7.97, 2.275]],
      ['右門框面具', 364, 283, [3.006, 8.209, 1.481], [3.006, 7.97, 2.275]],
    ],
  ],
};
const fix = (x) => +x.toFixed(3);
function project(r, w, h, [x, Y, Z]) {
  const f = (Math.max(w, h) * r.mm) / 36;
  const d = r.direction * (r.z - Z),
    q = Y - r.y;
  const depth = r.corrected ? d : d * Math.cos(r.pitch) + q * Math.sin(r.pitch);
  const vertical = r.corrected
    ? q - d * Math.tan(r.pitch)
    : q * Math.cos(r.pitch) - d * Math.sin(r.pitch);
  return [fix(w / 2 + (r.direction * x * f) / depth), fix(h / 2 - (vertical * f) / depth)];
}
// The two pixels-per-metre scales are different. Fit symmetric X at the
// current height and depth without changing the sill or moving either camera.
const gain = (file, w, h) =>
  project(
    current.find((r) => r.file === file),
    w,
    h,
    [1, 16.36, 1.975],
  )[0] -
  w / 2;
const g1 = gain('facade', 900, 605),
  g2 = gain('Door', 430, 650);
const xFit = ((g1 * (493 - 406)) / 2 + (g2 * (307 - 123)) / 2) / (g1 * g1 + g2 * g2);
assert.ok(Math.abs(xFit - pedestal) < 0.005);
const result = [];
for (const c of current) {
  const { file } = c;
  const b = old.find((row) => row.file === file);
  const [w, h, items] = points[file];
  const marks = items.map(([title, x, y, now, then = now]) => {
    const before = project(b, w, h, then);
    const refit = project(c, w, h, then);
    const after = project(c, w, h, now);
    const err = ([u, v]) => fix((100 * Math.hypot(x - u, y - v)) / w);
    return {
      title,
      photo: [x, y],
      before,
      refit,
      after,
      world: now,
      oldWorld: then,
      errors: [err(before), err(refit), err(after)],
    };
  });
  const rms = [0, 1, 2].map((j) =>
    fix(Math.sqrt(marks.reduce((s, m) => s + m.errors[j] ** 2, 0) / marks.length)),
  );
  if (file === 'roof') rms[1] = null;
  console.log(
    file,
    rms,
    '%',
    marks.map((m) => m.errors[2]),
  );
  result.push({ file, w, h, rms, marks });
}
await fs.writeFile(root + 'landmarks.json', JSON.stringify(result, null, 2) + '\n');
