import { type Yard, PI, tau, cos, sin, repeat, sides } from './masonry.ts';

// Levels follow the banding on the nearest visible drum in the terrace
// photograph, with a separate open crown rather than a plain taper.
export function drum(b: Yard, x: number, z: number, y: number, h: number, r: number) {
  b.spires.push([x, y, z]);
  b.at([x, y, z], 0, () => {
    b.rod('stone', 0, 0.234 * h, 0, 0.733 * r, 0.468 * h, 0.901, 8);
    b.rod('shade', 0, 0.531 * h, 0, 0.611 * r, 0.152 * h, 0.86, 8);
    b.rod('shade', 0, 0.648 * h, 0, 0.36 * r, 0.134 * h, 0.871, 8);
    b.rod('stone', 0, 0.787 * h, 0, 0.352 * r, 0.207 * h, 0.827, 8);
    b.rod('stone', 0, 0.932 * h, 0, 0.235 * r, 0.132 * h, 0.484, 8);
    b.rod('trim', 0, 0.994 * h, 0, 0.207 * r, 0.012 * h, 0.918, 8);
    for (const [k, size] of [
      [0.014, 0.9],
      [0.287, 0.809],
      [0.329, 0.738],
      [0.466, 0.765],
      [0.527, 0.696],
      [0.607, 0.691],
      [0.695, 0.424],
      [0.716, 0.431],
      [0.807, 0.346],
      [0.882, 0.316],
      [0.912, 0.217],
      [0.979, 0.218],
    ]) {
      b.rod('shade', 0, k * h - 0.064, 0, size * r, 0.072, 1, 8);
      b.rod('trim', 0, k * h, 0, size * r, 0.091, 1.053, 8);
    }
    repeat(8, (i) =>
      b.at([0, 0, 0], (i * PI) / 4, () => {
        const a = 0.746 * r;
        b.rod('stone', 0, 0.233 * h, a, 0.131 * r, 0.466 * h, 0.944, 8);
        b.rod('trim', 0, 0.534 * h, 0.681 * r, 0.088 * r, 0.132 * h, 0.88, 6);
        b.rod('stone', 0, 0.622 * h, 0.686 * r, 0.064 * r, 0.069 * h, 0.82, 6);
        b.rod('trim', 0, 0.66 * h, 0.686 * r, 0.118 * r, 0.088 * h, 0.087, 6);
        b.rod('trim', 0, 0.788 * h, 0.319 * r, 0.049 * r, 0.179 * h, 0.94, 6);
        for (const k of [0.023, 0.286, 0.389, 0.465, 0.532, 0.596, 0.655]) {
          const lower = k < 0.48;
          b.rod('trim', 0, k * h, lower ? a : 0.686 * r, (lower ? 0.152 : 0.11) * r, 0.093, 1.13, 8);
        }
        b.fine(() => {
          sides((s) => {
            b.rod('trim', s * 0.087, 0.377 * h, a + 0.061, 0.035, h * 0.18, 1, 6);
            b.rod('stone', s * 0.058, 0.633 * h, 0.662 * r, 0.036, h * 0.112, 0.67, 5);
          });
          b.at([0, 0, 0], PI / 8, () => {
            b.arch('shade', 0, 0.598 * h, 0.562 * r, 0.501, 0.73, 0.092, 0.132);
            b.arch('trim', 0, 0.596 * h, 0.614 * r, 0.491, 0.695, 0.073, 0.107);
            b.hoop('trim', 0, h * 0.646, 0.624 * r, 0.107, 0.064, 12);
            sides((s) => {
              b.bar(
                'stone',
                [0.279 * s, h * 0.592, 0.648 * r],
                [0, h * 0.692, 0.57 * r],
                0.046,
                5,
                0.854,
              );
              repeat(5, (j) =>
                b.bar(
                  'trim',
                  [s * (0.241 - j * 0.052), h * 0.608 + j * 0.229, 0.648 * r],
                  [s * (0.297 - j * 0.052), h * 0.615 + j * 0.229, 0.695 * r],
                  0.024,
                  5,
                  1.427,
                ),
              );
            });
          });
          repeat(6, (j) => {
            const k = j / 6;
            b.bar(
              'stone',
              [0, (0.892 + k * 0.091) * h, (0.255 - k * 0.124) * r],
              [0, (0.899 + k * 0.091) * h, (0.322 - k * 0.142) * r],
              0.036,
              5,
              1.491,
            );
          });
        });
      }),
    );
  });
}

export function terraceScreen(b: Yard) {
  b.zone = 'parapet-ridge';
  for (const start of [15.2, 33.4, 51.6, 69.8])
    sides((s) => {
      const angle = -s * Math.atan2(10.84, 5.15);
      const span = Math.hypot(10.84, 5.15);
      b.at([s * 1.16, 0, -start], -angle, () => {
        repeat(9, (i) => {
          const t = (i + 0.5) / 9;
          const a = s * span * t;
          b.box('stone', a, 47.728 - 0.215 * t, 0, span / 9 - 0.012, 0.342, 0.343, -s * 0.018);
          b.box('trim', a, 47.901 - 0.215 * t, 0, span / 9 - 0.012, 0.065, 0.397, -s * 0.018);
        });
      });
    });
  sides((s) =>
    repeat(8, (j) => {
      const access = s < 0 && j === 0;
      b.at([s * 9.49, 47.17, -6.4 - 9.6 * j], (s * PI) / 2, () => {
        const interval = access ? 3.6 : 9.61;
        for (const dx of access ? [-3, 3] : [0]) {
          b.box('stone', dx, 0.498, 0, interval, 0.978, 0.32);
          for (const h of [0.064, 0.87, 1.06, 3.24, 3.34])
            b.box(h === 0.87 ? 'shade' : 'trim', dx, h, 0, interval, 0.106, 0.436);
        }
        repeat(8, (k) => {
          if (access && (k === 3 || k === 4)) return;
          const a = (k - 3.5) * 1.2;
          b.rod('stone', a - 0.6, 2.175, 0, 0.093, 2.293, 1, 6);
          b.arch('trim', a, 2.105, 0, 1.066, 1.06, 0.109, 0.282);
          b.arch('stone', a, 0.285, -0.175, 0.714, 0.496, 0.074, 0.128);
          b.fine(() => {
            sides((t) => b.bar('trim', [a + 0.54 * t, 1.21, -0.058], [a, 2.932, -0.058], 0.051, 6));
            b.hoop('trim', a, 2.32, -0.112, 0.19, 0.076, 12);
            b.rod('trim', a - 0.6, 3.48, 0, 0.108, 0.21, 0.68, 6);
            b.rod('stone', a - 0.6, 3.615, 0, 0.053, 0.21, 0.49, 6);
          });
        });
      });
    }),
  );
}

export function gable(b: Yard) {
  const initial = b.zone;
  b.zone = 'parapet-gable';
  repeat(7, (k) => {
    const x = (k - 3) * 1.51;
    const base = 46.31 + Math.max(0, 4.08 - Math.abs(k - 3) * 1.273);
    const tip = base + 3.16;
    if (k !== 3) {
      const toward = Math.sign(3 - k);
      const mid = x + 0.754 * toward;
      b.arch('trim', mid, base - 0.618, 0.421, 1.377, 2.21, 0.127, 0.576);
      b.rod('trim', mid, base + 1.91, 0.427, 0.104, 2.85, 0.715, 8);
      b.box('stone', mid, base + 3, 0.426, 0.596, 0.144, 0.278);
      b.rod('stone', mid, base + 3.294, 0.426, 0.117, 0.322, 0.64, 6);
    }
    b.rod('shade', x, (base + 44.627) * 0.5, 0.448, 0.197, base - 44.627, 1, 8);
    for (const z of [0.054, 0.886]) {
      b.arch('trim', x, base, z, 1.428, 2.611, 0.158, 0.292);
      sides((s) => {
        b.bar('stone', [x + s * 0.854, base - 0.38, z], [x, tip, z], 0.132, 6);
        repeat(4, (i) => {
          const a = x + s * (0.731 - 0.171 * i);
          const y = base + 0.186 + 0.708 * i;
          b.bar('trim', [a, y, z], [a + 0.116 * s, y + 0.203, z], 0.046, 5, 1.41);
        });
      });
      repeat(3, (j) => {
        const angle = (tau * j) / 3;
        b.hoop('trim', x + sin(angle) * 0.175, base + 0.52 + cos(angle) * 0.175, z, 0.203, 0.084, 12);
      });
    }
    b.rod('stone', x, tip + 0.272, 0.473, 0.175, 1.733, 0.94, 8);
    b.rod('trim', x, tip + 0.907, 0.473, 0.139, 0.867, 0.336, 6);
    for (const h of [0.13, 0.441, 0.821]) b.rod('trim', x, tip + h, 0.473, 0.206, 0.118, 1.28, 8);
    b.box('stone', x, tip + 0.56, 0.473, 0.803, 0.152, 0.296);
    repeat(4, (j) =>
      b.at([x, tip + 0.52, 0.473], (j * PI) / 2, () => {
        b.bar('trim', [0, 0, 0.119], [0, 0.171, 0.359], 0.075, 6, 1.46);
        b.rod('stone', 0, 0.23, 0.337, 0.096, 0.19, 0.61, 6);
      }),
    );
    if (k === 3) {
      b.rod('stone', 0, tip + 1.655, 0.461, 0.135, 1.868, 0.89, 8);
      b.box('trim', 0, tip + 2.05, 0.464, 1.069, 0.189, 0.244);
    }
  });
  b.zone = initial;
}
