import * as T from 'three/webgpu';
import {
  type Yard,
  type Point,
  type Paint,
  grid,
  repeat,
  sides,
  tau,
  PI,
  cos,
  sin,
} from './masonry.ts';

type Section = [number, number, number, number, number];
function casting(b: Yard, metal: Paint, sections: Section[]) {
  const line = new T.CatmullRomCurve3(sections.map(([x, y, z]) => new T.Vector3(x, y, z)));
  const n = (sections.length - 1) * 5;
  const frames = line.computeFrenetFrames(n, false);
  const mesh = grid(16, n, (u, v) => {
    const i = Math.round(v * n),
      t = v * (sections.length - 1),
      j = Math.min(Math.floor(t), sections.length - 2);
    const width = (a: number) => sections[j][a] * (1 - t + j) + sections[j + 1][a] * (t - j);
    const p = line.getPointAt(v);
    p.addScaledVector(frames.normals[i], width(3) * cos(u * tau));
    p.addScaledVector(frames.binormals[i], width(4) * sin(u * tau));
    return p.toArray() as Point;
  });
  b.put(mesh, metal, [0, 0, 0]);
}
function horse(b: Yard) {
  // A silhouette study in the round. Profile heads towards the west facade.
  const m = 'copper';
  casting(b, m, [
    [0, 2.38, 1.96, 0.08, 0.11],
    [0, 2.53, 1.45, 0.66, 0.63],
    [0, 2.46, 0.82, 0.65, 0.82],
    [0, 2.37, 0, 0.71, 0.81],
    [0, 2.56, -0.97, 0.69, 0.87],
    [0, 3.19, -1.36, 0.54, 0.68],
    [0, 3.99, -1.67, 0.4, 0.45],
    [0, 4.23, -1.91, 0.36, 0.38],
    [0, 3.94, -2.22, 0.31, 0.32],
    [0, 3.5, -2.52, 0.21, 0.22],
    [0, 3.39, -2.66, 0.08, 0.08],
  ]);
  casting(b, m, [
    [0, 2.94, 1.56, 0.08, 0.06],
    [0, 2.63, 2.09, 0.25, 0.26],
    [0.27, 1.76, 2.42, 0.21, 0.22],
    [0.42, 1, 2.81, 0.13, 0.14],
    [0.23, 0.57, 2.89, 0.015, 0.014],
  ]);
  sides((s) => {
    const x = s * 0.4;
    const z = s === 1 ? 1.11 : 2.03;
    b.ball(m, x, 2.28, 1.36, 0.38, 0.72, 0.53);
    casting(b, m, [
      [x, 2.48, 1.36, 0.33, 0.34],
      [x, 1.7, 1.01, 0.25, 0.24],
      [x, 1.09, z + 0.14, 0.169, 0.156],
      [x, 0.32, z, 0.108, 0.123],
      [x, 0.16, z - 0.02, 0.15, 0.14],
    ]);
    b.rod('bronze', x, 0.123, z - 0.071, 0.192, 0.24, 0.74);
    const raised = s === 1;
    const foot: Point = [x, raised ? 0.87 : 0.11, raised ? -2.25 : -1.61];
    casting(b, m, [
      [x, 2.79, -0.96, 0.34, 0.31],
      [x, 1.97, -1.04, 0.239, 0.222],
      [x, raised ? 1.88 : 1.21, raised ? -2.04 : -1.24, 0.168, 0.13],
      [x, foot[1] + 0.19, foot[2] + 0.05, 0.1, 0.11],
      [...foot, 0.14, 0.15],
    ]);
    b.ball('bronze', ...foot, 0.146, 0.154, 0.187);
    b.bar(m, [s * 0.18, 4.32, -1.88], [s * 0.26, 4.79, -1.93], 0.12, 8, 0.1);
    b.ball('bronze', s * 0.31, 4.11, -2.11, 0.055);
    b.bar('bronze', [s * 0.24, 3.61, -2.46], [s * 0.33, 4.37, -1.86], 0.047);
    b.bar('bronze', [s * 0.24, 3.61, -2.46], [s * 0.48, 3.86, -0.51], 0.031);
    b.ball(m, s * 0.62, 2.93, 0, 0.16, 0.43, 0.79);
    b.bar('bronze', [s * 0.7, 2.93, 0.22], [s * 0.7, 2.29, 0.22], 0.044);
  });
  repeat(13, (k) => b.ball(m, 0, 3.26 + k * 0.09, -0.72 - k * 0.075, 0.23, 0.19, 0.15));
  // Rider's cloak, boots, reins and sword.
  casting(b, m, [
    [0, 2.88, 0.93, 0.05, 0.09],
    [0, 3.28, 0.28, 0.71, 0.49],
    [0, 3.78, 0.12, 0.5, 0.34],
    [0, 4.54, 0.07, 0.62, 0.39],
    [0, 4.81, 0, 0.38, 0.24],
    [0, 4.94, 0, 0.17, 0.16],
  ]);
  b.ball(m, 0, 5.13, -0.052, 0.243, 0.323, 0.265);
  b.ball('bronze', 0, 5.43, -0.089, 0.416, 0.113, 0.38);
  b.rod(m, 0, 5.52, -0.073, 0.284, 0.176, 1.04, 16);
  b.ball(m, 0, 5.093, -0.294, 0.12, 0.076, 0.091);
  sides((s) => {
    b.bar(m, [s * 0.26, 3.39, 0.11], [s * 0.74, 2.99, -0.69], 0.241, 12, 0.73);
    b.bar('bronze', [s * 0.74, 3, -0.69], [s * 0.75, 2.14, -0.48], 0.156, 10, 0.71);
    b.ball('bronze', s * 0.75, 2.13, -0.58, 0.146, 0.11, 0.251);
    b.bar(m, [s * 0.48, 4.59, 0], [s * 0.67, 4.02, 0.1], 0.205, 10, 0.76);
    b.bar(m, [s * 0.67, 4.02, 0.1], [s * 0.44, 3.88, -0.63], 0.153, 10, 0.67);
    b.ball('bronze', s * 0.44, 3.88, -0.63, 0.12);
  });
  b.bar('bronze', [-0.65, 3.6, -0.1], [-0.86, 2.16, 1.24], 0.065);
}
function lion(b: Yard) {
  b.ball('shade', 0, 1, 0, 0.78, 0.7, 1.61);
  b.ball('stone', 0, 1.61, -1.13, 0.82, 0.87, 0.79);
  b.ball('trim', 0, 1.76, -1.63, 0.57, 0.54, 0.59);
  b.ball('stone', 0, 1.52, -2, 0.37, 0.28, 0.37);
  b.ball('shade', 0, 1.72, -2.26, 0.16, 0.09, 0.12);
  sides((s) => {
    b.ball('stone', s * 0.51, 0.82, 1, 0.46, 0.64, 0.84);
    b.ball('trim', s * 0.49, 0.62, -1.29, 0.34, 0.321, 0.96);
    b.ball('shade', s * 0.26, 1.9, -2.12, 0.067, 0.052, 0.041);
    b.ball('stone', s * 0.48, 2.18, -1.53, 0.18, 0.211, 0.091);
    repeat(4, (i) => b.ball('stone', s * (0.31 + i * 0.124), 0.53, -2.11, 0.111, 0.17, 0.276));
    repeat(9, (i) =>
      b.ball(
        'stone',
        s * (0.53 + 0.23 * sin(i * 0.4)),
        1.06 + 0.152 * i,
        -1.37 - 0.18 * sin(i * 1.57),
        0.184,
        0.25,
        0.289,
      ),
    );
  });
}
export function monument(b: Yard) {
  b.at([0.61, 0, 107.46], 0, () => {
    repeat(6, (i) =>
      b.box(
        i % 2 ? 'shade' : 'stone',
        0,
        -0.825 + i * 0.177,
        0,
        16.7 - i * 0.97,
        0.187,
        16.7 - i * 0.77,
      ),
    );
    b.box('stone', 0, 0.746, 0, 6.53, 1.27, 10.19);
    b.box('bronze', 0, 2.45, 0, 5.94, 2.48, 9.49);
    b.box('shade', 0, 5.62, 0, 4.49, 4.31, 7.77);
    b.box('stone', 0, 5.71, 0, 4.63, 3.19, 7.88);
    [1.21, 1.41, 3.62, 3.87, 4.16, 7.3, 7.73, 8.1].forEach((y, i) => {
      const w = [6.81, 6.52, 6.31, 5.84, 5.12, 5.01, 5.44, 5.17][i];
      b.box('trim', 0, y, 0, w, 0.23, 3.49 + w);
    });
    sides((s) => {
      b.at([4.49 * s, 0.03, -0.18], 0, () => lion(b));
      b.at([0, 0, 0], PI * s * 0.5, () => {
        repeat(17, (i) => {
          const x = (i - 8) * 0.519,
            y = 2.83 + 0.17 * sin(i * 3.57);
          b.ball('copper', x, y, 3, 0.17, 0.191, 0.137);
          b.bar('copper', [x - 0.051, 1.89, 2.94], [x, y - 0.19, 3], 0.216, 8, 0.79);
          b.bar('bronze', [x - 0.21, 2, 3.14], [x + 0.18, 3.43, 3.1], 0.031);
        });
        repeat(7, (i) => b.box('shade', (i - 3) * 0.92, 5.57, 2.34, 0.07, 2.8, 0.13));
      });
      b.hoop('bronze', 0, 5.8, s * 3.96, 0.91, 0.11, 24);
      repeat(21, (k) =>
        b.ball(
          'copper',
          0.87 * sin((k * tau) / 21),
          5.8 + 0.87 * cos((k * tau) / 21),
          s * 4.04,
          0.13,
          0.166,
          0.078,
        ),
      );
    });
    repeat(4, (i) =>
      b.at([0, 0, 0], (i * PI) / 2, () => {
        b.box('iron', 0, 0.32, 8.31, 16.68, 0.08, 0.081);
        repeat(54, (j) =>
          b.rod('iron', (j - 27) * 0.308, 0.04, 8.31, j % 9 ? 0.026 : 0.061, j % 9 ? 1.14 : 1.49),
        );
      }),
    );
    b.at([0, 8.19, 0], 0, () => horse(b));
  });
}
