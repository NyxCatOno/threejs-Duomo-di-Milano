import { Color, MathUtils } from 'three/webgpu';
import type { portrait } from './portrait/portrait.js';

const { PI, cos, sin, exp, hypot } = Math;
const { lerp, smoothstep } = MathUtils;
type Point = [x: number, y: number, z: number, light: number];

export function visitorScarf(model: ReturnType<typeof portrait>, id: number) {
  const { positions, colors, indices, joints, weights, uv, fabric } = model;
  const hand = id % 6 === 1 ? -1 : 1;
  const wool = new Color(hand < 0 ? 0x9a5237 : 0xd5bd91);
  const seams: [number, number][] = [];

  // Follow the cloth in metres, including the extra length inside each crease.
  function sweep(n: number, rows: number, sample: (a: number, j: number) => Point, loop = false) {
    const first = fabric.length;
    const stride = n + 1;
    function join(low: number, high: number) {
      for (let k = 0; k < n; k += 1) {
        const a = low + k;
        const b = high + k;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    for (let j = 0; j < rows; j += 1) {
      const start = fabric.length;
      let u = 0;
      for (let k = 0; k <= n; k += 1) {
        const [x, y, z, light] = sample(2 * PI * (k / n - 0.5), j);
        const distance = (i: number) =>
          hypot(x - positions[3 * i], y - positions[3 * i + 1], z - positions[3 * i + 2]);
        const prev = start + k - stride;
        if (k) u += distance(start + k - 1);
        uv.push(u, j ? uv[2 * prev + 1] + distance(prev) : 0);
        positions.push(x, y, z);
        colors.push(wool.r * light, wool.g * light, wool.b * light);
        fabric.push(17);
        joints.push(1, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
      // Anchor the weave at the sternum as the circumference narrows.
      const middle = uv[2 * start + n];
      for (let k = 0; k <= n; k += 1) uv[2 * (start + k)] -= middle;
      if (j) join(start - stride, start);
      seams.push([start, start + n]);
    }
    const last = fabric.length - stride;
    if (loop) {
      join(last, first);
      return;
    }
    // Close across the thickness so a rippled hem keeps its profile.
    for (let k = 0; k < n / 2; k += 1) {
      const front = n / 4 + k;
      const back = (n + n / 4 - k) % n;
      const next = (back + n - 1) % n;
      if (k) {
        indices.push(first + front + 1, first + front, first + back);
        indices.push(last + front, last + front + 1, last + back);
      }
      if (k + 1 < n / 2) {
        indices.push(first + front + 1, first + back, first + next);
        indices.push(last + front + 1, last + next, last + back);
      }
    }
  }

  // The lower edge dips over the sternum, then climbs onto both shoulders.
  // Turn both selvages back under the wrap to meet the lining at the neck.
  const lining = [
    [1, 0.004, -0.005, 0.83],
    [1, 0.006, -0.014, 0.74],
    [1, 0.002, -0.027, 0.61],
    [0.95, -0.003, -0.039, 0.46],
    [0.49, 0, -0.054, 0.44],
    [0.1, 0.006, -0.04, 0.46],
    [0, -0.003, -0.024, 0.54],
    [0, -0.005, -0.011, 0.72],
  ];
  const steps = 23;
  sweep(
    56,
    steps + 1 + lining.length,
    (a, j) => {
      const s = sin(a);
      const c = cos(a);
      const front = Math.max(0, c);
      const across = s * hand;
      const bottom =
        1.467 - 0.113 * front ** 1.65 + 0.061 * across * front - 0.023 * Math.min(0, c) ** 2;
      const top = 1.532 - 0.04 * front ** 1.5 - 0.009 * across;
      const [t, dy, dr, shade] = lining[j - steps - 1] ?? [j / steps, 0, 0, 1];
      const y = lerp(bottom, top, t) + dy + 0.003 * sin(3 * a + id + t * 2);
      // Two pinched valleys fan out from one side of the neck.
      const fold = (center: number, width: number) => exp(-(((t - center) / width) ** 2));
      const valley =
        fold(0.31 + 0.19 * across + 0.047 * sin(3 * a + id), 0.073) +
        0.79 * fold(0.69 + 0.066 * across + 0.065 * sin(2 * a - id), 0.088);
      const roll = sin(PI * t);
      const relief = j <= steps ? 0.014 * roll - 0.012 * valley + 0.004 * sin(5 * a + 3 * t + id) : 0;
      const radius = lerp(0.154, 0.101, t) + dr + relief;
      const z = lerp(0.034, 0.008, t) + (radius + 0.004) * c;
      const light = shade * (0.92 - 0.26 * valley - 0.12 * t + 0.045 * sin(4 * a + 2 * t));
      return [radius * s, y, z, light];
    },
    true,
  );

  // Keep the shorter end behind the long one. Both follow the coat over
  // the chest, then hang free below it, with a slight twist at the fringe.
  for (const inner of [true, false]) {
    const hem = inner ? 1.187 : 1.114;
    function end(u: number, t: number): Point {
      const y = lerp(hem, 1.404, t) + 0.007 * u * hand * (1 - t);
      const tuck = smoothstep(y, 1.305, 1.414);
      const chest = smoothstep(y, 1.15, 1.275);
      const center = inner ? -0.012 + 0.021 * t : 0.054 + 0.009 * sin(PI * t) - 0.022 * t;
      const width = (inner ? 0.041 : 0.046) - 0.014 * tuck;
      const x = hand * center + width * u;
      const pleat = sin(6 * u + 2 * t + id) + 0.42 * cos(10 * u - 3 * t);
      const depth = (inner ? 0.153 : 0.174) + 0.017 * chest - (inner ? 0.04 : 0.045) * tuck;
      const z = depth - 0.98 * x * x + 0.004 * pleat + 0.006 * u * hand * (1 - t);
      const shade = (inner ? 0.69 : 0.94) - 0.17 * tuck + 0.052 * pleat;
      return [x, y, z, shade];
    }
    sweep(24, 18, (a, j) => {
      const t = j / 17;
      const [x, y, z, shade] = end(sin(a), t);
      const thickness = 0.003 + 0.004 * smoothstep(t, 0, 0.11) + 0.003 * t;
      return [x, y, z + thickness * cos(a), shade * (0.87 + 0.13 * cos(a))];
    });
    for (let k = -6; k <= 6; k += 1) {
      const [x, y, z, shade] = end(k / 6.7, 0);
      const length = 0.027 + 0.005 * sin(5 * k + id);
      sweep(4, 4, (a, j) => {
        const t = 1 - j / 3;
        const radius = 0.0023 - 0.00135 * t;
        return [
          x + radius * sin(a) + 0.003 * t * sin(k + 2 * t),
          y + 0.002 - length * t,
          z + radius * cos(a) + 0.003 * t * t,
          shade * (0.82 + 0.1 * sin(k)),
        ];
      });
    }
  }
  return seams;
}
