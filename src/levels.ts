import { spiral, flight, tower } from './scala.ts';
import { terraceScreen } from './terrace.ts';
import { crypt, archaeology } from './below.ts';
import { type Yard, repeat, sides, PI, cos, sin } from './masonry.ts';
export const eye = 1.66;
export const terrace = 47.25;
export const gutter = 31;
export const inPlan = (x: number, d: number) => {
  const a = Math.abs(x);
  if (d < 0) return false;
  if (d < 78.4) return a < 30;
  if (d < 116.8) return a < 42;
  if (d < 136) return a < 30;
  return a < 20 && d < 156 && a + d < 164.25;
};
export const under = (x: number, d: number) =>
  (Math.abs(x) < 10 && d >= 99 && d < 136) || (Math.abs(x) < 10 && d >= -24.7 && d < 13);
function span(b: Yard, x: number, y: number, d: number, w: number, l: number, pave = false) {
  b.box(pave ? 'paving' : y > 5 ? 'stone' : 'floor', x, y - 0.12, -d, w, 0.24, l);
}
export function levels(b: Yard) {
  b.zone = 'levels';
  // Open stair wells at the baptistery and under the presbytery.
  span(b, 0, 0, 1.5, 60, 3);
  span(b, -11, 0, 7.8, 38, 9.6);
  span(b, 20, 0, 7.8, 20, 9.6);
  span(b, 0, 0, 45.5, 60, 65.8);
  span(b, 0, 0, 88.7, 84, 20.6);
  span(b, 15, 0, 104, 54, 10);
  span(b, -12, -5.1, 105, 4, 12);
  span(b, -28, 0, 104, 28, 10);
  span(b, 0, 0, 112.9, 84, 7.8);
  span(b, 0, 0, 126.4, 60, 19.2);
  b.rod('floor', 0, -0.14, -136, 21.65, 0.24, 1, 8);
  // Exterior stone aprons avoid crossing the basement ceiling.
  // The western apron is continuous to the city boundary in metro.ts.
  sides((s) => {
    span(b, s * 170, -0.9, 39.2, 280, 78.4, true);
    span(b, s * 176, -0.9, 97.6, 268, 38.4, true);
    span(b, s * 170, -0.9, 126.4, 280, 19.2, true);
  });
  span(b, 0, -0.91, 222, 620, 172, true);
  // Upper roof and north stair openings.
  span(b, 0, terrace, 44.8, 19.32, 86.4);
  sides((s) => {
    // The side wall ends at 28.9 m. The stone eaves return beneath
    // the parapet, all the way to the outer edge of the gutter.
    b.box('inside', s * 29.27, 29.847, -40, 1.286, 2.082, 76.82);
    b.box('shade', s * 29.84, 30.726, -40, 0.337, 0.264, 76.82);
    span(b, s * 14.42, 37.2, 3.5, 9.66, 3.8);
    span(b, s * 14.42, 37.2, 42.9, 9.66, 71);
    if (s > 0) span(b, s * 23.94, 31, 40, 9.64, 76.8);
    else {
      span(b, -22.03, 31, 40, 5.78, 76.8);
      span(b, -28.97, 31, 40, 2.06, 76.8);
      // Keep the stair shaft clear of the meridian and centred in its roof cut.
      const south = tower.d + 1.51;
      const north = tower.d - 1.51;
      span(b, tower.x, 31, (78.4 + south) / 2, 3.02, 78.4 - south);
      span(b, tower.x, 31, (north + 1.6) / 2, 3.02, north - 1.6);
    }
  });
  // The centre walk rises slightly above the sloping slabs.
  span(b, 14.42, 37.2, flight, 9.66, 2.04);
  b.box('inside', -14.37, 35.93, -flight - 0.98, 10.65, 1.12, 0.2);
  b.box('inside', -14.37, 35.93, -flight + 0.98, 10.65, 1.12, 0.2);
  repeat(31, (i) => {
    const z = -(3 + i * 2.72);
    b.box('trim', 0, 47.48, z, 2.15, 0.47, 2.71);
    sides((s) => {
      b.box('stone', s * 4.7, 47.427, z, 7.21, 0.14, 2.694, -s * 0.04);
      b.box('shade', s * 1.23, 47.58, z, 0.245, 0.214, 2.7);
      b.box('stone', s * 6.43, 47.48, z, 0.32, 0.372, 2.7, -s * 0.04);
      b.box('trim', s * 6.43, 47.701, z, 0.394, 0.083, 2.703, -s * 0.04);
      b.box('lead', s * 6.74, 47.35, z, 0.155, 0.04, 2.72);
      b.bar('lead', [s * 7.63, 48.24, z - 1.36], [s * 7.63, 48.24, z + 1.36], 0.023);
      b.rod('lead', s * 7.63, 47.78, z, 0.027, 1);
      b.fine(() =>
        repeat(4, (k) => {
          b.box(
            'shade',
            s * 3.84,
            47.535 - (k + 1) * 0.029,
            z + (k - 1.5) * 0.68,
            5.025,
            0.022,
            0.028,
            -s * 0.04,
          );
        }),
      );
      for (const k of [-1, 0, 1]) {
        b.box('shade', 0, 47.711, z + k * 0.904, 2.152, 0.012, 0.016);
        b.box('stone', s * 3.82, 47.546, z + k * 0.904, 4.957, 0.021, 0.881, -s * 0.04, 0.99);
      }
      b.box('bronze', s * 5.86, 47.512, z, 0.109, 0.103, 2.722);
      b.box('stone', s * 5.86, 47.441, z, 0.228, 0.136, 2.719);
      if (!(s < 0 && i === 1)) {
        b.box('stone', s * 2.666, 47.601, z, 0.271, 0.29, 2.709, -s * 0.04);
        b.box('trim', s * 2.666, 47.777, z, 0.349, 0.081, 2.712, -s * 0.04);
        b.box('shade', s * 2.872, 47.607, z, 0.132, 0.057, 2.711, -s * 0.04);
      }
      b.box('shade', s * 8.35, 47.44, z, 0.29, 0.53, 2.72);
    });
  });
  terraceScreen(b);
  b.zone = 'stairs';
  sides((s) => {
    b.bar('lead', [-21.9, 32, -flight + s * 0.94], [-9.39, 48.25, -flight + s * 0.94], 0.041);
    repeat(14, (i) =>
      b.rod(
        'lead',
        -21.9 + (i * 12.51) / 13,
        31.47 + (i * 16.25) / 13,
        -flight + s * 0.94,
        0.029,
        1.14,
      ),
    );
  });
  spiral(b);
  repeat(92, (i) =>
    b.box(
      'stone',
      -21.9 + (i + 0.5) * 0.136,
      31 + ((i + 1) * 16.25) / 92 - 0.12,
      -flight,
      0.14,
      0.24,
      1.92,
    ),
  );
  b.box('stone', -24, 30.88, -flight, 5.13, 0.24, 2);
  b.zone = 'basement';
  [0, 1].forEach((i) => {
    const x = i ? -13 : 9,
      d = i ? 99 : 3,
      dist = i ? 10 : 9.6;
    repeat(30, (k) =>
      b.box(
        'stone',
        x,
        -(k + 1) * 0.17 - 0.1,
        -(d + ((k + 0.5) * dist) / 30),
        2,
        0.2,
        dist / 30 + 0.001,
      ),
    );
    const c = i ? 118 : -6;
    if (i) span(b, 0, -5.1, c, 20, 38);
    else b.box('earth', 0, -5.225, -c, 20, 0.24, 38);
    sides((s) => {
      b.box(
        'inside',
        s * 10.15,
        -3.04,
        -c - (i && s < 0 ? 5.6 : 0),
        0.32,
        4.12,
        i && s < 0 ? 26.8 : 38,
      );
      b.box('inside', 0, -3.04, -c + s * 19, 20, 4.12, 0.48);
    });
    if (i) crypt(b);
    else archaeology(b);
  });
}
