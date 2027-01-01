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
  b.put(archFill, 'plaster', [x, y, z], [w, h, d]);
  b.arch('trim', x, y, z + d * 0.48, w, h, t, 0.41, false);
  b.box('stone', x, y + h + 0.073, z + d * 0.56, 0.31 + t, 0.38 + t, 0.43);
}
function windowBay(b: Yard, x: number, y: number, z: number, w: number, h: number, shutters = false) {
  b.box('shade', x, y, z, w + 0.38, h + 0.32, 0.24);
  b.box('shop', x, y, z + 0.14, w, h, 0.09);
  b.box('trim', x, y - h / 2 - 0.08, z + 0.18, w + 0.65, 0.21, 0.62);
  b.box('stone', x, y + h / 2 + 0.15, z + 0.14, w + 0.5, 0.18, 0.5);
  b.box('iron', x, y, z + 0.22, 0.077, h, 0.09);
  b.box('iron', x, y + h * 0.15, z + 0.22, w, 0.065, 0.09);
  if (shutters) sides((s) => b.box('iron', x + s * (w * 0.5 + 0.49), y, z + 0.1, 0.58, h, 0.21));
}
function pilaster(b: Yard, x: number, z: number, y: number, h: number, w: number) {
  b.box('stone', x, y + h / 2, z, w, h, 0.67);
  [0, 0.17, h - 0.62, h - 0.41, h - 0.13].forEach((k, i) =>
    b.box(i === 2 ? 'shade' : 'trim', x, y + k, z, w + 0.32, 0.16, 0.97),
  );
}
function shop(b: Yard, x: number, z: number, w: number, y = 5.8) {
  b.box('dark', x, y / 2 - 0.92, z, w, y, 0.74);
  repeat(4, (j) =>
    b.box('shop', x + w * (j - 1.5) * 0.224, y * 0.4 - 0.9, z + 0.4, w * 0.212, y * 0.77, 0.09),
  );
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
function portico(b: Yard, len: number, n: number, h: number) {
  const w = len / n;
  b.box('plaster', 0, h / 2 + 3.8, -3.88, len, h - 7.6, 7.76);
  b.box('shade', 0, 7.64, -3, len, 0.24, 6.9);
  [7.9, 8.5, 9.1, h - 5, h - 0.73, h].forEach((y) =>
    b.box('stone', 0, y, 0.047, len + 0.3, 0.32, 1.14),
  );
  b.box('clay', 0, h + 0.59, -3.78, len + 0.64, 0.83, 9);
  repeat(n + 1, (i) => {
    const u = (i - n / 2) * w;
    pilaster(b, u, 0, -0.94, 5.95, 1.29);
    b.box('stone', u, 6.32, 0, 1.29, 2.91, 1.87);
    b.box('shade', u, 1.9, -0.39, 1.18, 5.7, 1.57);
    b.box('stone', u, -0.43, -0.15, 1.76, 0.94, 1.98);
    if (i === n) return;
    const x = u + w / 2;
    round(b, x, 5, 0, w - 1.27, 2.61, 1.72, 0.31);
    shop(b, x, -6.77, w - 0.29, 6.46);
    b.box('stucco', x, 6.72, -6.59, w, 1.79, 1.04);
    b.rod('iron', x, 6.77, -3, 0.039, 1.72);
    b.ball('lamp', x, 5.89, -3, 0.26, 0.36, 0.26);
    b.box('trim', x, 9.34, 0.56, w - 0.12, 0.18, 1.23);
    repeat(3, (j) => {
      const y = 11.88 + ((h - 14.2) * j) / 2;
      windowBay(b, x, y, 0.11, j === 2 ? 1.54 : 1.96, j === 2 ? 2.18 : 3.23, j === 1);
      if (!j) b.arch('stone', x, y + 1.64, 0.26, 2.26, 1.19, 0.23, 0.44, false);
    });
    pilaster(b, u, 0.22, 9.31, h - 14.23, 0.59);
    b.box('bronze', x, 10.31, 1.27, 3.5, 0.095, 0.094);
    b.fine(() =>
      repeat(14, (k) => b.box('iron', x + (k - 6.5) * 0.249, 9.82, 1.27, 0.04, 0.96, 0.061)),
    );
    b.box('trim', x, 9.35, 0.82, 3.72, 0.22, 1.43);
    if (i % 3 === 0) b.box('brick', u, h + 1.4, -3, 0.91, 3.2, 1.08);
  });
}
function arcadeWing(b: Yard, w: number, n: number) {
  const span = w / n;
  b.box('stucco', 0, 12.19, -0.65, w, 26.26, 1.29);
  [5.78, 6.06, 7.83, 14.47, 15.1, 21.8, 24.84, 25.25].forEach((y) =>
    b.box('trim', 0, y, 0, w, 0.22, 1.06),
  );
  repeat(n, (i) => {
    const x = (i - (n - 1) / 2) * span;
    shop(b, x, -0.28, span - 0.56, 6.51);
    pilaster(b, x - span / 2, 0.16, -0.86, 6.89, 0.55);
    pilaster(b, x - span / 2, 0.17, 7.81, 13.89, 0.53);
    windowBay(b, x, 10.45, 0.1, 1.96, 3.57);
    b.arch('stone', x, 12.33, 0.14, 2.45, 1.12, 0.26, 0.66, false);
    windowBay(b, x, 18.2, 0.1, 1.84, 3.22);
    b.box('iron', x, 8.62, 0.8, span, 0.11, 0.09);
    b.fine(() =>
      repeat(11, (k) => b.box('bronze', x + ((k - 5) * span) / 11, 8.24, 0.78, 0.054, 0.73, 0.069)),
    );
    b.rod('bronze', x, 23.52, 0.21, 0.064, 2.74);
    b.ball('lamp', x, 22.37, 0.57, 0.24, 0.24, 0.24);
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
        b.box('stone', 0, -0.999, begin + len / 2, 14.31, 0.186, len);
        repeat(n, (k) => {
          const z = begin + ((k + 0.5) * len) / n;
          sides((s) => {
            b.box('slate', s * 5.48, -0.899, z, 0.35, 0.025, len / n);
            b.box('red', s * 5.8, -0.89, z, 0.1, 0.019, len / n);
          });
          b.rod('slate', 0, -0.886, z, 1.68, 0.023, 1, 8);
          b.rod('stone', 0, -0.86, z, 1.51, 0.024, 1, 8);
          b.rod('red', 0, -0.844, z, 0.81, 0.017, 1, 8);
        });
        b.at([12.26, 0, 12.26], (-3 * PI) / 4, () => arcadeWing(b, 14.37, 3));
        // Arched drum at the octagon, with a clear span for each vault.
        round(b, 0, 25.43, 17.68, 14.42, 5.03, 0.58, 0.34);
        repeat(9, (i) => b.box('iron', (i - 4) * 1.55, 26.52, 17.64, 0.063, 1.91, 0.073));
        b.at([12.26, 0, 12.26], PI / 4, () => {
          b.box('stone', 0, 27.79, 0, 14.4, 4.87, 1.16);
          b.at([0, 0, -0.61], PI, () => {
            b.put(fanPlane, 'fan', [0, 25.45, 0], [13.5, 4.61, 1]);
            b.arch('trim', 0, 25.45, 0.15, 13.51, 4.62, 0.25, 0.44, false);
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
    b.rod('stone', 0, -0.972, 0, 18.8, 0.152, 1, 16);
    b.put(mosaicDisc, 'inlay', [0, -0.774, 0], [6.61, 1, 6.61]);
    ['slate', 'red', 'stone', 'slate', 'trim', 'red', 'trim'].forEach((m, i) =>
      b.rod(m as Paint, 0, -0.881 + i * 0.018, 0, [7, 6.73, 6.5, 4.3, 4.06, 3, 2.71][i], 0.019, 1, 48),
    );
  });
  // Framed return towards Piazza della Scala.
  b.at([-245, 0, 49], PI / 2, () => {
    sides((s) => {
      pilaster(b, s * 5.79, 0.49, -0.91, 21.73, 1.46);
      b.box('stone', s * 6, 11.27, 0, 3.22, 24.51, 1.84);
      b.rod('trim', s * 5.81, 9.33, 0.9, 0.55, 20.5, 0.85, 12);
    });
    round(b, 0, 15.96, 0, 8.98, 5.64, 1.86, 0.34);
    b.box('stucco', 0, 23.91, 0, 15, 4.35, 1.9);
    [21.81, 22.38, 25.71].forEach((y) => b.box('trim', 0, y, 0, 15.71, 0.34, 2.62));
    b.box('crest', 0, 24, 1.21, 12.47, 1.02, 0.24);
  });
  // Piazza entrance, open to the glass vault beyond.
  b.at([-62.3, 0, 49], PI / 2, () => {
    sides((s) => {
      b.box('plaster', s * 12.15, 15, -5.94, 10, 32, 12);
      repeat(3, (i) => {
        const x = s * (8.31 + i * 3.39);
        b.box('stone', x, 1.44, 0.84, 2, 4.72, 2.32);
        b.rod('trim', x, 14.52, 0.93, 0.74, 21.74, 0.89, 16);
        [3.72, 4, 4.31, 24.35, 24.72, 25.11].forEach((y) =>
          b.rod('stone', x, y, 0.93, 1.02, 0.28, 1, 16),
        );
        b.box('trim', x, 25.77, 0.87, 2.33, 1.23, 2.54);
      });
      [10.01, 13.44].forEach((x) => [8, 17.44].forEach((y) => windowBay(b, x * s, y, 0.2, 1.71, 3.6)));
      [0, 3.53, 15.36, 25.9].forEach((y) => b.box('trim', s * 12.16, y, 0, 10.41, 0.54, 1.89));
    });
    round(b, 0, 17.41, -5.94, 14.38, 7.73, 11.91, 0.65);
    [14.59, 15.54, 16.39].forEach((w) =>
      b.arch('stone', 0, 17.41, 0.37, w, w * 0.531, 0.21, 0.91, false),
    );
    b.box('plaster', 0, 28.37, -5.76, 34.45, 6.29, 11.57);
    [25.94, 26.67, 29.78, 30.36, 31.37].forEach((y, i) =>
      b.box(i === 3 ? 'shade' : 'trim', 0, y, -5.6, 35 + i * 0.17, 0.36, 13.47),
    );
    b.box('crest', 0, 28.23, 0.14, 23.61, 2, 0.16);
    repeat(59, (i) => b.box('trim', (i - 29) * 0.59, 29.38, 0.33, 0.23, 0.39, 0.77));
    repeat(7, (i) => b.box('stone', (i - 3) * 5.42, 31.96, -0.31, 1.28, 1.45, 1.18));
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
    b.box('stucco', 0, h / 2 - 0.99, -0.68, len, h, 1.81);
    [0, 4.16, 4.47, h - 1.8, h - 1.04].forEach((y, i) =>
      b.box('stone', 0, y, 0.28, len + 0.21, i === 3 ? 0.54 : 0.23, 1.13),
    );
    repeat(n, (i) => {
      const a = (i - (n - 1) / 2) * pitch;
      if (ornate || Math.abs(a) < 10) pilaster(b, a - pitch / 2, 0.42, 4.57, h - 6.5, 0.43);
      repeat(rows, (j) => {
        const y = 2 + ((h - 6.18) * j) / (rows - 1);
        if (!j && Math.abs(a) < Math.max(2, pitch)) {
          b.box('dark', a, 1.05, 0.37, pitch * 0.76, 4.11, 0.32);
          b.arch('trim', a, 2.86, 0.69, pitch * 0.76, 1.16, 0.26, 0.37, false);
          return;
        }
        windowBay(b, a, y, 0.39, j === 1 ? 1.83 : 1.36, j === 1 ? 2.79 : 2.09, !ornate && j !== 0);
        if (j === 1) {
          sides((s) => b.box('trim', a + s * 0.617, y + 1.97, 0.42, 1.38, 0.18, 0.93, -s * 0.41));
          if (Math.abs(a) < 10) {
            b.box('stone', a, y - 1.46, 1.02, pitch, 0.28, 1.74);
            b.box('bronze', a, y - 0.49, 1.73, pitch, 0.1, 0.11);
            repeat(11, (k) =>
              b.box('iron', a + ((k - 5) * pitch) / 11, y - 0.91, 1.73, 0.054, 0.87, 0.074),
            );
          }
        }
      });
    });
    if (len > 46) {
      sides((s) => b.box('stone', s * 4.6, h + 0.13, 0.31, 9.63, 0.48, 1.31, -s * 0.26));
      repeat(3, (i) => {
        b.bar('bronze', [(i - 1) * pitch, 4.8, 1.6], [(i - 1) * pitch, 9.04, 4], 0.048);
        b.box((['iron', 'trim', 'red'] as Paint[])[i], (i - 1) * pitch, 7.18, 4, 0.2, 3.21, 1.17);
      });
    }
  });
}
const glazedCrown = new T.CircleGeometry(0.5, 20, 0, PI).scale(1, 2, 1);
function arengario(b: Yard, center: number, width: number) {
  b.at([69.7, 0, center], -PI / 2, () => {
    b.box('stone', 0, 9.04, -13.43, width, 20, 26.73);
    b.box('dark', 0, 23, -13.5, width - 3.21, 9, 23.74);
    b.box('trim', 0, 28.23, -13.44, width + 0.53, 1.22, 27.51);
    b.box('clay', 0, 29, -13.44, width, 0.65, 26);
    repeat(4, (j) => {
      const len = j % 2 ? 26.72 : width;
      b.at([0, 0, -13.43], (PI * j) / 2, () =>
        b.at([0, 0, j % 2 ? width / 2 : 13.4], 0, () => {
          [0, 7.91, 8.43, 18.55, 19, 27.62].forEach((y) => b.box('trim', 0, y, 0, len, 0.34, 0.68));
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
              }
              if (i === n - 1)
                b.box(
                  'stone',
                  x + span / 2,
                  (y + base) / 2 + w / 4,
                  0,
                  span - w,
                  y - base + w * 0.5,
                  1.08,
                );
              b.box('stone', x - span / 2, (y + base) / 2, 0, span - w, y - base, 1.08);
              round(b, x, y, 0, w, w / 2, 1.11, 0.21);
              b.box('stone', x - span / 2, y + w / 4, 0, span - w, w * 0.51, 1.12);
              b.box('stone', x, y + w / 2 + 0.76, 0, span, 1.53, 1.12);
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
  palace(b, [28.83, 172.49], [-28.61, 171.93], 26, 15, 6, true);
  palace(b, [-32.21, -176.98], [34, -176.97], 22, 15, 4, true);
  palace(b, [59.42, -204], [60.77, -124], 19, 19, 4);
}
