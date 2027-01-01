import * as T from 'three/webgpu';
import { type Yard, type Paint, repeat, sides, PI, grid, cos, sin, tau } from './masonry.ts';
import { portici } from './streets.ts';

// The masonry between an arched opening and its rectangular bay.
function haunch() {
  const path = new T.Shape();
  path.moveTo(-0.5, 0);
  repeat(25, (k) => path.lineTo(-0.5 * cos((PI * k) / 24), sin((PI * k) / 24)));
  path.lineTo(0.5, 1.03);
  path.lineTo(-0.5, 1.03);
  path.closePath();
  return new T.ExtrudeGeometry(path, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
}
const archFill = haunch();
function round(b: Yard, x: number, y: number, z: number, w: number, h: number, d: number, t: number) {
  b.put(archFill, 'stucco', [x, y, z], [w, h, d]);
  b.arch('pietra', x, y, z + d * 0.48, w, h, t, 0.41, false);
  b.box('pietra', x, y + h + 0.073, z + d * 0.56, 0.31 + t, 0.38 + t, 0.43);
}
function windowBay(b: Yard, x: number, y: number, z: number, w: number, h: number, shutters = false) {
  // Separate the recessed timber sash from the reveal and projecting drip.
  b.box('dark', x, y, z, w + 0.19, h + 0.18, 0.24);
  b.box('sash', x, y, z + 0.135, w, h, 0.067);
  b.box('pietra', x, y - h / 2 - 0.12, z + 0.18, w + 0.64, 0.17, 0.61);
  b.box('pietra', x, y + h / 2 + 0.13, z + 0.15, w + 0.52, 0.21, 0.55);
  b.box('pietra', x, y + h / 2 + 0.28, z + 0.2, w + 0.75, 0.09, 0.68);
  b.box('wood', x, y, z + 0.2, 0.052, h, 0.075);
  sides((sign) => {
    const edge = x + sign * (w / 2 + 0.094);
    b.box('pietra', edge, y, z + 0.17, 0.18, h + 0.12, 0.32);
    if (shutters) {
      const side = edge + sign * 0.45;
      b.box('shutter', side, y, z + 0.132, 0.65, h, 0.19);
      b.fine(() => {
        for (const v of [-0.46, 0, 0.46]) b.box('iron', side, y + h * v, z + 0.23, 0.68, 0.067, 0.052);
      });
    }
    b.fine(() => {
      b.box('pietra', edge + sign * 0.124, y, z + 0.14, 0.056, h, 0.47);
      b.box('pietra', x + sign * w * 0.425, y - h / 2 - 0.31, z + 0.14, 0.215, 0.27, 0.41);
    });
  });
}
function pilaster(b: Yard, x: number, z: number, y: number, h: number, w: number) {
  b.box('pietra', x, y + h / 2, z, w, h, 0.67);
  if (h > 7) {
    b.box('pietra', x, y + h - 0.77, z + 0.14, w * 1.21, 0.49, 0.77);
    b.fine(() => {
      repeat(4, (k) =>
        b.box('pietra', x + (k - 1.5) * w * 0.223, y + h * 0.46, z + 0.348, w * 0.063, h - 1.53, 0.077),
      );
      sides((sign) => b.hoop('pietra', x + sign * w * 0.5, y + h - 0.53, z + 0.52, 0.141, 0.044, 10));
    });
  } else {
    for (let k = 1; k <= 8; k++)
      b.box('pietra', x, y + (k * (h - 0.61)) / 9, z, w + 0.053, 0.062, 0.75);
  }
  [0, 0.17, h - 0.62, h - 0.41, h - 0.13].forEach((k, i) =>
    b.box(i === 2 ? 'shade' : 'pietra', x, y + k, z, w + 0.32, 0.16, 0.97),
  );
}
function shop(b: Yard, x: number, z: number, w: number, y = 5.8) {
  b.box('dark', x, y / 2 - 0.92, z, w, y, 0.74);
  b.box('boutique', x, y * 0.5 - 0.94, z + 0.4, w * 0.916, y * 0.925, 0.114);
  b.box('pietra', x, -0.82, z + 0.47, w, 0.24, 0.26);
  b.box('bronze', x, y * 0.82 - 0.9, z + 0.51, w, 0.12, 0.17);
  b.box('gold', x, y - 0.91, z + 0.5, w, 0.058, 0.2);
  b.box('bronze', x, 0.016, z + 0.467, w, 0.097, 0.129);
  b.box('bronze', x, 3.23, z + 0.472, w, 0.088, 0.143);
  sides((s) => {
    b.box('bronze', x + s * w * 0.455, y * 0.4 - 0.91, z + 0.489, 0.093, y * 0.77, 0.129);
    b.box('gold', x + s * 0.107, 1.25, z + 0.537, 0.046, 1.04, 0.045);
  });
  b.fine(() =>
    repeat(9, (k) =>
      b.box('iron', x + w * (k - 4) * 0.098, 3.44, z + 0.501, 0.039, 0.406, 0.081, -0.54),
    ),
  );
  repeat(3, (j) => b.box('lamp', x + (j - 1) * w * 0.24, y - 0.47, z + 0.52, 0.27, 0.045, 0.13));
}
const baluster = new T.LatheGeometry(
  [
    [0.11, 0],
    [0.11, 0.11],
    [0.07, 0.13],
    [0.121, 0.28],
    [0.062, 0.53],
    [0.079, 0.58],
    [0.057, 0.65],
    [0.114, 0.69],
    [0.114, 0.77],
  ].map(([r, y]) => new T.Vector2(r, y)),
  7,
);
const awning = new T.BoxGeometry();
// Curved retractable shop shades beneath the western loggia.
const shopShade = grid(24, 8, (u, v) => {
  const a = u * PI;
  const r = (0.035 + 0.965 * v) * (0.99 + 0.01 * cos(12 * a));
  return [-0.5 * cos(a), r * sin(a) * 1.29 + 0.16 * (1 - r), (1 - v * v) * 1.24];
});
const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.248);
function portico(b: Yard, len: number, n: number, h: number) {
  const w = len / n;
  b.box('stucco', 0, h / 2 + 3.8, -3.88, len, h - 7.6, 7.76);
  b.box('shade', 0, 7.64, -3, len, 0.24, 6.9);
  [7.9, 8.5, 9.1, h - 5, h - 0.73, h].forEach((y) =>
    b.box('pietra', 0, y, 0.047, len + 0.3, 0.32, 1.14),
  );
  b.box('clay', 0, h + 0.59, -3.78, len + 0.64, 0.83, 9);
  repeat(n + 1, (i) => {
    const u = (i - n / 2) * w;
    pilaster(b, u, 0, -0.94, 5.95, 1.29);
    b.box('pietra', u, 2.02, 0.65, 1.15, 5.2, 0.56);
    for (let k = 0; k < 8; k++) b.box('pietra', u, k * 0.593 + 0.094, 0.823, 1.22, 0.531, 0.29);
    b.box('pietra', u, 4.89, 0.21, 1.96, 0.26, 1.93);
    b.box('pietra', u, 6.32, 0, 1.29, 2.91, 1.87);
    b.box('shade', u, 1.9, -0.39, 1.18, 5.7, 1.57);
    b.box('pietra', u, -0.43, -0.15, 1.76, 0.94, 1.98);
    if (i === n) return;
    const x = u + w / 2;
    round(b, x, 5, 0, w - 1.27, 2.61, 1.72, 0.31);
    b.arch('pietra', x, 5, 0.94, w - 1.11, 2.73, 0.108, 0.44, false);
    // Rusticated voussoirs, a projecting key and narrow inner soffit
    // bands pick up different light from the north and south porticoes.
    b.fine(() => {
      const r = (w - 1.24) * 0.5;
      repeat(17, (j) => {
        const angle = ((j + 0.5) * PI) / 17;
        const key = j === 8;
        const a = x + (r + 0.093) * cos(angle),
          y = 5 + 2.697 * sin(angle);
        b.box(
          'pietra',
          a,
          y,
          key ? 1.166 : 1.083,
          0.336,
          key ? 0.663 : 0.302,
          key ? 0.34 : 0.182,
          angle - PI / 2,
          j % 2 ? 0.989 : 0.861,
        );
      });
      for (const dz of [-1.36, -4.68]) b.arch('pietra', x, 5, dz, w - 1.32, 2.427, 0.123, 0.291, false);
      for (const k of [-1, 1]) {
        b.box('pietra', x + k * w * 0.339, 7.977, 0.672, 0.274, 0.414, 0.528);
        b.box('pietra', x + k * w * 0.332, 7.749, 0.694, 0.361, 0.106, 0.546);
      }
    });
    b.arch('pietra', x, 5, -5.69, w - 1.36, 2.41, 0.27, 0.61, false);
    b.box('pietra', u, 2.5, -5.96, 0.89, 7, 1.02);
    b.box('pietra', u, 7.01, -3, 0.68, 1.04, 5.2);
    b.box('pietra', x, 8.46, 0.51, w - 0.46, 0.74, 0.44);
    b.box('pietra', x, 8.44, 0.759, w - 0.91, 0.52, 0.083, 0, 0.82);
    repeat(9, (k) => b.box('pietra', x + (w * (k - 4)) / 9, 8.997, 0.71, 0.18, 0.21, 0.38));
    sides((sign) => {
      const cx = x + sign * w * 0.39;
      b.hoop('pietra', cx, 7.19, 0.91, 0.41, 0.067, 16);
      b.ball('pietra', cx, 7.19, 0.956, 0.28, 0.32, 0.14);
      b.box('pietra', x + sign * 1.28, 9.09, 0.982, 0.33, 0.47, 1.02);
    });
    shop(b, x, -6.77, w - 0.29, 6.46);
    if (i % 5 === 0 || i % 5 === 1) {
      const shade: Paint = i % 5 === 0 ? 'pietra' : 'rosso';
      b.at([x, 4.17, -1.22], 0, () => {
        b.put(awning, shade, [0, 0, 0], [w - 1.47, 0.084, 3.05], tilt);
        b.box(shade, 0, -0.47, 1.47, w - 1.47, 0.26, 0.086);
        sides((sign) =>
          b.bar(
            'iron',
            [sign * (w / 2 - 0.84), -0.66, -1.51],
            [sign * (w / 2 - 0.84), -0.38, 1.46],
            0.024,
          ),
        );
      });
    }
    b.box('stucco', x, 6.72, -6.59, w, 1.79, 1.04);
    b.rod('iron', x, 6.77, -3, 0.039, 1.72);
    b.ball('streetLamp', x, 5.89, -3, 0.26, 0.36, 0.26);
    b.box('pietra', x, 9.34, 0.56, w - 0.12, 0.18, 1.23);
    repeat(3, (j) => {
      const y = 11.88 + ((h - 14.2) * j) / 2;
      windowBay(b, x, y, 0.11, j === 2 ? 1.54 : 1.96, j === 2 ? 2.18 : 3.23, j === 1);
      if (!j) b.arch('pietra', x, y + 1.64, 0.26, 2.26, 1.19, 0.23, 0.44, false);
    });
    pilaster(b, u, 0.22, 9.31, h - 14.23, 0.59);
    b.box('bronze', x, 10.31, 1.27, 3.5, 0.095, 0.094);
    b.fine(() =>
      repeat(14, (k) => b.box('iron', x + (k - 6.5) * 0.249, 9.82, 1.27, 0.04, 0.96, 0.061)),
    );
    b.box('pietra', x, 9.35, 0.82, 3.72, 0.22, 1.43);
    b.box('pietra', x, 10.27, 1.28, 3.66, 0.14, 0.31);
    repeat(9, (k) => b.put(baluster, 'pietra', [x + (k - 4) * 0.385, 9.48, 1.28]));
    b.box('pietra', x, h - 0.45, 0.34, w, 0.26, 1.52);
    repeat(7, (k) => b.box('pietra', x + (w * (k - 3)) / 7, h - 0.94, 0.441, 0.227, 0.316, 0.84));
    b.box('pietra', x, h - 4.77, 0.43, w, 0.145, 0.94);
    b.box('pietra', x, 15.06, 0.16, w, 0.13, 0.38);
    if (i % 3 === 0) b.box('brick', u, h + 1.4, -3, 0.91, 3.2, 1.08);
  });
}
function arcadeWing(b: Yard, w: number, n: number) {
  const span = w / n;
  b.box('stucco', 0, 12.19, -0.65, w, 26.26, 1.29);
  [5.78, 6.06, 7.83, 14.47, 15.1, 21.8, 24.84, 25.25].forEach((y) =>
    b.box('pietra', 0, y, 0, w, 0.22, 1.06),
  );
  repeat(n, (i) => {
    const x = (i - (n - 1) / 2) * span;
    shop(b, x, -0.28, span - 0.56, 6.51);
    pilaster(b, x - span / 2, 0.16, -0.86, 6.89, 0.55);
    pilaster(b, x - span / 2, 0.17, 7.81, 13.89, 0.53);
    windowBay(b, x, 10.45, 0.1, 1.96, 3.57);
    b.arch('pietra', x, 12.33, 0.14, 2.45, 1.12, 0.26, 0.66, false);
    windowBay(b, x, 18.2, 0.1, 1.84, 3.22);
    b.box('iron', x, 8.62, 0.8, span, 0.11, 0.09);
    b.fine(() =>
      repeat(11, (k) => b.box('bronze', x + ((k - 5) * span) / 11, 8.24, 0.78, 0.054, 0.73, 0.069)),
    );
    b.rod('bronze', x, 23.52, 0.21, 0.064, 2.74);
    b.ball('streetLamp', x, 22.37, 0.57, 0.24, 0.24, 0.24);
    b.hoop('gold', x, 23.46, 0.23, 0.73, 0.059, 16);
  });
}
function galleria(b: Yard) {
  const radius = 7.19,
    base = 25.49;
  const roof = grid(36, 1, (u, v) => [-radius * cos(PI * u), base + radius * sin(PI * u), v]);
  const cupola = grid(64, 18, (u, v) => {
    const r = 18.78 * cos(v * PI * 0.49);
    return [r * cos(u * tau), 30.28 + 17.81 * sin(v * PI * 0.49), r * sin(u * tau)];
  });
  b.at([-157, 0, 49], PI / 2, () => {
    [65.4, 33.8, 72.4, 35.5].forEach((len, j) =>
      b.at([0, 0, 0], (j * PI) / 2, () => {
        const begin = 17.32,
          n = Math.round(len / 4.6);
        b.put(roof, 'canopy', [0, 0, begin], [1, 1, len]);
        repeat(n + 1, (k) =>
          b.arch('iron', 0, base, begin + (k * len) / n, radius * 2, radius, 0.145, 0.17, false),
        );
        repeat(19, (i) => {
          const a = (PI * i) / 18;
          b.box('iron', -radius * cos(a), base + radius * sin(a), begin + len / 2, 0.077, 0.083, len);
          if (i % 3 === 0)
            b.box(
              'bronze',
              -(radius - 0.19) * cos(a),
              base + (radius - 0.19) * sin(a),
              begin + len / 2,
              0.054,
              0.071,
              len,
            );
        });
        sides((s) => b.at([s * 7.06, 0, begin + len / 2], (-s * PI) / 2, () => arcadeWing(b, len, n)));
        b.box('pietra', 0, -0.999, begin + len / 2, 14.31, 0.186, len);
        repeat(n, (k) => {
          const z = begin + ((k + 0.5) * len) / n;
          sides((s) => {
            b.box('slate', s * 5.48, -0.899, z, 0.35, 0.025, len / n);
            b.box('red', s * 5.8, -0.89, z, 0.1, 0.019, len / n);
          });
          b.rod('slate', 0, -0.886, z, 1.68, 0.023, 1, 8);
          b.rod('pietra', 0, -0.86, z, 1.51, 0.024, 1, 8);
          b.rod('red', 0, -0.844, z, 0.81, 0.017, 1, 8);
        });
        b.at([12.26, 0, 12.26], (-3 * PI) / 4, () => arcadeWing(b, 14.37, 3));
        // Arched drum at the octagon, with a clear span for each vault.
        round(b, 0, 25.43, 17.68, 14.42, 5.03, 0.58, 0.34);
        repeat(9, (i) => b.box('iron', (i - 4) * 1.55, 26.52, 17.64, 0.063, 1.91, 0.073));
        b.at([12.26, 0, 12.26], PI / 4, () => {
          b.box('pietra', 0, 27.79, 0, 14.4, 4.87, 1.16);
          b.at([0, 0, -0.61], PI, () => {
            b.put(fanPlane, 'fan', [0, 25.45, 0], [13.5, 4.61, 1]);
            b.arch('pietra', 0, 25.45, 0.15, 13.51, 4.62, 0.25, 0.44, false);
            b.box('bronze', 0, 25.47, 0.29, 14.37, 0.22, 0.55);
          });
        });
      }),
    );
    b.put(cupola, 'canopy', [0, 0, 0]);
    repeat(8, (i) =>
      b.at([0, 0, 0], (PI * i) / 4, () => {
        b.box('iron', 0, 30.39, 17.36, 14.47, 0.48, 0.71);
        b.box('gold', 0, 30.12, 17.14, 14.47, 0.079, 0.48);
        b.box('iron', 0, 31.52, 17.25, 14.47, 0.099, 0.15);
        repeat(29, (j) => b.rod('bronze', (j - 14) * 0.496, 31.03, 17.25, 0.035, 1.02));
      }),
    );
    repeat(32, (i) =>
      b.at([0, 0, 0], (tau * i) / 32, () => {
        repeat(13, (k) => {
          const p = (u: number): [number, number, number] => [
            18.78 * cos(u),
            30.28 + 17.81 * sin(u),
            0,
          ];
          b.bar('iron', p((k * PI) / 26), p(((k + 1) * PI) / 26), i % 4 ? 0.074 : 0.17);
        });
      }),
    );
    repeat(9, (i) => {
      const a = (i * PI) / 20;
      b.put(domeRing, 'iron', [0, 30.28 + 17.81 * sin(a), 0], [cos(a), 1, cos(a)]);
    });
    b.rod('lead', 0, 48, 0, 1.44, 0.8, 1, 24);
    b.rod('pietra', 0, -0.972, 0, 18.8, 0.152, 1, 16);
    b.put(mosaicDisc, 'inlay', [0, -0.774, 0], [6.61, 1, 6.61]);
    ['slate', 'red', 'pietra', 'slate', 'pietra', 'red', 'pietra'].forEach((m, i) =>
      b.rod(m as Paint, 0, -0.881 + i * 0.018, 0, [7, 6.73, 6.5, 4.3, 4.06, 3, 2.71][i], 0.019, 1, 48),
    );
  });
  // Framed return towards Piazza della Scala.
  b.at([-245, 0, 49], PI / 2, () => {
    sides((s) => {
      pilaster(b, s * 5.79, 0.49, -0.91, 21.73, 1.46);
      b.box('pietra', s * 6, 11.27, 0, 3.22, 24.51, 1.84);
      b.rod('pietra', s * 5.81, 9.33, 0.9, 0.55, 20.5, 0.85, 12);
    });
    round(b, 0, 15.96, 0, 8.98, 5.64, 1.86, 0.34);
    b.box('stucco', 0, 23.91, 0, 15, 4.35, 1.9);
    [21.81, 22.38, 25.71].forEach((y) => b.box('pietra', 0, y, 0, 15.71, 0.34, 2.62));
    b.box('crest', 0, 24, 1.21, 12.47, 1.02, 0.24);
  });
  // Piazza entrance, open to the glass vault beyond.
  b.at([-62.3, 0, 49], PI / 2, () => {
    sides((s) => {
      b.box('stucco', s * 12.15, 21.43, -5.94, 10, 19.14, 12);
      b.box('pietra', s * 8.355, 5.43, -5.94, 2.41, 12.86, 12);
      b.box('pietra', s * 15.615, 5.43, -5.94, 3.07, 12.86, 12);
      round(b, 11.83 * s, 9.01, -5.94, 4.54, 2.84, 12, 0.26);
      shop(b, 11.83 * s, -6.61, 4.52, 7.8);
      b.box('pietra', 11.83 * s, 9.38, -6.73, 4.56, 5.14, 0.65);
      b.rod('iron', 11.83 * s, 9.74, -2, 0.051, 3.34);
      b.ball('streetLamp', 11.83 * s, 7.91, -2, 0.32, 0.43, 0.32);
      repeat(2, (i) => {
        const x = s * (8.31 + i * 6.78);
        b.box('pietra', x, 1.44, 0.84, 2, 4.72, 2.32);
        b.rod('pietra', x, 14.52, 0.93, 0.74, 21.74, 0.89, 16);
        [3.72, 4, 4.31, 24.35, 24.72, 25.11].forEach((y) =>
          b.rod('pietra', x, y, 0.93, 1.02, 0.28, 1, 16),
        );
        b.box('pietra', x, 25.77, 0.87, 2.33, 1.23, 2.54);
      });

      [15.36, 25.9].forEach((y) => b.box('pietra', s * 12.16, y, 0, 10.41, 0.54, 1.89));
    });
    // Continue the arcade along the reveals. At a grazing angle this
    // surface accounts for almost the whole apparent opening.
    for (const d of [-0.1, -3.84, -7.65, -11.41]) {
      b.arch('pietra', 0, 17.41, d, 13.95, 7.53, 0.35, 0.57, false);
      sides((sign) => pilaster(b, sign * 7.17, d, -0.89, 18.35, 0.61));
    }
    sides((sign) => {
      b.at([sign * 7.09, 0, -5.74], (-sign * PI) / 2, () => {
        [0, 4.47, 5.03, 14.14, 16.72, 17.34].forEach((y) =>
          b.box('pietra', 0, y, 0.016, 11.93, 0.27, 0.53),
        );
        for (const x of [-3.8, 0, 3.8]) {
          shop(b, x, -0.28, 3.24, 5.25);
          windowBay(b, x, 8.91, 0.074, 2.26, 5.84);
          b.arch('pietra', x, 11.84, 0.29, 2.35, 1.31, 0.21, 0.43, false);
          b.hoop('pietra', x, 15.34, 0.24, 0.84, 0.114, 20);
        }
      });
      // The paired openings and lower vaulted passage on each wing.
      b.at([sign * 11.83, 0, 1.91], 0, () => {
        sides((sign) => pilaster(b, sign * 2.43, 0, -0.96, 9.96, 0.42));
        b.arch('pietra', 0, 9, 0.078, 4.5, 2.66, 0.32, 0.51, false);
        sides((side) => {
          const x = side * 1.51;
          windowBay(b, x, 18.31, 0.12, 1.92, 4.69);
          b.arch('pietra', x, 20.62, 0.27, 2.04, 1.25, 0.26, 0.59, false);
          b.hoop('pietra', x, 23.19, 0.22, 0.31, 0.074, 16);
        });
        for (const y of [12.25, 13.14, 14.6, 15.83, 24, 24.46])
          b.box('pietra', 0, y, 0.08, 7.59, 0.26, 0.8);
        repeat(16, (k) => b.put(baluster, 'pietra', [(k - 7.5) * 0.423, 14.86, 0.32], [1, 1.21, 1]));
      });
    });
    round(b, 0, 17.41, -5.94, 14.38, 7.73, 11.91, 0.65);
    // The outer arch is wider at the crown. Face the radial joints onto
    // the square, leaving the central and two side passages open.
    repeat(23, (i) => {
      const a = (PI * (i + 1)) / 24;
      b.box(
        'pietra',
        -7.79 * cos(a),
        17.41 + 8.23 * sin(a),
        0.47,
        i === 11 ? 1.52 : 0.97,
        i === 11 ? 0.72 : 0.072,
        1.03,
        -a,
      );
    });
    sides((sign) => {
      for (const x of [8.31, 15.09]) {
        b.rod('pietra', x * sign, 23.91, 0.93, 0.73, 0.95, 1.4, 16);
        b.fine(() =>
          repeat(12, (j) => {
            const a = (tau * j) / 12;
            b.ball(
              'pietra',
              x * sign + 0.886 * cos(a),
              24.01,
              0.93 + 0.886 * sin(a),
              0.184,
              0.47,
              0.191,
            );
          }),
        );
        for (const y of [-0.55, 2.95, 3.23, 15.6, 17.34]) {
          b.box('pietra', sign * x, y, 0.72, 2.17, 0.162, y < 3.4 ? 2.8 : 1.32);
        }
      }
    });
    [14.59, 15.54, 16.39].forEach((w) =>
      b.arch('pietra', 0, 17.41, 0.37, w, w * 0.531, 0.21, 0.91, false),
    );
    b.box('stucco', 0, 28.37, -5.76, 34.45, 6.29, 11.57);
    [25.94, 26.67, 29.78, 30.36, 31.37].forEach((y, i) =>
      b.box(i === 3 ? 'shade' : 'pietra', 0, y, -5.6, 35 + i * 0.17, 0.36, 13.47),
    );
    b.box('crest', 0, 28.23, 0.14, 23.61, 2, 0.16);
    repeat(59, (i) => b.box('pietra', (i - 29) * 0.59, 29.38, 0.33, 0.23, 0.39, 0.77));
    repeat(7, (i) => b.box('pietra', (i - 3) * 5.42, 31.96, -0.31, 1.28, 1.45, 1.18));
  });
}
const mosaicDisc = new T.CircleGeometry(1, 96).rotateX(-PI / 2);
const fanPlane = new T.CircleGeometry(0.5, 48, 0, PI).scale(1, 2, 1);
const fanUV = fanPlane.getAttribute('uv');
for (let i = 0; i < fanUV.count; i += 1) fanUV.setY(i, fanUV.getY(i) * 2 - 1);
const domeRing = new T.TorusGeometry(18.78, 0.076, 5, 48).rotateX(PI / 2);
export function palazzi(b: Yard) {
  portici.forEach(([x, z1, z2, n, h]) =>
    b.at([x, 0, (z1 + z2) / 2], (-Math.sign(x) * PI) / 2, () => portico(b, z2 - z1, n, h)),
  );
  galleria(b);
  landmarks(b);
}
function palace(
  b: Yard,
  start: [number, number],
  end: [number, number],
  h: number,
  n: number,
  rows: number,
  ornate = false,
) {
  const [x, z] = start,
    [u, v] = end;
  const len = Math.hypot(x - u, z - v),
    pitch = len / n;
  b.at([(x + u) / 2, 0, (z + v) / 2], Math.atan2(z - v, u - x), () => {
    const fabbrica = ornate && h === 22;
    const carminati = ornate && h === 26;
    const haas = Math.abs(z - 172.32) < 0.4 && h === 21.5;
    const wall: Paint = carminati ? 'intonaco' : fabbrica ? 'pietra' : haas ? 'terracotta' : 'stucco';
    b.box(wall, 0, h / 2 - 0.99, -0.68, len, h, 1.81);
    [0, 4.16, 4.47, h - 1.8, h - 1.04].forEach((y, i) =>
      b.box('pietra', 0, y, 0.28, len + 0.21, i === 3 ? 0.54 : 0.23, 1.13),
    );
    repeat(n, (i) => {
      const a = (i - (n - 1) / 2) * pitch;
      b.box('pietra', a, h - 1.55, 0.57, pitch, 0.174, 1.23);
      repeat(6, (j) =>
        b.box('pietra', a + ((j - 2.5) * pitch) / 6, h - 2.05, 0.66, 0.194, 0.34, 0.731),
      );
      if (fabbrica) {
        const x = a - pitch / 2;
        b.rod('pietra', x, 11.86, 0.73, 0.487, 14.66, 0.81, 16);
        [4.63, 4.88, 5.18, 18.23, 18.6, 19.1, 19.36].forEach((y) =>
          b.rod('pietra', x, y, 0.73, 0.645, 0.207, 0.96, 14),
        );
        repeat(9, (k) => b.box('pietra', x, k * 0.54 - 0.49, 0.51, pitch * 0.53, 0.484, 0.62));
        b.fine(() =>
          repeat(10, (k) => {
            const t = (tau * k) / 10;
            b.ball('pietra', x + 0.51 * cos(t), 18.8, 0.73 + 0.51 * sin(t), 0.18, 0.38, 0.19);
          }),
        );
      } else if (ornate || Math.abs(a) < 10) pilaster(b, a - pitch / 2, 0.42, 4.57, h - 6.5, 0.43);
      repeat(rows, (j) => {
        const y = carminati ? [2, 5.51, 10.31, 15.87, 20.98][j] : 2 + ((h - 6.18) * j) / (rows - 1);
        // Carminati has a dark mezzanine below the first continuous
        // balustrade, then two different tiers of pediments and an attic.
        if (carminati && j === 1 && (n === 2 || i !== Math.floor(n / 2))) {
          b.box('pietra', a, 5.53, 0.45, pitch, 2.1, 0.57, 0, 0.64);
          windowBay(b, a, 5.54, 0.81, 1.53, 1.47);
          return;
        }
        if (carminati && (j === 3 || (j === 2 && i !== Math.floor(n / 2)))) {
          windowBay(b, a, y, 0.42, 1.56, 3.09);
          if (j === 2) {
            sides((k) =>
              b.box('pietra', a + 0.583 * k, y + 2.049, 0.74, 1.32, 0.193, 0.833, -k * 0.283),
            );
          } else {
            b.arch('pietra', a, y + 1.787, 0.78, 2.24, 0.39, 0.16, 0.63, false);
          }
          if ((i === 3 || i === 11 || n === 2) && j === 2) {
            b.box('pietra', a, y - 1.7, 1.06, 2.93, 0.24, 1.56);
            for (const v of [0.75, 1.5]) b.box('iron', a, y - v, 1.81, 2.84, 0.055, 0.077);
            repeat(15, (k) => b.box('iron', a + (k - 7) * 0.197, y - 1.14, 1.79, 0.038, 0.86, 0.064));
            sides((k) => b.box('iron', a + 1.391 * k, y - 0.75, 1.31, 0.064, 0.06, 1.08));
          }
          sides((k) => {
            b.box('pietra', a + k * 0.907, y + 1.503, 0.771, 0.217, 0.427, 0.46);
            b.box('pietra', a + k * 0.721, y - 1.905, 0.59, 0.241, 0.443, 0.62);
          });
          return;
        }
        if (carminati && n > 2 && i === Math.floor(n / 2) && j < 3) {
          if (!j) {
            b.box('dark', 0, 1.81, 0.41, 3.41, 5.46, 0.46);
            b.put(glazedCrown, 'dark', [0, 4.54, 0.48], [3.41, 1.74, 1]);
            b.arch('pietra', 0, 4.54, 0.77, 3.45, 1.74, 0.28, 0.81, false);
            b.box('sash', 0, 10.15, 0.45, 2.47, 6.34, 0.51);
            b.arch('pietra', 0, 13.31, 0.61, 2.48, 1.68, 0.31, 0.76, false);
            b.put(glazedCrown, 'shop', [0, 13.31, 0.55], [2.49, 1.68, 1]);
            [6.59, 7.93, 14.93].forEach((y) => b.box('pietra', 0, y, 0.82, 4.16, 0.22, 1.22));
          }
          return;
        }
        if (!j && Math.abs(a) < Math.max(2, pitch)) {
          b.box('wood', a, 1.05, 0.42, pitch * 0.76, 4.11, 0.32);
          for (const sign of [-1, 1])
            for (const y of [0.14, 1.91]) {
              b.box('dark', a + pitch * sign * 0.18, y, 0.6, pitch * 0.327, 1.52, 0.065);
              b.box('wood', a + pitch * sign * 0.18, y, 0.64, pitch * 0.269, 1.34, 0.066);
            }
          b.box('bronze', a, 1, 0.67, 0.071, 4, 0.07);
          b.arch('pietra', a, 2.86, 0.69, pitch * 0.76, 1.16, 0.26, 0.37, false);
          return;
        }
        if (!j && (carminati || haas)) {
          shop(b, a, -0.032, pitch - 0.62, 4.74);
          b.arch('pietra', a, 2.51, 0.52, pitch - 0.74, 1.337, 0.235, 0.63, false);
          if (carminati && (i < 4 || (i >= 10 && i <= 13))) {
            b.put(shopShade, 'shutter', [a, 2.41, 0.59], [pitch - 0.841, 1, 1]);
            b.box('shutter', a, 2.411, 1.813, pitch - 0.884, 0.192, 0.068);
            b.box('gold', a, 2.332, 1.849, pitch - 0.88, 0.029, 0.04);
            sides((s) => b.bar('iron', [a + s * 1.36, 1.62, 0.61], [a + s * 1.36, 2.42, 1.78], 0.034));
          }
          b.box('pietra', a - pitch / 2, 1.37, 0.41, 0.63, 4.78, 0.64);
          return;
        }
        if (fabbrica && !j) {
          windowBay(b, a, y - 0.23, 0.39, 1.69, 2.89);
          repeat(6, (k) => b.box('iron', a + (k - 2.5) * 0.244, y - 0.23, 0.73, 0.047, 2.78, 0.062));
          return;
        }
        if (j >= 2) b.box('pietra', a, y - 1.36, 0.324, pitch, 0.087, 0.43);
        windowBay(b, a, y, 0.39, j === 1 ? 1.83 : 1.36, j === 1 ? 2.79 : 2.09, !ornate && j !== 0);
        if (j === 1) {
          sides((s) => b.box('pietra', a + s * 0.617, y + 1.97, 0.42, 1.38, 0.18, 0.93, -s * 0.41));
          if (Math.abs(a) < 10) {
            b.box('pietra', a, y - 1.46, 1.02, pitch, 0.28, 1.74);
            b.box('bronze', a, y - 0.49, 1.73, pitch, 0.1, 0.11);
            repeat(11, (k) =>
              b.box('iron', a + ((k - 5) * pitch) / 11, y - 0.91, 1.73, 0.054, 0.87, 0.074),
            );
          }
        }
      });
    });
    if (carminati) {
      b.box('pietra', 0, 6.67, 0.89, len, 0.25, 1.61);
      b.box('pietra', 0, 7.69, 1.54, len, 0.19, 0.35);
      repeat(n * 9, (k) => b.put(baluster, 'pietra', [len * ((k + 0.5) / (n * 9) - 0.5), 6.8, 1.54]));
      [13.48, 19.04, 22.8].forEach((y) => b.box('pietra', 0, y, 0.53, len, 0.21, 0.8));
      b.box('intonaco', 0, h + 0.18, -0.41, len, 2.16, 1.34);
      repeat(n, (i) => {
        const a = (i - (n - 1) / 2) * pitch;
        b.box('pietra', a, h + 0.18, 0.253, pitch - 0.48, 1.42, 0.137, 0, 0.78);
        b.box('intonaco', a, h + 0.18, 0.34, pitch - 0.715, 1.18, 0.098);
        for (const y of [h + 1.52, h + 2.07]) b.box('iron', a, y, -0.34, pitch, 0.041, 0.05);
        repeat(5, (j) => b.box('iron', a + (j - 2) * pitch * 0.2, h + 1.74, -0.34, 0.032, 0.72, 0.047));
        if (i % 4 === 2) {
          b.box('pietra', a, h + 1.76, -1.85, 0.79, 1.41, 0.86);
          b.box('pietra', a, h + 2.53, -1.85, 0.93, 0.168, 1.043);
        }
      });
      b.box('pietra', 0, h + 1.29, -0.41, len + 0.64, 0.25, 1.77);
      repeat(n + 1, (k) => b.box('pietra', (k - n / 2) * pitch, h + 0.26, 0.21, 0.36, 2.16, 0.37));
    }
    if (fabbrica) {
      b.box('pietra', 0, h - 0.37, 0.04, 6.52, 2.16, 1.75);
      b.arch('pietra', 0, h + 0.22, 0.14, 4.31, 2.23, 0.5, 1.85, false);
      b.put(clockFace, 'pietra', [0, h + 0.15, 1.67], [2.16, 2.16, 1]);
      b.hoop('bronze', 0, h + 0.15, 1.76, 1.81, 0.119, 48);
      repeat(12, (i) => {
        const a = (i * PI) / 6;
        b.box('iron', 1.53 * sin(a), h + 0.15 + 1.53 * cos(a), 1.81, 0.071, 0.288, 0.061, -a);
      });
      b.ball('bronze', 0, h + 0.15, 1.92, 0.136, 0.136, 0.09);
      sides((sign) => {
        b.box('pietra', sign * 3.12, h + 0.23, 0.14, 1.51, 1.46, 1.83);
        b.rod('pietra', sign * 3.13, h + 1.4, 0.32, 0.61, 1.08, 0.7, 14);
      });
    }
    if (len > 46 && h === 17.5) {
      sides((s) => b.box('pietra', s * 4.6, h + 0.13, 0.31, 9.63, 0.48, 1.31, -s * 0.26));
      repeat(3, (i) => {
        b.bar('bronze', [(i - 1) * pitch, 4.8, 1.6], [(i - 1) * pitch, 9.04, 4], 0.048);
        b.box((['iron', 'pietra', 'red'] as Paint[])[i], (i - 1) * pitch, 7.18, 4, 0.2, 3.21, 1.17);
      });
    }
  });
}
const clockFace = new T.CircleGeometry(1, 48);
const glazedCrown = new T.CircleGeometry(0.5, 20, 0, PI).scale(1, 2, 1);
function arengario(b: Yard, center: number, width: number) {
  b.at([69.7, 0, center], -PI / 2, () => {
    b.box('pietra', 0, 9.04, -13.43, width, 20, 26.73);
    b.box('dark', 0, 23, -13.5, width - 3.21, 9, 23.74);
    b.box('pietra', 0, 28.23, -13.44, width + 0.53, 1.22, 27.51);
    b.box('clay', 0, 29, -13.44, width, 0.65, 26);
    repeat(4, (j) => {
      const len = j % 2 ? 26.72 : width;
      b.at([0, 0, -13.43], (PI * j) / 2, () =>
        b.at([0, 0, j % 2 ? width / 2 : 13.4], 0, () => {
          [0, 7.91, 8.43, 18.55, 19, 27.62].forEach((y) => b.box('pietra', 0, y, 0, len, 0.34, 0.68));
          [3, 5, 7].forEach((n, k) =>
            repeat(n, (i) => {
              const span = len / n,
                x = (i - (n - 1) / 2) * span,
                y = [3.53, 13.63, 24.87][k],
                w = span * 0.64;
              const base = [-0.92, 8.48, 19.12][k];
              if (k < 2) {
                b.put(glazedCrown, 'shop', [x, y, 0.136], [w, w / 2, 0.17]);
                repeat(5, (q) =>
                  b.bar(
                    'iron',
                    [x, y, 0.23],
                    [x + w * 0.47 * cos((q * PI) / 4), y + w * 0.47 * sin((q * PI) / 4), 0.23],
                    0.049,
                  ),
                );
                b.box('shop', x, (y + base) / 2, 0.063, w, y - base, 0.17);
                b.box('iron', x, (y + base) / 2, 0.21, 0.11, y - base, 0.19);
                b.box('iron', x, y, 0.227, w, 0.11, 0.149);
                b.box('bronze', x, base + (k ? 1.26 : 2.82), 0.242, w, 0.09, 0.113);
                sides((s) => {
                  b.box('bronze', x + s * w * 0.317, (y + base) / 2, 0.19, 0.054, y - base, 0.134);
                  if (!k) b.box('gold', x + s * 0.135, 0.39, 0.32, 0.044, 1.04, 0.11);
                });
              } else {
                b.box('bronze', x, base + 0.99, 0.064, w, 0.083, 0.119);
                repeat(9, (q) =>
                  b.box('iron', x + (q - 4) * w * 0.105, base + 0.48, 0.06, 0.042, 0.96, 0.072),
                );
              }
              if (i === n - 1)
                b.box(
                  'pietra',
                  x + span / 2,
                  (y + base) / 2 + w / 4,
                  0,
                  span - w,
                  y - base + w * 0.5,
                  1.08,
                );
              b.box('pietra', x - span / 2, (y + base) / 2, 0, span - w, y - base, 1.08);
              round(b, x, y, 0, w, w / 2, 1.11, 0.21);
              b.box('pietra', x - span / 2, y + w / 4, 0, span - w, w * 0.51, 1.12);
              b.box('pietra', x, y + w / 2 + 0.76, 0, span, 1.53, 1.12);
            }),
          );
        }),
      );
    });
  });
}
function landmarks(b: Yard) {
  arengario(b, 29.1, 22);
  arengario(b, 69, 23.7);
  palace(b, [93, -70.44], [132.71, -4.68], 17.5, 19, 3);
  palace(b, [132.71, -4.68], [107.1, 12.62], 17.5, 7, 3);
  palace(b, [65.13, -60.96], [93, -70.44], 17.5, 7, 3);
  palace(b, [62, -113], [62, -70], 17.5, 10, 3);
  palace(b, [28.83, 172.34], [-28.71, 172.32], 26, 15, 5, true);
  palace(b, [35.46, 178.3], [28.83, 172.34], 26, 2, 5, true);
  palace(b, [-28.71, 172.32], [-47.66, 172.32], 21.5, 5, 4);
  palace(b, [-47.66, 172.32], [-57.17, 188.98], 21.5, 5, 4);
  palace(b, [-52.54, -183.57], [-33.31, -183.48], 23.5, 5, 5);
  palace(b, [-33.31, -183.48], [-31.94, -177.09], 22, 2, 4);
  palace(b, [33.9, -177.15], [34.02, -183.5], 22, 2, 4);
  palace(b, [34.02, -183.5], [40.18, -183.61], 22, 2, 4);
  palace(b, [-65, -63], [-65, -124], 23, 15, 5);
  palace(b, [-65, -15], [-65, -54], 21, 10, 4);
  palace(b, [-65.66, -134.2], [-66.16, -183], 24, 12, 5);
  palace(b, [-32.21, -176.98], [34, -176.97], 22, 15, 4, true);
  palace(b, [59.42, -204], [60.77, -124], 19, 19, 4);
  // Returns visible along the street ends, following the mapped outlines.
  // Stop at the first junction. Far blocks keep the cheaper district material.
  palace(b, [96.9, 172.58], [75.73, 172.61], 25.7, 5, 5);
  palace(b, [75.73, 172.61], [69.66, 187.73], 25.7, 4, 5);
  palace(b, [112.9, 172.58], [96.9, 172.58], 21.6, 4, 4);
  palace(b, [105.56, 121.8], [105.56, 157.32], 29.7, 8, 6);
  palace(b, [105.56, 157.32], [143.2, 158.21], 29.7, 9, 6);
  palace(b, [97.15, 157.97], [96.97, 108.12], 24, 12, 5);
  palace(b, [69, 158.31], [97.15, 157.97], 24, 7, 5);
  palace(b, [96.39, 80.59], [69.14, 80.59], 24, 7, 5);
  palace(b, [107.57, 62.37], [107.71, 97.9], 29.7, 8, 6);
  palace(b, [154.3, 62.23], [107.57, 62.37], 29.7, 10, 6);
  palace(b, [108.33, 39.65], [155, 39.61], 14.4, 11, 3);
  palace(b, [96.44, 25.11], [96.44, 39.4], 17.4, 3, 3);
  palace(b, [96.44, 39.4], [108.33, 39.65], 17.4, 3, 3);
  palace(b, [-98.94, 157.39], [-72.02, 157.41], 30, 7, 6);
  palace(b, [-71.21, 176.05], [-79.31, 190.23], 14.3, 4, 3);
  palace(b, [-93.8, 171.61], [-124.7, 171.43], 17.5, 8, 3);
  palace(b, [62.14, -71], [65.27, -60.91], 17.5, 3, 3);
  palace(b, [104, -115.32], [62.05, -113.1], 17.5, 10, 3);
  palace(b, [62.12, -119.6], [74.12, -120.64], 19, 3, 4);
}
