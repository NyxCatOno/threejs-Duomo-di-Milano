import { type Yard, repeat, PI, grid, sides, sin, cos, tau } from './masonry.ts';

const spandrel = grid(32, 2, (u, v) => {
  const curve = Math.sqrt(Math.max(0, (4 - (1 + Math.abs(2 * u - 1)) ** 2) / 3));
  return [u - 0.5, curve + (1 - curve) * v, 0];
});
// Inward-facing facets of the inner choir screen. The large historical lights
// remain in the outer wall, seen through the pointed arcade below the clerestory.
export function ambulatory(b: Yard) {
  const radius = 9.6;
  const bay = 2 * radius * Math.tan(PI / 8);
  const edge = bay / 2;
  const axis = 136;
  const height = 31.2;
  const rise = 6.9;
  const sail = grid(32, 16, (u, v) => {
    const base = Math.sqrt(Math.max(0, (4 - (1 + Math.abs(2 * u - 1)) ** 2) / 3));
    return [
      (u - 0.5) * bay * (1 - v),
      height + 14.4 * Math.sqrt(Math.max(0, 1 - (1 - v) ** 2 * (1 - base ** 2))),
      -radius * (1 - v),
    ];
  });
  [-1, 0, 1].forEach((i) =>
    b.at([0, 0, -axis], (i * PI) / 4, () => {
      b.put(sail, 'vault', [0, 0, 0]);
      b.at([0, 0, -radius], 0, () => {
        b.put(spandrel, 'inside', [0, 24, 0.47], [bay, 7.2, 1]);
        b.arch('rib', 0, 24, 0.34, bay, 7.2, 0.36, 0.74);
        b.arch('inside', 0, 23.85, 0.51, bay - 0.4, 7.18, 0.18, 0.43);
        b.box('inside', 0, 32.43, 0, bay, 2.46, 0.92);
        b.box('inside', 0, 43.02, 0, bay, 5.81, 0.94);
        sides((s) => b.box('inside', s * 2.826, 36.91, 0, bay / 2 - 1.674, 6.62, 0.94));
        b.box(
          i > 0 ? 'eastLeft' : i < 0 ? 'eastRight' : 'eastCentre',
          0,
          36.91,
          0.12,
          3.34,
          6.61,
          0.102,
        );
        b.put(spandrel, 'inside', [0, 38.032, 0.482], [3.48, 2.205, 1]);
        b.arch('rib', 0, 38.03, 0.48, 3.36, 2.16, 0.245, 0.33);
        sides((s) => {
          b.rod('rib', s * 1.7, 35.84, 0.47, 0.141, 4.54);
          b.box('lead', s * 0.54, 36.25, 0.31, 0.106, 5.28, 0.21);
          b.arch('inside', s * 1.21, 24.45, 0.754, 4.862, rise - 0.74, 0.17, 0.35);
        });
        repeat(3, (k) => b.arch('rib', (k - 1) * 1.09, 37.21, 0.37, 0.99, 1.06, 0.078, 0.21));
        [24, 31.27, 33.61, 38.02].forEach((y) => b.box('rib', 0, y, 0.45, bay, 0.146, 0.291));
        b.box('lead', 0, 36.02, 0.238, 3.34, 0.11, 0.17);
        sides((s) => {
          b.rod('inside', s * edge, 37.63, 0.28, 0.317, 13.81, 1, 10);
          b.ball('spot', s * 3.51, 24.28, 0.89, 0.091);
          b.ball('spot', s * 1.64, 32.84, 0.675, 0.072);
        });
      });
    }),
  );
}
export function sanctuaryRails(b: Yard) {
  sides((s) => {
    repeat(6, (j) => {
      const x = s * (3.05 + j * 0.865);
      b.rod('wood', x, 1.64, -109.7, 0.535, 1.14, 1, 8);
      b.box('wood', x, 1.81, -110.13, 0.837, 1.62, 0.17);
      b.arch('wood', x, 2.58, -110.12, 0.708, 0.327, 0.081, 0.179, false);
      b.box('wood', x, 1.378, -109.62, 0.81, 0.117, 0.71);
      b.box('bronze', x, 1.14, -109.18, 0.87, 0.11, 0.126);
    });
    repeat(4, (k) => {
      const x = s * (2.61 + k * 1.835);
      b.rod('bronze', x, 0.561, -104.2, 0.067, 1.09, 0.84, 10);
      b.rod('bronze', x, 0.078, -104.2, 0.225, 0.124, 0.51, 16);
      b.ball('gold', x, 1.15, -104.2, 0.097);
      if (k < 3)
        repeat(8, (i) => {
          const pt = (t: number): [number, number, number] => [
            x + s * t * 1.835,
            1.071 - 0.257 * sin(t * PI),
            -104.2,
          ];
          b.bar('red', pt(i / 8), pt((i + 1) / 8), 0.029);
        });
    });
    b.at([0, 0.96, 0], 0, () => {
      const x = s * 3.63;
      const robe = grid(32, 15, (u, v) => {
        const t = u * tau;
        const wave = 1 + sin(t * 8 + v * 3) * 0.143 + cos(t * 13 + v) * 0.055;
        const rad = (0.271 - 0.108 * v + 0.064 * v ** 5) * wave;
        return [
          cos(t) * rad + s * 0.054 * sin(v * PI),
          1.309 * v + 0.026 * cos(6 * t) * (1 - v),
          sin(t) * rad * 0.88,
        ];
      });
      b.put(robe, 'silver', [x, 3.273, -114.8]);
      b.rod('silver', x, 4.591, -114.8, 0.101, 0.219);
      b.ball('silver', x, 4.488, -114.8, 0.282, 0.146, 0.168);
      b.ball('silver', x, 4.76, -114.8, 0.187, 0.232, 0.197);
      b.hoop('gold', x, 4.831, -115.03, 0.275, 0.024);
      sides((k) => {
        const elbow: [number, number, number] = [x + 0.344 * k, 4.143, -114.743];
        const hand: [number, number, number] = [
          x + k * (k === s ? 0.431 : 0.143),
          4.231 + 0.216 * k * s,
          -114.55,
        ];
        b.bar('silver', [x + k * 0.171, 4.464, -114.8], elbow, 0.119, 9, 0.861);
        b.bar('silver', elbow, hand, 0.087, 8, 0.635);
        b.ball('silver', ...hand, 0.071, 0.092, 0.076);
      });
      b.bar('gold', [x + s * 0.374, 3.294, -114.68], [x + s * 0.496, 4.976, -114.51], 0.021);
      b.rod('silver', x + s * 0.496, 4.988, -114.51, 0.049, 0.173, 0.23, 6);
    });
    b.rod('bronze', s * 5.85, 0.85, -106.22, 0.366, 0.81, 1.28, 12);
    repeat(31, (j) => {
      const a = 2.4 * j;
      const r = 0.551 * Math.sqrt(j / 31);
      const y = 1.48 + 0.33 * cos(r * 2.95);
      const v: [number, number, number] = [s * 5.85 + r * cos(a), y, -106.22 + r * sin(a)];
      b.bar('iron', [s * 5.85, 1.2, -106.22], v, 0.021);
      b.ball(j % 7 ? 'petal' : 'red', ...v, 0.089);
      if (j % 3 === 1)
        repeat(5, (i) => {
          const t = (i * tau) / 5;
          b.ball(
            'petal',
            v[0] + cos(t) * 0.075,
            v[1] + sin(t) * 0.042,
            v[2] + 0.052,
            0.057,
            0.054,
            0.044,
          );
        });
    });
  });
  // Medallion suspended over the sanctuary.
  b.bar('lead', [0, 45.14, -125.7], [0, 34.21, -125.7], 0.042);
  b.hoop('bronze', 0, 32.74, -125.7, 1.562, 0.102, 32);
  repeat(24, (j) => {
    const a = (tau * j) / 24;
    b.rod('bronze', 1.56 * sin(a), 32.74 + 1.56 * cos(a), -125.7, 0.137, 0.26, 0.49);
    b.ball('red', 1.54 * sin(a), 32.74 + 1.54 * cos(a), -125.52, 0.092);
  });
}

// Chancel, north of the organ, shows narrow pale diamond lights above a
// quatrefoil sill. Heights are estimates. Keep the low passage open.
export function sacristyScreen(b: Yard) {
  const y = 15.71;
  const high = 25.35;
  const w = 4.32;
  const pier = (10.8 - w) * 0.5;
  const opening = grid(36, 8, (u, v) => [
    (u - 0.5) * w,
    high + v * 2.94 * Math.sqrt(Math.max(0, (4 - (1 + Math.abs(2 * u - 1)) ** 2) / 3)),
    0,
  ]);
  const infill = grid(36, 2, (u, v) => [
    (u - 0.5) * w,
    high + 2.94 * (v + (1 - v) * Math.sqrt(Math.max(0, (4 - (1 + Math.abs(2 * u - 1)) ** 2) / 3))),
    0,
  ]);
  sides((s) =>
    b.at([s * 24.6, 0, -116.8], 0, () => {
      b.box('inside', 0, 11.25, 0, 10.8, 7.04, 0.97);
      b.box('inside', 0, 30.12, 0, 10.8, 3.66, 0.97);
      sides((k) => {
        const dx = (k * (w + pier)) / 2;
        b.box('inside', dx, 21.53, 0, pier, 13.56, 0.97);
        b.rod('inside', k * 4.64, 4.09, 0, 0.654, 8.14, 1, 12);
        b.rod('inside', k * 2.206, 20.27, 0.484, 0.119, 10.271, 1, 10);
        b.put(infill, 'inside', [0, 0, k * 0.482]);
      });
      b.arch('inside', 0, 5.34, 0, 8.4, 2.77, 0.297, 0.861, false);
      b.box('inside', 0, 14.77, 0.22, 5.13, 0.184, 0.966);
      b.box('inside', 0, y - 0.035, 0.13, w, 0.162, 0.85);
      b.box('diaper', 0, (y + high) / 2, 0.05, w, high - y, 0.059);
      b.put(opening, 'diaper', [0, 0, 0.054]);
      b.arch('inside', 0, high, 0.38, w, 2.94, 0.151, 0.382);
      b.hoop('inside', 0, 26.764, 0.309, 0.578, 0.106, 24);
      repeat(3, (i) => {
        const x = ((i - 1) * w) / 3;
        if (i > 0) b.rod('inside', x - w / 6, 20.216, 0.183, 0.094, 10.933, 1, 9);
        b.arch('inside', x, high - 0.437, 0.252, 1.322, 1.32, 0.122, 0.284);
        b.hoop('inside', x, 25.634, 0.268, 0.299, 0.076, 14);
        b.box('dark', x, 15.228, 0.182, 1.388, 0.894, 0.117);
        repeat(4, (j) =>
          b.hoop(
            'trim',
            x + 0.226 * sin((j * PI) / 2),
            15.223 + 0.226 * cos((j * PI) / 2),
            0.381,
            0.197,
            0.044,
            14,
          ),
        );
        b.ball('spot', x, 14.677, 0.69, 0.064);
      });
      repeat(8, (i) => b.box('lead', 0, y + ((i + 1) * (high - y)) / 9, 0.129, w, 0.037, 0.064));
    }),
  );
}
