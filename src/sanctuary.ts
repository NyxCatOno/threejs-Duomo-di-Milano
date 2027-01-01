import { type Yard, repeat, sides, cos, sin, tau, PI, grid } from './masonry.ts';

// The drum, dome ribs and projecting cases are separate from the high altar table.
export function baldachin(b: Yard) {
  b.at([0, 0, -116], 0, () => {
    const dome = grid(96, 40, (u, v) => {
      const a = u * tau,
        t = v * PI * 0.5;
      const r = 1.82 * cos(t) * (0.97 + 0.025 * cos(16 * a));
      return [r * sin(a), 7.31 + 1.89 * sin(t), r * cos(a)];
    });
    b.put(dome, 'silver', [0, 0, 0]);
    repeat(8, (k) =>
      b.at([0, 0, 0], (k * PI) / 4, () => {
        // Rinceaux are modelled on the dome surface, rather than in its tangent plane.
        const point = (t: number): [number, number, number] => {
          const a = 0.265 * cos(t) * (1 + 0.16 * cos(t * 4));
          const phi = 0.452 + 0.309 * sin(t) * (1 + 0.14 * cos(4 * t));
          const r = 1.846 * cos(phi);
          return [r * sin(a), 7.31 + 1.899 * sin(phi), r * cos(a)];
        };
        repeat(28, (i) =>
          b.bar('bronze', point((i * tau) / 28), point(((i + 1) * tau) / 28), 0.023, 6),
        );
        repeat(9, (i) => {
          const [x, y, z] = point(((i + 0.5) * tau) / 9);
          b.ball('silver', x * 0.734, y * 0.698 + 2.45, z + 0.046, 0.086, 0.092, 0.058);
        });
        b.hoop('gold', 0, 7.851, 1.751, 0.138, 0.043, 20);
      }),
    );
    for (const y of [6.087, 6.17, 7.275, 7.394]) {
      b.rod('bronze', 0, y, 0, 2.066, 0.117, 0.975, 48);
      b.rod('gold', 0, y + 0.051, 0, 2.071, 0.042, 1, 48);
    }
    b.rod('bronze', 0, 6.821, 0, 1.827, 1.13, 1, 32);
    b.rod('gold', 0, 9.31, 0, 0.39, 0.38, 0.68, 16);
    b.ball('bronze', 0, 9.694, 0, 0.28, 0.325, 0.28);
    repeat(16, (i) =>
      b.at([0, 0, 0], (i * PI) / 8, () => {
        repeat(9, (j) => {
          const a = (PI * j) / 18;
          b.bar(
            'gold',
            [0, 7.32 + 1.89 * sin(a), 1.814 * cos(a)],
            [0, 7.32 + 1.89 * sin(a + PI / 18), 1.814 * cos(a + PI / 18)],
            0.031,
          );
        });
        b.rod('bronze', 0, 7.56, 1.79, 0.084, 0.561, 1.29);
        b.ball('gold', 0, 7.886, 1.79, 0.101, 0.142, 0.101);
        b.hoop('gold', 0, 6.606, 1.862, 0.166, 0.029, 19);
        b.ball('bronze', 0, 6.606, 1.862, 0.14, 0.133, 0.081);
        b.bar('gold', [-0.334, 6.769, 1.84], [0.327, 6.769, 1.84], 0.024);
        if (i % 2 === 0) {
          for (const y of [2.07, 2.26, 5.84, 6.04, 6.22])
            b.rod('bronze', 0, y, 1.65, 0.207, 0.142, 1.137, 16);
          b.rod('bronze', 0, 3.93, 1.65, 0.172, 3.79, 1, 16);
          repeat(9, (j) =>
            b.rod(
              'gold',
              0.171 * sin((j * tau) / 9),
              4.05,
              1.65 + 0.17 * cos((j * tau) / 9),
              0.017,
              3.37,
              1,
              5,
            ),
          );
        }
      }),
    );
    b.rod('bronze', 0, 2.39, 0, 1.98, 1.78, 0.96, 16);
    repeat(4, (j) => b.rod('gold', 0, 2.035 + j * 0.319, 0, 2, 0.07, 1.02, 24));
    repeat(12, (j) =>
      b.at([0, 0, 0], (j * PI) / 6, () => {
        b.arch('gold', 0, 4.95, 1.316, 0.596, 0.417, 0.037, 0.091, false);
        sides((s) => b.rod('gold', s * 0.291, 4.49, 1.306, 0.035, 0.934, 1, 8));
      }),
    );
  });
  // The central arch is recessed in the stone altar between two plain panels.
  b.box('trim', 0, 3.045, -111.231, 4.989, 0.04, 2.37);
  b.box('bronze', 0, 2.81, -111.149, 4.42, 0.099, 2.24);
  b.box('frontal', 0, 2.19, -110.152, 4.13, 1.238, 0.108);
  b.arch('bronze', 0, 2.289, -110.081, 0.923, 0.382, 0.045, 0.079, false);
  for (const y of [1.585, 1.661, 2.806]) b.box('bronze', 0, y, -110.103, 4.37, 0.075, 0.181);
  sides((s) => {
    for (const x of [0.46, 0.663, 2.027]) {
      const h = x < 0.5 ? 0.633 : 1.162;
      b.rod('bronze', s * x, 1.651 + h / 2, -110.097, 0.057, h, 1, 10);
      for (const y of [1.679, 1.616 + h]) b.rod('bronze', s * x, y, -110.093, 0.081, 0.069, 1.13, 10);
    }
    // West-facing pulpits wrapped around the east crossing piers.
    b.at([9.6 * s, 0, -107.2], 0, () => {
      b.rod('wood', 0, 6.04, 0, 2.595, 1.78, 1, 16);
      for (const y of [4.84, 5.046, 5.162, 6.721, 6.91, 7.051, 9.143, 9.404]) {
        b.rod('bronze', 0, y, 0, 2.799, 0.157, 1.031, 16);
        b.rod('gold', 0, y + 0.071, 0, 2.888, 0.034, 1, 16);
      }
      b.rod('wood', 0, 9.268, 0, 2.904, 0.278, 1, 16);
      const arc = grid(132, 8, (u, v) => {
        const a = (u - 0.5) * 2.32 - s * 0.189;
        const r = 2.796 + 0.048 * sin(v * PI);
        return [r * sin(a), 5.266 + v * 1.365, r * cos(a)];
      });
      b.put(arc, s < 0 ? 'north' : 'south', [0, 0, 0]);
      repeat(48, (i) =>
        b.at([0, 0, 0], (tau * i) / 48, () => {
          b.rod('gold', 0, 6.899, 2.76, 0.067, 0.194, 0.558, 6);
          b.rod('bronze', 0, 9.121, 2.713, 0.094, 0.312, 1.29, 6);
        }),
      );
      repeat(16, (j) =>
        b.at([0, 0, 0], ((j + 0.5) * PI) / 8, () => {
          b.box('bronze', 0, 5.918, 2.617, 0.95, 1.526, 0.161);
          b.box('bronze', 0, 5.896, 2.698, 0.908, 1.354, 0.052);
          b.rod('gold', 0.478, 5.924, 2.695, 0.048, 1.42, 1, 8);
          b.bar('bronze', [0, 3.82, 1.223], [0, 4.807, 2.69], 0.129, 9, 1.38);
          if (j % 2 === 0) {
            b.rod('inside', 0, 2.44, 2.169, 0.18, 4.76, 1, 12);
            b.rod('bronze', 0, 4.158, 2.172, 0.185, 1.234, 1.889, 10);
            repeat(6, (k) =>
              b.bar('bronze', [0, 3.6, 2.169], [(k - 2.5) * 0.127, 4.799, 2.591], 0.059, 6, 1.49),
            );
            for (const y of [0.2, 0.33, 4.378, 4.56])
              b.rod('bronze', 0, y, 2.169, 0.283, 0.131, 1.1, 12);
          }
        }),
      );
    });
    b.at([s * 8.07, 0, -114.3], (-s * PI) / 2, () => organCase(b, s));
  });
}

// Two registers and five bays, from the organ case in W110514417.
// The instrument behind the case and the opposite case are not documented here.
function organCase(b: Yard, side: number) {
  b.box('wood', 0, 13.2, -1.51, 13.85, 13.4, 3.14);
  b.box('dark', 0, 13.248, 0.08, 13.2, 11.2, 0.116);
  for (const y of [7.27, 7.59, 7.81, 18.39, 18.77, 19.37, 19.52, 19.77, 20.06]) {
    b.box('bronze', 0, y, 0.311, 14.14, 0.198, 1.36);
    b.box('gold', 0, y + 0.098, 1.031, 14.25, 0.053, 0.083);
  }
  b.box('wood', 0, 19.27, 0.247, 14.1, 0.817, 1.281);
  repeat(49, (i) => b.box('gold', (i - 24) * 0.282, 19.56, 1.114, 0.126, 0.281, 0.164));
  sides((k) => {
    b.box('wood', k * 3.423, 20.935, 0.204, 7.09, 0.731, 1.524, -k * 0.232);
    for (const y of [20.917, 21.101])
      b.box('bronze', k * 3.423, y, 0.866, 7.103, 0.169, 0.32, -k * 0.232);
    b.rod('bronze', k * 6.632, 13.23, 0.802, 0.561, 11.017, 1, 14);
    repeat(16, (j) =>
      b.rod(
        'gold',
        k * 6.632 + 0.538 * cos((j * PI) / 8),
        13.23,
        0.802 + 0.538 * sin((j * PI) / 8),
        0.047,
        10.01,
        1,
        6,
      ),
    );
    for (const y of [8, 8.263, 17.683, 18.071])
      b.rod('gold', k * 6.632, y, 0.802, 0.738, 0.256, 1.09, 12);
  });
  b.hoop('gold', 0, 21.431, 1.163, 0.917, 0.144, 30);
  b.hoop('bronze', 0, 21.431, 1.147, 0.729, 0.177, 34);
  b.ball('bronze', 0, 21.431, 1.147, 0.671, 0.819, 0.317);
  repeat(5, (j) => {
    const x = (j - 2) * 2.396;
    const tall = j % 2 === 0;
    for (const tier of [0, 1]) {
      const base = tier ? 13.736 : 7.81;
      const h = tier ? 3.31 : 4.48;
      const w = 2.033;
      b.arch('bronze', x, base + h, 0.62, w, 1.041, 0.142, 0.84, false);
      b.arch('gold', x, base + h, 1.029, w, 0.961, 0.065, 0.122, false);
      sides((k) => {
        b.rod('bronze', x + k * 1.098, base + h * 0.51, 0.658, 0.135, h * 1.041, 1, 12);
        b.rod('gold', x + k * 1.098, base + h, 0.658, 0.174, 0.246, 1.081);
      });
      const count = tall ? 7 : 11;
      repeat(count, (i) => {
        const u = i / (count - 1) - 0.5;
        const pipe = x + u * 1.773;
        const length =
          h * (tall ? 0.956 : 0.691) +
          0.36 -
          Math.abs(u) * (tall ? 2.114 : 1.874) +
          (side > 0 ? 0.08 : 0);
        const r = tall ? 0.127 : 0.079;
        b.rod('silver', pipe, base + length * 0.5 + 0.153, 0.698, r, length, 1, 12);
        b.rod('silver', pipe, base + 0.191, 0.698, 0.027, 0.317, r / 0.027, 12);
        b.box('dark', pipe, base + 0.647, 0.703 + r, 1.394 * r, 0.071, 0.027);
        b.rod('lead', pipe, base + length + 0.163, 0.698, r * 1.038, 0.051);
      });
      b.box('bronze', x, base, 0.61, 2.512, 0.266, 1.211);
      b.box('gold', x, base + 0.168, 1.149, 2.511, 0.057, 0.116);
      if (tier && tall) {
        b.hoop('gold', x, base + 0.539, 1.267, 0.339, 0.072, 22);
        sides((k) =>
          b.bar('gold', [x, base + 0.197, 1.16], [x + k * 0.791, base + 0.7, 1.119], 0.072, 7, 0.38),
        );
      }
    }
  });
}
