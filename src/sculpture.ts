import { pedestal } from './carvings.ts';
import { type Yard, type Point, repeat, grid, tau, sin, cos, sides } from './masonry.ts';

// Individually posed studies. Joint positions follow the CC0 front photograph.
// Negative X is the north jamb. Do not distribute these as generic saints.
type Pose = [number, number, number, number, Point, Point, Point, Point];
const poses: Pose[] = [
  [
    -10.3,
    5.1,
    3.06,
    0.31,
    [-0.41, 1.57, 0.1],
    [-0.42, 2.04, 0.12],
    [0.34, 1.25, 0.21],
    [0.29, 1.5, 0.32],
  ],
  [
    -7.91,
    5.1,
    3.06,
    -0.4,
    [-0.37, 1.39, 0.18],
    [-0.52, 1.87, 0.18],
    [0.34, 1.23, 0.26],
    [0.11, 1.47, 0.42],
  ],
  [
    7.91,
    5.1,
    3.06,
    0.53,
    [-0.33, 1.13, 0.09],
    [-0.17, 0.98, 0.36],
    [0.33, 1.28, 0.22],
    [0.31, 1.68, 0.33],
  ],
  [
    10.3,
    5.1,
    3.06,
    -0.18,
    [-0.29, 1.11, 0.26],
    [0.13, 1.18, 0.41],
    [0.34, 1.21, 0.07],
    [0.39, 1.46, 0.4],
  ],
  [
    -pedestal,
    16.36,
    1.975,
    0.22,
    [-0.43, 1.71, 0.13],
    [-0.44, 2.18, 0.05],
    [0.36, 1.31, 0.14],
    [0.38, 1.1, 0.32],
  ],
  [
    pedestal,
    16.36,
    1.975,
    -0.56,
    [-0.37, 1.12, 0.17],
    [-0.18, 1.26, 0.36],
    [0.28, 1.2, 0.21],
    [0.51, 1.02, 0.34],
  ],
];
export default function sculpture(b: Yard) {
  b.zone = 'portrait';
  poses.forEach(([x, y, z, a, le, lh, re, rh], i) =>
    b.at([x, y, z], a * 0.47, () => {
      b.rod('stone', 0, -0.08, 0, 0.42, 0.16, 1, 12);
      const cloak = grid(45, 28, (u, v) => {
        const t = u * tau;
        const fold = sin(t * (9 + i) + sin(v * 3 + i) * 3 + v * cos(t * 2) * 5);
        const r =
          (0.28 + 0.092 * cos(v * 5.8 + 0.44) + 0.016 * sin(v * 16)) *
          (1 + 0.11 * fold + 0.046 * cos(t * 19 + v * 6));
        return [
          r * cos(t) + a * 0.12 * sin(v * 5),
          0.068 + 1.54 * v + 0.061 * sin(2 * t + v * 3) * sin(v * 3.14),
          r * 0.82 * sin(t) + 0.098 * sin(v * 3.1),
        ];
      });
      b.put(cloak, 'stone', [0, 0, 0]);
      b.ball('stone', 0, 1.51, 0.03, 0.319, 0.147, 0.197);
      b.rod('stone', 0.01, 1.66, 0, 0.097, 0.31);
      b.at([0.016, 1.82, 0.044], a, () => {
        b.ball('stone', 0, 0, 0, 0.144, 0.199, 0.16);
        b.ball('stone', 0, 0.064, -0.039, 0.168, 0.17, 0.168);
        b.rod('stone', 0, -0.009, 0.159, 0.034, 0.103, 0.37);
        sides((s) => {
          b.ball('shade', s * 0.057, 0.026, 0.141, 0.031, 0.01, 0.008);
          b.ball('stone', s * 0.052, 0.05, 0.145, 0.052, 0.017, 0.018);
        });
        repeat(11, (j) =>
          b.ball(
            'stone',
            sin((tau * j) / 11) * 0.143,
            0.08,
            cos((tau * j) / 11) * 0.135 - 0.006,
            0.049,
            0.057 + 0.027 * sin(i + j),
            0.047,
          ),
        );
        if (i === 4)
          repeat(8, (j) =>
            b.bar(
              'gold',
              [0, 0, -0.16],
              [0.4 * sin((j * tau) / 8), 0.43 * cos((j * tau) / 8), -0.18],
              0.023,
              5,
              0.01,
            ),
          );
      });
      sides((s) => {
        const elbow = s < 0 ? le : re,
          hand = s < 0 ? lh : rh;
        b.bar('stone', [s * 0.229, 1.513, 0.05], elbow, 0.142, 11, 0.82);
        b.ball('stone', ...elbow, 0.119);
        b.bar('stone', elbow, hand, 0.112, 10, 0.52);
        b.ball('stone', ...hand, 0.062, 0.088, 0.057);
      });
    }),
  );
}
