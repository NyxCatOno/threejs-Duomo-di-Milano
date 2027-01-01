import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Yard, type Point, grid, repeat, sides, tau, PI, cos, sin } from './masonry.ts';
import type { Rosa } from './rosa.ts';

// Tapered locks, braid and drapery folds. Keep the section parameter in step
// with the curve even when the anchors have very different spacing.
type Section = [number, number, number, number];
function modeller(b: Yard, paint: 'verderame' | 'lionStone') {
  const strips: T.BufferGeometry[] = [];
  function lock(points: Section[]) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
    const length = (points.length - 1) * 5;
    const frames = path.computeFrenetFrames(length, false);
    strips.push(
      grid(8, length, (u, v) => {
        const k = Math.round(v * length);
        const t = path.getUtoTmapping(v, 0) * (points.length - 1);
        const j = Math.min(points.length - 2, Math.floor(t));
        const r = T.MathUtils.lerp(points[j][3], points[j + 1][3], t - j);
        return path
          .getPointAt(v)
          .addScaledVector(frames.normals[k], r * cos(tau * u))
          .addScaledVector(frames.binormals[k], r * sin(tau * u))
          .toArray() as Point;
      }),
    );
  }
  const finish = () => b.put(mergeGeometries(strips), paint, [0, 0, 0]);
  return { lock, finish };
}
function horse(b: Yard, cast: Rosa) {
  const m = 'verderame';
  b.put(cast.horse, m, [0, 0, 0]);
  const { lock, finish } = modeller(b, m);
  repeat(23, (i) => {
    const a = (i * tau) / 23;
    const x = 0.184 * cos(a),
      y = 0.25 * sin(a);
    lock([
      [x * 0.4, 2.49, 2, 0.03],
      [x, 2.69 + y, 2.65, 0.064],
      [x + 0.064, 2.61 + y, 3.22, 0.073],
      [x + 0.13, 2.45 + y, 3.72 + 0.09 * cos(4 * a), 0.046],
      [x + 0.1, 2.31 + y + 0.07 * sin(6 * a), 4.18 + 0.22 * sin(5 * a), 0.004],
    ]);
  });
  sides((s) => {
    b.ball('bronze', s * 0.451, 0.089, -2.032 + (s > 0 ? 0.24 : -0.035), 0.193, 0.148, 0.226);
    b.ball('bronze', s * 0.437, 0.092, s > 0 ? 0.179 : 1.722, 0.192, 0.14, 0.23);
    // Eyes, noseband, curb bit, reins and breastplate.
    b.ball('dark', s * 0.308, 4.191, -2.312, 0.069, 0.062, 0.077);
    b.ball(m, s * 0.309, 4.219, -2.321, 0.078, 0.033, 0.09);
    b.ball('dark', s * 0.247, 3.768, -2.826, 0.044, 0.069, 0.067);
    b.hoop('bronze', s * 0.322, 3.602, -2.517, 0.123, 0.028, 16);
    lock([
      [s * 0.265, 3.58, -2.53, 0.048],
      [s * 0.363, 3.862, -2.25, 0.052],
      [s * 0.387, 4.362, -1.979, 0.068],
      [0, 4.654, -1.855, 0.055],
    ]);
    lock([
      [0, 4.025, -2.772, 0.039],
      [s * 0.253, 3.913, -2.658, 0.052],
      [s * 0.304, 3.71, -2.554, 0.053],
      [s * 0.117, 3.459, -2.435, 0.037],
    ]);
    lock([
      [s * 0.324, 3.645, -2.537, 0.026],
      [s * 0.51, 3.394, -1.67, 0.023],
      [s * 0.651, 3.636, -0.89, 0.024],
      [s * 0.469, 3.844, -0.478, 0.031],
    ]);
    lock([
      [0, 2.36, -2.02, 0.059],
      [s * 0.54, 2.755, -1.776, 0.047],
      [s * 0.737, 2.933, -1.204, 0.059],
      [s * 0.563, 2.77, -0.373, 0.063],
    ]);
    repeat(8, (i) =>
      b.ball('bronze', s * (0.191 + i * 0.073), 2.52 + i * 0.057, -1.991 + i * 0.085, 0.056),
    );
    repeat(14, (i) => {
      const t = i / 14;
      lock([
        [s * 0.067, 4.599 - t * 1.45, -1.673 + t * 0.992, 0.08],
        [s * (0.21 + 0.12 * t), 4.53 - t * 1.44, -1.53 + t * 1.01, 0.109],
        [s * 0.493, 4.35 - t * 1.49, -1.455 + t * 0.816, 0.062],
        [s * (0.49 + 0.062 * sin(i)), 4.314 - t * 1.486, -1.246 + t * 0.823, 0.006],
      ]);
    });
    // Saddlecloth and cinch.
    b.put(
      grid(29, 12, (u, v) => {
        const z = (u - 0.5) * 2.25;
        const y = 2.16 + 0.89 * v + 0.133 * cos(u * 4.2) + 0.041 * sin(u * 18);
        return [s * (0.804 - 0.18 * v + 0.028 * sin(u * 26)), y, z];
      }),
      m,
      [0, 0, 0],
    );
    lock([
      [s * 0.772, 2.832, -0.32, 0.074],
      [s * 0.73, 1.98, -0.314, 0.068],
      [s * 0.49, 1.39, -0.39, 0.065],
      [0, 1.241, -0.41, 0.067],
    ]);
  });
  // Double-breasted tunic, sash and wind-lifted cloak.
  const coat = grid(56, 28, (u, v) => {
    const a = u * tau;
    const radius = 0.41 + 0.153 * cos(v * 6.1) + 0.031 * sin(13 * a + v * 2);
    return [
      radius * sin(a),
      2.941 + v * 1.68 + 0.126 * cos(a) * (1 - v),
      0.148 + radius * 0.78 * cos(a) + v * 0.185,
    ];
  });
  b.put(coat, m, [0, 0, 0]);
  b.put(
    grid(54, 22, (u, v) => {
      const a = (u - 0.5) * PI * 1.27;
      const flutter = 0.087 * sin(13 * a + v * 1.4) + 0.035 * cos(28 * a - v);
      return [
        (1.07 - 0.44 * v + flutter) * sin(a),
        2.83 + v * 1.782 + 0.19 * cos(a * 3.3) * (1 - v),
        0.349 + (1.081 - 0.72 * v + flutter) * cos(a),
      ];
    }),
    m,
    [0, 0, 0],
  );
  b.rod(m, 0, 4.66, 0.308, 0.211, 0.621);
  b.put(cast.face, m, [0, 5.027, 0.197], [2.22, 2.26, 2.22]);
  b.ball(m, 0, 5.085, 0.342, 0.224, 0.291, 0.211);
  b.ball(m, 0, 5.251, 0.269, 0.395, 0.096, 0.479);
  b.rod(m, 0, 5.386, 0.293, 0.282, 0.274, 1.12, 24);
  b.rod('bronze', 0, 5.347, 0.293, 0.318, 0.052, 1, 24);
  b.ball('bronze', 0, 5.37, -0.038, 0.086, 0.088, 0.04);
  sides((s) => {
    lock([
      [0, 4.908, -0.094, 0.04],
      [s * 0.128, 4.877, -0.108, 0.052],
      [s * 0.27, 4.926, -0.07, 0.01],
    ]);
    repeat(6, (i) =>
      lock([
        [s * 0.19, 5.19, 0.264 + i * 0.021, 0.074],
        [s * 0.217, 5.002, 0.293 + i * 0.024, 0.055],
        [s * 0.143, 4.787, 0.39 + i * 0.021, 0.019],
      ]),
    );
    b.ball(m, s * 0.543, 4.403, 0.266, 0.25, 0.233, 0.317);
    repeat(8, (i) => b.rod(m, s * 0.711, 4.316, 0.087 + i * 0.049, 0.027, 0.26));
    const z = s === 1 ? 0.575 : 0.444;
    lock([
      [s * 0.523, 4.402, 0.312, 0.201],
      [s * 0.739, 3.938, z, 0.183],
      [s * 0.56, 3.813, -0.096, 0.164],
      [s * 0.47, 3.84, -0.498, 0.127],
    ]);
    b.ball(m, s * 0.46, 3.847, -0.513, 0.124, 0.115, 0.16);
    lock([
      [s * 0.343, 3.158, 0.18, 0.266],
      [s * 0.673, 2.998, -0.419, 0.233],
      [s * 0.807, 2.778, -0.649, 0.214],
    ]);
    lock([
      [s * 0.809, 2.835, -0.63, 0.197],
      [s * 0.863, 2.34, -0.483, 0.169],
      [s * 0.877, 1.979, -0.302, 0.129],
    ]);
    b.ball(m, s * 0.873, 1.965, -0.469, 0.167, 0.12, 0.337);
    lock([
      [s * 0.672, 2.91, -0.21, 0.033],
      [s * 0.953, 2.235, -0.415, 0.034],
      [s * 0.996, 1.836, -0.419, 0.031],
      [s * 0.751, 1.835, -0.419, 0.029],
    ]);
    repeat(5, (i) => b.ball('bronze', s * 0.139, 3.73 + i * 0.168, 0.007 - i * 0.047, 0.039));
    repeat(6, (i) =>
      lock([
        [s * 0.33, 4.522 - i * 0.121, 0.25, 0.034],
        [s * 0.643, 4.489 - i * 0.183, 0.491, 0.047],
        [s * 0.81, 4.348 - i * 0.204, 0.838, 0.021],
      ]),
    );
  });
  b.bar('bronze', [-0.715, 3.548, -0.183], [-0.983, 1.884, 1.633], 0.053);
  b.bar('bronze', [-0.743, 3.316, -0.37], [-0.714, 3.683, 0.01], 0.051);
  b.bar(m, [0.462, 3.873, -0.56], [0.721, 3.734, -1.48], 0.035);
  finish();
}
function lion(b: Yard, cast: Rosa) {
  const m = 'lionStone';
  b.put(cast.lion, m, [0, 0, 0]);
  const { lock, finish } = modeller(b, m);
  sides((s) => {
    b.ball('granito', s * 0.223, 2.565, -1.977, 0.073, 0.064, 0.074);
    repeat(19, (i) => {
      const a = i / 18;
      const y = 3.051 - a * 1.388;
      const x = 0.355 + 0.323 * sin(a * PI) + 0.078 * sin(i * 2.11);
      const k = sin(i * 3.81);
      lock([
        [s * (x - 0.107), y, -1.77, 0.046],
        [s * x, y + 0.144 * k, -1.636, 0.083],
        [s * (x + 0.076), y - 0.233, -1.449 + 0.164 * k, 0.075],
        [s * (x + 0.126), y - 0.344, -1.334, 0.052],
        [s * (x + 0.079), y - 0.59, -0.994 + 0.171 * k, 0.004],
      ]);
    });
    repeat(9, (i) => {
      const y = 2.81 - i * 0.098;
      lock([
        [s * 0.524, y, -1.014, 0.06],
        [s * 0.716, y - 0.131, -0.81, 0.114],
        [s * 0.87, y - 0.223, -0.475, 0.078],
        [s * 0.848, y - 0.53, -0.27, 0.014],
      ]);
    });
    repeat(4, (i) =>
      lock([
        [s * 0.139, 2.087, -2.17, 0.063],
        [s * (0.209 + 0.047 * i), 1.97, -2.018, 0.067],
        [s * 0.21, 1.523 - i * 0.077, -1.943, 0.012],
      ]),
    );
  });
  lock([
    [0.31, 1.208, 1.913, 0.11],
    [0.81, 0.95, 2.341, 0.102],
    [1.04, 0.516, 1.832, 0.099],
    [1.093, 0.467, 0.639, 0.064],
    [1.144, 0.693, 0.105, 0.13],
    [1.131, 0.833, -0.059, 0.012],
  ]);
  finish();
}
const medallion = new T.CircleGeometry(1, 32);
export function monument(b: Yard, cast: Rosa) {
  b.at([0.61, 0, 107.46], 0, () => {
    repeat(9, (i) =>
      b.box('granito', 0, -0.79 + i * 0.204, 0, 16.41 - i * 0.862, 0.212, 16.56 - i * 0.696),
    );
    b.box('granito', 0, 1.612, 0, 6.723, 1.28, 10.31);
    for (const y of [1.26, 1.69, 2.21]) b.box('granito', 0, y, 0, 6.865, 0.087, 10.423);
    b.box('granito', 0, 2.886, 0, 5.324, 1.97, 8.238);
    b.box('pietra', 0, 3.087, 0, 5.42, 2.274, 8.24);
    b.box('verderame', 0, 5.46, 0, 4.51, 2.61, 7.45);
    b.box('granito', 0, 7.561, 0, 4.761, 1.42, 7.747);
    [1.61, 1.87, 3.91, 4.151, 6.73, 6.87, 7.52, 7.758, 7.917, 8.12].forEach((y, i) => {
      const width = [7.33, 6.71, 5.81, 5.33, 4.87, 4.94, 5.02, 5.29, 5.72, 5.94][i];
      b.box(i % 3 ? 'granito' : 'pietra', 0, y, 0, width, 0.172, width + 2.94);
    });
    sides((s) => {
      b.at([s * 4.91, 1.38, -0.21], (-s * PI) / 2, () => {
        b.box('granito', 0, -0.21, -0.647, 3.6, 1.386, 4.138);
        b.box('granito', 0, 0.135, -1.01, 3.6, 0.994, 3.12);
        b.box('granito', 0, -0.09, -2.235, 3.6, 0.68, 1.42);
        b.at([0, 0.065, 0], s * 0.61, () => lion(b, cast));
      });
    });
    repeat(4, (i) => {
      const long = i < 2;
      const d = long ? 2.26 : 3.731;
      const w = long ? 7.46 : 4.54;
      const angle = [PI / 2, -PI / 2, 0, PI][i];
      b.at([0, 0, 0], angle, () => {
        if (long)
          for (const sign of [-1, 1]) {
            const x = sign * 2.992;
            b.hoop('granito', x, 2.953, 2.804, 0.723, 0.089, 26);
            b.put(medallion, 'pietra', [x, 2.953, 2.788], [0.64, 0.64, 0.099]);
            repeat(16, (k) => {
              const a = k / 15;
              b.bar(
                'granito',
                [x + sign * (a - 0.4), 2.139 + 0.55 * a, 2.91],
                [x + sign * (1.15 * a - 0.657), 2.43 + 0.81 * a, 2.94],
                0.039,
                5,
                0.08,
              );
            });
          }
        b.put(cast.sides[i], 'rosaFrieze', [0, 4.187, d]);
        const n = long ? 26 : 16;
        repeat(n, (k) => {
          const x = ((k - (n - 1) / 2) * w) / n;
          b.box('pietra', x, 7.712, d + 0.341, 0.151, 0.208, 0.31);
          if (k % 3 === 0) b.ball('granito', x, 7.197, d + 0.177, 0.151, 0.152, 0.076);
        });
        if (long) {
          b.hoop('bronze', 0, 7.282, d + 0.533, 0.665, 0.103, 26);
          repeat(29, (k) => {
            const a = (tau * k) / 29;
            b.box(
              'verderame',
              0.653 * sin(a),
              7.282 + 0.653 * cos(a),
              d + 0.578,
              0.113,
              0.297,
              0.144,
              0.75 - a,
            );
          });
          sides((s) =>
            repeat(9, (k) =>
              b.box(
                'bronze',
                s * (0.941 + 0.108 * k),
                7.651 - k * 0.084,
                d + 0.385,
                0.917 - 0.06 * k,
                0.093,
                0.137,
                s * 0.396,
              ),
            ),
          );
        } else {
          b.box('granito', 0, 2.973, d + 0.51, 3.98, 1.71, 0.27);
          b.box('pietra', 0, 2.973, d + 0.679, 3.741, 1.518, 0.097);
          b.box('granito', 0, 2.973, d + 0.749, 3.528, 1.313, 0.098);
        }
        sides((s) => {
          b.hoop('bronze', s * (w * 0.5 - 0.41), 2.893, d + 0.429, 0.446, 0.044, 18);
          repeat(9, (j) => {
            const a = j * 0.141;
            b.bar(
              'bronze',
              [s * (w * 0.5 - 0.138 - j * 0.097), 2.27 + j * 0.081, d + 0.47],
              [s * (w * 0.5 + 0.14 - j * 0.114), 2.6 + j * 0.102 + 0.26 * sin(a), d + 0.477],
              0.048,
              5,
              0.06,
            );
          });
        });
        for (const y of [-0.448, 0.24, 0.458]) b.box('iron', 0, y, 8.418, 16.878, 0.062, 0.071);
        repeat(57, (j) => {
          const x = (j - 28) * 0.3;
          b.rod('iron', x, -0.19, 8.418, j % 7 ? 0.023 : 0.054, 1.38);
          b.rod('iron', x, 0.581, 8.418, j % 7 ? 0.051 : 0.086, 0.153, 0.1);
        });
      });
    });
    b.at([0, 8.264, -0.49], 0, () => horse(b, cast));
  });
}
