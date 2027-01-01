import { Color, MathUtils } from 'three/webgpu';
import type { portrait } from './portrait/portrait.js';

// Cross sections in millimetres, from heel to toe. The last curves towards
// the big toe, with a narrow waist and a full, gently flattened toe box.
type Section = [depth: number, halfWidth: number, height: number, inward: number];
const instep: Section[] = [
  [78, 54, 117, 0],
  [97, 57, 105, 1],
  [116, 59, 94, 2],
  [135, 58, 84, 3],
];
const sections: Section[] = [
  [-93, 10, 54, 0],
  [-87, 30, 89, 0],
  [-71, 46, 116, 0],
  [-48, 53, 142, 0],
  [-18, 54, 166, 0],
  [13, 51, 168, -1],
  [44, 50, 146, -2],
  ...instep,
  [157, 53, 78, 5],
  [174, 43, 73, 8],
  [185, 26, 64, 11],
  [190, 9, 49, 13],
];

export function visitorShoes(
  model: ReturnType<typeof portrait>,
  id: number,
  side: number,
  shoe: number,
) {
  const { positions, colors, indices, joints, weights, uv, fabric } = model;
  const bone = side < 0 ? 5 : 10;
  const leather = new Color(shoe);
  const rubber = new Color(0x362f29);
  const lace = new Color(id % 2 ? 0x978272 : 0xe5ddd5);
  const center = (inward: number) => side * (93 - inward);
  function point(x: number, y: number, z: number, color: Color, shade: number) {
    positions.push(x / 1000, y / 1000, z / 1000);
    colors.push(color.r * shade, color.g * shade, color.b * shade);
    uv.push(x / 1000, z / 1000);
    fabric.push(14);
    joints.push(bone, 0, 0, 0);
    weights.push(1, 0, 0, 0);
  }

  // A single closed contour joins the tread, inset welt and leather.
  // Keep heel and forefoot level so both anchors plant during stance.
  sections.forEach(([z, width, height, inward], i) => {
    const start = positions.length / 3;
    const x = center(inward);
    const arch = 4 * (1 - MathUtils.smoothstep(Math.abs(z - 43), 0, 46));
    const rise = height - 36;
    const edge = [
      [width, 8 + arch, 0.59],
      [width + 3, 12 + arch, 0.86],
      [width + 3, 18 + arch, 1],
      [width + 1, 20 + arch, 0.54],
      [width + 3, 22 + arch, 1.24],
      [width + 3, 32, 1.25],
      [width + 1, 35, 0.74],
    ];
    const upper = [
      [width, 36, 0.62],
      [width, 36 + rise * 0.36, 0.91],
      [width * 0.86, 36 + rise * 0.68, 1],
      [width * 0.69, 36 + rise * 0.82, 0.93],
      [width * 0.5, 36 + rise * 0.91, 1],
      [width * 0.25, 36 + rise * 0.97, 0.88],
    ];
    edge.forEach(([u, y, shade]) => point(x + u, y, z, rubber, shade));
    upper.forEach(([u, y, shade]) => point(x + u, y, z, leather, shade));
    point(x, height, z, leather, 1);
    upper.reverse().forEach(([u, y, shade]) => point(x - u, y, z, leather, shade));
    edge.reverse().forEach(([u, y, shade]) => point(x - u, y, z, rubber, shade));
    const n = positions.length / 3 - start;
    if (i) {
      for (let j = 0; j < n; j += 1) {
        const a = start + j;
        const b = start + ((j + 1) % n);
        indices.push(a - n, b - n, a, b - n, b, a);
      }
    }
    if (!i || i === sections.length - 1) {
      const step = i ? 1 : -1;
      let a = i ? start : start + n - 1;
      let b = i ? start + n - 1 : start;
      while (Math.abs(b - a) > 2) {
        indices.push(a, a + step, b, b, a + step, b - step);
        a += step;
        b -= step;
      }
      indices.push(a, a + step, b);
    }
  });

  // Follow the same samples as the upper. Lift only the overpass at
  // each crossing and tuck the ends into the recessed eyelets.
  instep.forEach(([z, width, height, inward], i) => {
    const [nextZ, nextWidth, nextHeight, nextInward] = instep[i + 1] ?? instep[i];
    for (const sign of [-1, 1]) {
      const x = center(inward) + sign * width * 0.5;
      const y = 36 + (height - 36) * 0.91;
      const start = positions.length / 3;
      point(x, y + 0.4, z, rubber, 0.45);
      for (let j = 0; j < 8; j += 1) {
        const a = (Math.PI * j) / 4;
        const dx = 4.4 * Math.cos(a);
        const dz = -4 * Math.sin(a);
        const slope = -0.4 * sign * dx - 0.54 * dz;
        point(x + dx, y + 1.3 + slope, z + dz, rubber, 1.9);
        point(x + dx * 1.1, y - 1.5 + slope, z + dz * 1.1, rubber, 0.54);
        const rim = start + 1 + 2 * j;
        const next = start + 1 + 2 * ((j + 1) % 8);
        indices.push(start, rim, next, rim, rim + 1, next, next, rim + 1, next + 1);
      }
      if (z === nextZ && sign < 0) continue;
      const path = [0.91, 0.97, 1, 0.97, 0.91].map((fraction, k) => {
        const t = k / 4;
        const u = sign * (0.5 - t);
        const across =
          center(MathUtils.lerp(inward, nextInward, t)) + u * MathUtils.lerp(width, nextWidth, t);
        const top = 36 + fraction * (MathUtils.lerp(height, nextHeight, t) - 36);
        const over = sign === side && z !== nextZ ? 4 : 0;
        const lift = k === 2 ? 2 + over : 1.8;
        return [
          across / 1000,
          (top + (k === 0 || k === 4 ? 0 : lift)) / 1000,
          MathUtils.lerp(z, nextZ, t) / 1000,
          0.002,
        ];
      });
      model.cord(path, lace, bone, 5);
    }
  });
}
