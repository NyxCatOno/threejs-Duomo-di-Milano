// Reproject the apse into Filius humanitas' 2004 facade view.
// Keep its four calibration points separate from the five-view comparison.
import fs from 'node:fs/promises';
import exifr from 'exifr';
import assert from 'node:assert/strict';
import { roseCentre, cornice, eastApex } from '../src/apse.ts';
const source = 'W20151945';
const { FocalLengthIn35mmFormat: mm } = await exifr.parse('references/' + source + '.jpg');
const width = 657,
  height = 876;
const f = (height * mm) / 36;
const eye = 0.76;
const sill = 5.81;
const span = 10.2;
const controls = [
  [span / 2, sill, 156.06, 262, 605],
  [-span / 2, sill, 156.06, 410, 609],
  [span / 2, 22.18, 156.06, 265, 379],
  [-span / 2, 22.18, 156.06, 413, 379],
];
function project([x, y, d], [cameraDepth, pitch, yaw]) {
  const z = cameraDepth - d;
  const u = -x * Math.cos(yaw) - z * Math.sin(yaw);
  const v = z * Math.cos(yaw) - x * Math.sin(yaw);
  const t = (y - eye) * Math.cos(pitch) - v * Math.sin(pitch);
  const s = f / (v * Math.cos(pitch) + (y - eye) * Math.sin(pitch));
  return [width / 2 + u * s, height / 2 - t * s];
}
function distance(observed, predicted) {
  return Math.hypot(observed[0] - predicted[0], observed[1] - predicted[1]);
}
const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
let camera = [211, 0.29, 0],
  error = Infinity;
for (let round = 0; round < 8; round += 1) {
  const [z, p, yaw] = camera;
  const step = 0.28 ** round;
  for (let a = -11; a <= 11; a += 1)
    for (let b = -11; b <= 11; b += 1)
      for (let c = -5; c <= 5; c += 1) {
        const pose = [z + step * a, p + step * b * 0.013, yaw + step * c * 0.009];
        const r = rms(controls.map((pt) => distance(pt.slice(3), project(pt, pose))));
        if (r < error) {
          camera = pose;
          error = r;
        }
      }
}
const points = [
  ['圓窗中心', [341, 347], [0, 31.38, 156.486], [0, roseCentre, 156.45]],
  ['中央尖拱頂', [343, 274], [0, 43.66, 156.06], [0, eastApex, 156.06]],
  ['左側輪緣', [285, 347], [4.826, 31.38, 156.486], [4.13, roseCentre, 156.45]],
  ['右側輪緣', [397, 347], [-4.826, 31.38, 156.486], [-4.13, roseCentre, 156.45]],
  ['上緣中央', [341, 246], [0, 46.88, 156.17], [0, cornice, 156.17]],
  ['左側飾尖', [278, 466], [3.402, 20.975, 156.58], [4.25, 15.775, 156.42]],
  ['右側飾尖', [398, 466], [-3.402, 20.975, 156.58], [-4.25, 15.775, 156.42]],
];
// The old flanking ornaments occupied different panels. Only homologous
// architectural features (first five) are included in the RMS.
const marks = points.map(([label, photo, old, current]) => {
  const before = project(old, camera),
    after = project(current, camera);
  return { label, photo, before, after, errors: [distance(photo, before), distance(photo, after)] };
});
const summary = [0, 1].map((i) => rms(marks.slice(0, 5).map((m) => m.errors[i])));
assert.ok(camera.every(Number.isFinite) && mm === 33);
const result = { source, width, height, mm, eye, controls, camera, error, marks, summary };
await fs.writeFile(
  'research/architecture/section.json',
  JSON.stringify(result, (_, v) => (typeof v === 'number' ? +v.toFixed(5) : v), 2) + '\n',
);
console.log(summary, error, camera);
for (const m of marks) console.log(m.label, m.photo, m.after.map(Math.round), m.errors.map(Math.round));
