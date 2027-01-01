import { type Point } from './masonry.ts';
import { type Yard, repeat, sides, PI, tau, sin, cos, grid } from './masonry.ts';

// Study of the visible ruins only. The pool datum is retained below the apron.
export function archaeology(b: Yard) {
  b.at([0, -5.1, 13], 0, () => {
    b.box('earth', 0, -0.142, 0, 20, 0.27, 38);
    b.box('earth', 0, 0.34, -7.2, 20, 0.7, 5.7);
    b.box('earth', 0, 0.34, 7.15, 20, 0.7, 5.6);
    sides((s) => b.box('earth', s * 7.141, 0.34, 0, 5.74, 0.7, 8.8));
    repeat(4, (j) =>
      b.box('earth', 0, 0.0865 * (j + 1), -10.8 + 0.235 * j, 20, 0.173 * (j + 1), 0.245),
    );
    repeat(8, (k) =>
      b.at([0, 0, 0], (k * PI) / 4, () => {
        const edge = grid(9, 1, (u, v) => {
          const z = 3.72 + v * 2.55;
          return [(u - 0.5) * z * 0.838, 0.701 + 0.009 * sin(k * 3 * u), z];
        });
        b.put(edge, 'earth', [0, 0, 0]);
        repeat(4, (j) =>
          repeat(11, (i) => {
            const a = (i - 5) * 0.283 + 0.083 * (j % 2);
            if ((k === 3 || k === 6) && i >= 3 && i < 7 && j >= 2) return;
            const n = sin(k * 35 + i * 13 + j * 61);
            b.box(
              'earth',
              a,
              0.092 + j * 0.175 + 0.021 * n,
              3.71 + n * 0.084,
              0.281 + 0.032 * n,
              0.18,
              0.56 + 0.113 * n,
              0.038 * n,
              1 + 0.18 * n,
            );
          }),
        );
        repeat(4, (j) =>
          repeat(4, (i) => {
            const n = cos(i * 37 + j * 18 + k * 7);
            if (n < -0.3) return;
            b.box(
              'trim',
              0.276 * (i - 1.5) + 0.01 * n,
              0.024,
              1.76 + j * 0.28,
              0.27,
              0.036,
              0.27,
              0.006 * n,
              0.62,
            );
          }),
        );
        // Surviving black and white paving and a broken terracotta channel.
        // East and west are the two breaks in the octagonal rim.
        repeat(3, (j) =>
          repeat(9, (i) => {
            if ((k === 3 && i > 5) || (k === 6 && i < 3) || sin(i * 23 + j * 3 + k * 9) < -0.781)
              return;
            const at = (i - 4) * 0.419;
            const r = 4.769 + j * 0.414;
            b.box('inside', at, 0.712, r, 0.413, 0.019, 0.412, 0, 1.61);
            b.at([at, 0.725, r], PI / 4, () => b.box('slate', 0, 0, 0, 0.23, 0.011, 0.23, 0, 0.42));
          }),
        );
        sides((s) =>
          repeat(10, (i) => {
            if ((k === 0 || k === 4) && Math.abs(i - 4.5) < 1.4) return;
            const x = (i - 4.5) * 0.332;
            b.box('brick', x, 0.722 + 0.008 * sin(17 * i + k), 4.15 + s * 0.104, 0.325, 0.081, 0.061);
          }),
        );
        if (k === 0 || k === 4) {
          b.box('dark', 0, 0.722, 4.246, 0.326, 0.017, 0.816);
          sides((s) => b.box('brick', 0.205 * s, 0.74, 4.246, 0.083, 0.092, 0.822));
          for (let i = 0; i < 3; i += 1) {
            const r = 3.03 + i * 0.204;
            b.box('brick', 0, 0.093 + i * 0.182, r, 1.133, 0.177, 0.241);
            b.box('trim', 0, 0.186 + i * 0.182, r, 0.941, 0.018, 0.212, 0, 0.78);
          }
        }
        b.box('earth', 0, 0.711, 5.83, 3.96, 0.027, 0.122);
        if (k === 4) return;
        repeat(14, (j) =>
          repeat(15, (i) => {
            const n = sin(i + j * 2 + k);
            if (j > 11 + 2 * n || (j >= 9 && i > 5 && i < 10)) return;
            b.box(
              'brick',
              (i - 7) * 0.48 + 0.185 * (j % 2),
              0.773 + j * 0.146,
              8.72 + 0.06 * n,
              0.468,
              0.137,
              0.46 + n * 0.073,
              0.017 * n,
              0.68 + n * 0.223,
            );
          }),
        );
        b.box('brick', -2.76, 1.64, 8.16, 1.28, 1.98, 1.24);
      }),
    );
    // The present ceiling and beams bound the excavated volume.
    repeat(8, (i) =>
      b.at([0, 0, 0], (i * PI) / 4, () => {
        b.rod('brick', 0, 1.1, 7.176, 0.582, 0.837, 1, 12);
        b.rod('earth', 0, 1.55, 7.176, 0.598, 0.061, 0.97, 12);
        b.box('lamp', 0, 3.731, 6.942, 0.476, 0.033, 0.166);
      }),
    );
    repeat(12, (i) => b.box('lead', 0, 3.88, i * 1.8 - 10.2, 19.99, 0.21, 0.27));
    b.box('dark', 0, 4.05, 0, 20, 0.18, 22.4);
    b.rod('earth', 0, 0.001, 0, 3.81, 0.026, 1, 8);
  });
}
// Metalwork panels occupy different surfaces of the octagonal chapel.
// u,v run left-to-right and bottom-to-top as seen from the interior.
function register(b: Yard, id: number, place: (u: number, v: number) => Point) {
  const g = grid(36, 30, place);
  const uv = g.getAttribute('uv');
  repeat(uv.count, (i) =>
    uv.setXY(
      i,
      ((id % 4) + 0.007 + uv.getX(i) * 0.986) / 4,
      (3 - Math.floor(id / 4) + 0.007 + uv.getY(i) * 0.986) / 4,
    ),
  );
  b.put(g, 'repousse', [0, 0, 0]);
}
function urn(b: Yard) {
  register(b, 8, (u, v) => [(u - 0.5) * 2.489, 1.539 + v * 0.45, 0.553 + 0.013 * sin(PI * u * 10)]);
  register(b, 9, (u, v) => [(u - 0.5) * 1.854, 0.301 + v * 0.807, 1.559 + 0.013 * cos(PI * u * 6)]);
  b.box('red', 0, 0.067, 1.826, 2.526, 0.132, 0.704);
  register(b, 15, (u, v) => [(u - 0.5) * 2.51, 0.136, 2.176 - 0.695 * v]);
  sides((s) => {
    b.rod('silver', s * 1.31, 1.71, 0.502, 0.053, 1.109, 1, 12);
    b.ball('gold', s * 1.31, 2.308, 0.5, 0.061);
    b.box('brocade', s * 1.05, 0.66, 1.473, 0.146, 1.086, 0.087, -0.027 * s);
    b.bar('gold', [s * 1.148, 0.092, 1.547], [s * 1.091, 1.168, 1.547], 0.021);
  });
  b.box('slate', 0, 0.11, 0, 3.43, 0.22, 1.98);
  b.box('bronze', 0, 0.813, 0, 2.89, 1.23, 1.481);
  b.box('red', 0, 1.436, 0, 2.82, 0.071, 1.32);
  b.box('dark', 0, 1.759, 0, 2.53, 0.51, 0.919);
  b.box('silver', 0, 2.038, 0, 2.642, 0.093, 1.116);
  const hood = grid(32, 15, (u, v) => [
    (u - 0.5) * (2.573 - 0.31 * sin(v * PI)),
    2.056 + 0.27 * sin(v * PI),
    0.51 * cos(v * PI),
  ]);
  b.put(hood, 'silver', [0, 0, 0]);
  for (const y of [0.313, 1.204, 1.364, 1.525, 1.972, 2.053])
    b.box('gold', 0, y, 0, 2.964, 0.042, y > 1.48 ? 1.01 : 1.54);
  repeat(5, (i) => {
    const x = (i - 2) * 0.622;
    b.rod('bronze', x, 1.79, 0.502, 0.061, 0.612, 1, 12);
    b.rod('silver', x, 2.127, 0.502, 0.093, 0.105, 0.31, 9);
    b.ball('gold', x, 2.229, 0.502, 0.041);
    if (i === 4) return;
    b.box('silver', x + 0.311, 1.75, 0.476, 0.513, 0.417, 0.026);
    b.hoop('bronze', x + 0.311, 1.75, 0.516, 0.2, 0.047, 8);
    b.hoop('gold', x + 0.311, 1.75, 0.533, 0.146, 0.028, 8);
    b.hoop('silver', x + 0.311, 0.847, 0.768, 0.242, 0.041, 26);
  });
  b.box('red', 0, 0.704, 1.079, 2.145, 1.016, 0.733);
  b.box('trim', 0, 1.219, 1.11, 2.17, 0.066, 0.78);
  b.box('bronze', 0, 0.711, 1.445, 1.947, 0.822, 0.051);
  repeat(3, (i) => {
    const x = (i - 1) * 0.631;
    sides((s) => b.box('silver', x + 0.297 * s, 0.72, 1.51, 0.026, 0.79, 0.037));
    b.hoop('silver', x, 0.711, 1.491, 0.217, 0.029, 18);
    repeat(12, (j) =>
      b.ball(
        'gold',
        x + 0.255 * cos((tau * j) / 12),
        0.716 + 0.269 * sin((tau * j) / 12),
        1.503,
        0.022,
      ),
    );
  });
}
export function crypt(b: Yard) {
  b.at([0, -5.1, -122], 0, () => {
    b.rod('red', 0, 0.016, 0, 4.34, 0.03, 1, 8);
    repeat(8, (i) =>
      b.at([0, 0, 0], (i * PI) / 4, () => {
        for (const d of [2.79, 3.047, 3.141]) b.box('trim', 0, 0.033, d, 0.83 * d, 0.006, 0.041);
        repeat(10, (j) =>
          b.box('trim', (j - 4.5) * 0.234, 0.034, 2.914, 0.179, 0.006, 0.041, 0, 0.914),
        );
      }),
    );
    register(b, 14, (u, v) => [(u - 0.5) * 3.346, 4.558, (v - 0.5) * 3.346]);
    b.rod('dark', 0, 4.685, 0, 4.59, 0.117, 1, 8);
    // Long panels alternate with smaller chamfer panels.
    repeat(8, (k) =>
      b.at([0, 0, 0], (k * PI) / 4, () => {
        const face = k % 2 ? 3.92 : 3.69;
        const w = k % 2 ? 2.59 : 3.704;
        if (k) {
          b.box('dark', 0, 1.62, face, w, 3.24, 0.159);
          const cloth = k === 4 ? 5 : 6 + (k % 2);
          register(b, cloth, (u, v) => [
            (0.5 - u) * (w - 0.138),
            0.842 + v * 2.095,
            face - 0.165 - 0.008 * cos(u * 47),
          ]);
          register(b, 10 + (k % 2), (u, v) => [
            (0.5 - u) * (w - 0.123),
            0.149 + v * 0.562,
            face - 0.178,
          ]);
          if (k === 4)
            sides((s) => {
              register(b, s < 0 ? 12 : 13, (u, v) => [
                s * 1.24 + (0.5 - u) * (0.384 + 0.116 * sin(v * PI)),
                2.016 + v * 1.138,
                face - 0.384 - 0.156 * sin(PI * u) * sin(PI * v),
              ]);
            });
          b.box('slate', 0, 0.411, face - 0.102, w - 0.14, 0.714, 0.092);
          sides((s) => {
            b.rod('silver', s * (w / 2 - 0.102), 1.746, face - 0.212, 0.064, 2.413, 1, 12);
            b.box('gold', s * (w / 2 - 0.107), 0.481, face - 0.218, 0.028, 0.611, 0.045);
          });
        } else sides((s) => b.box('bronze', s * 1.472, 1.631, face, 0.804, 3.262, 0.215));
        for (const y of [0.152, 0.805, 2.99, 3.169, 3.261]) {
          if (k || y > 2.9)
            b.box(y === 0.805 ? 'gold' : 'silver', 0, y, face - 0.069, w + 0.144, 0.099, 0.254);
        }
        b.rod('silver', w * 0.5, 1.617, face - 0.101, 0.146, 3.19, 1, 8);
        const cove = grid(24, 22, (u, v) => {
          const t = v * PI * 0.5;
          const z = face - (face - 1.77) * (1 - cos(t));
          return [((u - 0.5) * z * w) / face, 3.244 + 1.318 * sin(t), z];
        });
        b.put(cove, 'bronze', [0, 0, 0]);
        repeat(7, (j) => {
          const t = (j / 7) * PI * 0.5,
            t2 = ((j + 1) / 7) * PI * 0.5;
          const point = (a: number) => 1.77 + (face - 1.77) * cos(a);
          b.bar(
            'silver',
            [((point(t) * w) / face) * 0.5, 3.21 + 1.31 * sin(t), point(t)],
            [((point(t2) * w) / face) * 0.5, 3.21 + 1.31 * sin(t2), point(t2)],
            0.075,
          );
        });
        const panel = [0, 2, 4, 3, 2, 1, 0, 3][k];
        register(b, panel, (u, v) => {
          const a = 0.766 + (v - 0.5) * 0.987;
          const side = (u - 0.5) * Math.sqrt(Math.max(0.0001, 1 - (2 * v - 1) ** 2));
          const r =
            1.691 +
            (face - 1.77) * cos(a) -
            0.014 * cos(12 * u) * sin(27 * v) -
            0.072 * sin(u * PI) * sin(v * PI);
          return [-0.569 * w * side, 3.15 + 1.317 * sin(a), r];
        });
        repeat(2, (i) => {
          const bead = grid(72, 7, (u, v) => {
            const a = tau * u,
              t = 0.766 + (0.5 + i * 0.036) * sin(a);
            const r = 0.038 * cos(v * tau);
            return [
              (w * 0.29 + i * 0.044) * cos(a),
              3.149 + 1.317 * sin(t) + r,
              1.698 + (face - 1.77) * cos(t) + 0.044 * sin(v * tau),
            ];
          });
          b.put(bead, 'gold', [0, 0, 0]);
        });
        b.box('silver', 0, 4.527, 1.68, 1.54, 0.12, 0.21);
        b.ball('lamp', 0, 4.442, 1.56, 0.042);
      }),
    );
    repeat(9, (i) =>
      repeat(9, (j) => {
        if (Math.hypot(i - 4, j - 4) > 4.61) return;
        b.box('bronze', 0.361 * (i - 4), 4.61, 0.361 * (j - 4), 0.267, 0.059, 0.267, 0, 1.32);
      }),
    );
    b.at([0, 0, -2.19], 0, () => urn(b));
    sides((s) =>
      repeat(3, (i) => {
        const z = 5.9 + i * 2.96;
        b.rod('brick', s * 3.3, 2.11, z, 0.31, 4.227, 1, 16);
        [0, 0.149, 0.303, 3.93, 4.123].forEach((h) =>
          b.rod('trim', s * 3.3, h, z, 0.419, 0.138, 1.07, 12),
        );
        b.arch('inside', 0, 3.387, z, 6.6, 1.093, 0.199, 0.44, false);
      }),
    );
  });
}
