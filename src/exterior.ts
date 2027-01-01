import { aisleClear, aisleSill } from './aisleWindow.ts';
import { easternBay, choirRoof, galleryTop } from './apse.ts';
import { placeSpires } from './spires.ts';
import {
  type Yard,
  repeat,
  cos,
  sin,
  PI,
  tau,
  sides,
  coping,
  rail as carveRail,
  grid,
} from './masonry.ts';
import { madonna as madonnina } from './madonna.ts';
import { pinnacle, lace as carveLace, tracery } from './ornament.ts';
import { wallFigure } from './wallFigures.ts';
import { crown } from './west.ts';
export const cross = 97.6;
function rail(b: Yard, x: number, y: number, z: number, w: number, h: number) {
  const zone = b.zone;
  b.zone = 'parapet-' + zone;
  carveRail(b, x, y, z, w, h);
  b.zone = zone;
}
function lace(
  b: Yard,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rise: number,
  sign: number,
) {
  const zone = b.zone;
  b.zone = 'parapet-' + zone;
  carveLace(b, x, y, z, w, h, rise, sign);
  b.zone = zone;
}
function lancet(
  b: Yard,
  width: number,
  height: number,
  big = false,
  panes = big ? 6 : 3,
  windowId = 0,
) {
  const sill = big ? 4 : aisleSill,
    w = big ? width * 0.62 : 4.85,
    h = height === 28.9 ? aisleClear : height - 7.22;
  b.box('stone', 0, sill / 2, -0.78, width, sill, 1.84);
  b.box('stone', 0, (height + h + sill) / 2, -0.78, width, height - h - sill, 1.84);
  sides((s) => b.box('stone', (s * (width + w)) / 4, sill + h / 2, -0.78, (width - w) / 2, h, 1.84));
  crown(b, w, w * 0.78, 0.13, sill + h - w * 0.78, 1.84);
  tracery(b, 0, sill, -0.6, w, h, panes, false, windowId);
  [0, 1, 2.8, height - 0.72].forEach((v) => coping(b, 0, v, -0.55, width, 1.98));
  rail(b, 0, height - 0.13, 0.25, width, 1.32);
  lace(b, -width / 2, height + 1.11, 0.29, width, 1.9, 0, 1);
}
function strut(b: Yard, y: number) {
  const original = b.zone;
  b.zone = 'outer-' + original;
  outsideStrut(b, y);
  b.zone = original;
}
function outsideStrut(b: Yard, y: number) {
  b.box('stone', 0, y / 2, 0.92, 2.28, y, 3);
  b.box('shade', 0, 1.72, 1.15, 2.94, 3.44, 3.5);
  [0, 3.25, 11.6, 21.04, y - 0.45].forEach((v) => coping(b, 0, v, 1, 2.55, 3.12));
  sides((s) => {
    b.rod('trim', s * 0.96, y / 2, 2.38, 0.22, y);
    b.arch('trim', s * 0.54, y - 5.81, 2.53, 0.92, 2.1, 0.113, 0.42);
    b.rod('trim', s * 0.96, y - 0.28, 2.4, 0.41, 5, 0.02, 6);
  });
  b.rod('stone', 0, y / 2, 2.49, 0.19, y);
  b.bar('shade', [0, y - 0.69, 2], [0, y - 0.92, 4.71], 0.28, 7, 0.6);
  b.fine(() => {
    b.ball('stone', 0, y - 1.057, 4.273, 0.234, 0.231, 0.348);
    b.ball('trim', 0, y - 1.218, 4.412, 0.17, 0.073, 0.275);
    sides((s) => {
      b.ball('shade', 0.154 * s, y - 1.008, 4.445, 0.086, 0.05, 0.061);
      b.ball('trim', 0.155 * s, y - 0.947, 4.432, 0.116, 0.062, 0.097);
      b.bar('stone', [0.145 * s, y - 0.928, 4.222], [0.258 * s, y - 0.673, 4.148], 0.128, 7, 0.071);
      b.bar('trim', [s * 0.126, y - 1.124, 4.526], [s * 0.126, y - 1.274, 4.489], 0.041, 5, 0.141);
      repeat(6, (i) =>
        b.bar(
          'stone',
          [s * 0.151, y - 1.103, 3.991 - i * 0.168],
          [s * 0.391, y - 0.831, 3.919 - i * 0.154],
          0.066,
          6,
          0.41,
        ),
      );
    });
  });
  b.rod('stone', 0, y + 1, 1, 1.45, 2);
}
function flyer(b: Yard) {
  const original = b.zone;
  b.zone = 'flyer-' + original;
  outsideFlyer(b);
  b.zone = original;
}
function outsideFlyer(b: Yard) {
  // Half flying arch in the transverse plane.
  b.put(flying, 'stone', [0, 0, 0]);
  b.bar('trim', [0, 39.5, 0], [10, 32.3, 0], 0.25);
  b.bar('shade', [0, 41.32, 0], [10, 34.12, 0], 0.23);
  b.fine(() =>
    repeat(14, (i) => {
      const x = i * 0.703 + 0.2,
        y = 41.41 - 0.72 * x;
      b.rod('stone', x, y + 0.452, 0, 0.096, 1.054, 0.72);
      b.ball('trim', x, y + 0.92, 0, 0.103, 0.147, 0.093);
      b.bar('trim', [x - 0.147, y + 0.801, 0], [x + 0.147, y + 0.801, 0], 0.079);
      b.rod('trim', x, y + 0.61, 0, 0.151, 0.121, 1.2);
      b.bar('trim', [x - 0.155, y + 0.583, 0], [x, y + 1.02, 0], 0.043);
      b.bar('trim', [x + 0.155, y + 0.583, 0], [x, y + 1.02, 0], 0.043);
      repeat(3, (j) =>
        b.hoop(
          'stone',
          x + 0.121 * cos((tau * j) / 3),
          y - 0.87 + 0.121 * sin((tau * j) / 3),
          0,
          0.129,
          0.058,
          10,
        ),
      );
      b.hoop('trim', x, y - 0.87, 0, 0.25, 0.078, 12);
      b.hoop('stone', x + 0.2, y + 0.44, 0, 0.186, 0.04, 10);
    }),
  );
  repeat(7, (i) => {
    const x = 0.74 + 1.4 * i;
    b.arch('trim', x, 39.31 - x * 0.72, 0, 1.28, 1.4, 0.106, 0.28);
    b.bar('stone', [x - 0.64, 39.4 - x * 0.72, 0], [x - 0.64, 40.68 - x * 0.72, 0], 0.114);
  });
}
const flying = grid(22, 8, (u, v) => {
  const a = v * tau;
  return [u * 10, 31.3 + 7.5 * Math.sqrt(1 - u * u) + 0.51 * cos(a), sin(a) * 0.58];
});
function tower(b: Yard) {
  b.zone = 'tiburio';
  // Open lantern around the crossing.
  repeat(8, (i) =>
    b.at([0, 0, -cross], (i * PI) / 4, () => {
      b.at([0, 0, 10.34], 0, () => {
        sides((s) => b.box('stone', s * 3.32, 53.75, 0, 2.53, 19, 1.29));
        b.box('stone', 0, 47.1, 0, 4.21, 7.36, 1.34);
        b.box('stone', 0, 60.88, 0, 4.21, 4.73, 1.34);
        tracery(b, 0, 50.65, 0, 4.21, 7.92, 4);
        crown(b, 4.21, 3.28, 0.65, 55.29, 1.3);
        [48, 59.27, 62.41].forEach((y) => coping(b, 0, y, 0, 8.78, 2));
        rail(b, 0, 62.88, 0.93, 8.8, 1.41);
        pinnacle(b, -4.32, 61, 0.76, 14.44, 1.15);
      });
      b.bar('stone', [0, 63, 10.31], [0, 70, 4.61], 0.71);
      b.bar('trim', [0, 66, 10.44], [0, 80, 4.36], 0.37);
      b.rod('trim', 0, 77, 4.97, 0.51, 17, 0.69);
      b.rod('stone', 0, 81, 2.8, 0.49, 15, 0.89);
      repeat(5, (j) => {
        b.hoop('trim', 0, 74 + j * 2.6, 3.17, 0.36, 0.164, 18);
        b.rod('stone', 1.12, 74 + j * 2.6, 2.67, 0.168, 2.91, 0.77);
      });
      b.arch('trim', 0, 87, 2.84, 2.13, 2.17, 0.184, 0.52);
      b.arch('stone', 0, 91, 2.28, 1.58, 1.53, 0.13, 0.38);
      rail(b, 0, 89.19, 3.36, 2.75, 1.39);
      b.rod('trim', 0, 91.63, 2.91, 0.228, 3.22, 0.05);
      repeat(10, (j) => b.rod('trim', 0, 92.13 + j * 1.18, 2.24 - j * 0.164, 0.19, 0.52, 0.11));
      b.rod('stone', 0, 86, 4.97, 0.81, 4, 0.18);
      pinnacle(b, 0, 82, 4.26, 8.22, 0.59);
      b.bar('trim', [0, 80, 4.52], [0, 103, 0.58], 0.22, 7, 0.42);
    }),
  );
  b.rod('stone', 0, 66, -cross, 11.27, 6.1, 0.51, 8);
  b.rod('stone', 0, 75, -cross, 4.56, 12, 0.74, 12);
  b.rod('shade', 0, 84, -cross, 1.87, 12, 1, 16);
  repeat(16, (i) =>
    b.at([0, 0, -cross], (i * PI) / 8, () => {
      b.bar('trim', [0, 92.08, 2.23], [0, 104.217, 0.683], 0.128, 6, 0.66);
      repeat(21, (j) =>
        b.bar(
          'trim',
          [0, 92.18 + j * 0.559, 2.29 - j * 0.073],
          [0, 92.39 + j * 0.559, 2.444 - j * 0.073],
          0.056,
          5,
          0.54,
        ),
      );
      b.bar('lead', [0, 104.09, 0.65], [0, 103.26, 1.68], 0.022);
      b.bar('lead', [0, 103.73, 1.12], [0, 104.29, 1.78], 0.018);
      b.ball('gold', 0, 104.29, 1.79, 0.051);
    }),
  );
  b.rod('stone', 0, 96.65, -cross, 2.41, 15.25, 0.26, 12);
  b.rod('trim', 0, 88.91, -cross, 3.82, 0.56, 0.98, 8);
  [70, 74, 80, 82, 86, 93, 99, 104].forEach((y) =>
    b.rod('trim', 0, y, -cross, (105 - y) * 0.125 + 0.61, 0.46, 1.02, 16),
  );
  b.spires.push([0, 70, -cross]);
  madonnina(b, 104.34, -cross);
}
// Cut through both faces of the wall and cover the intrados. A decorative
// tracery mesh applied to an unbroken wall only reads from the roof.
function clerestory(
  b: Yard,
  w: number,
  sill: number,
  top: number,
  base: number,
  cap: number,
  depth: number,
  z: number,
  lights: number,
) {
  const face = z + depth * 0.5;
  const spring = top - w * 0.78;
  b.box('inside', 0, (base + sill) / 2, z, 9.6, sill - base, depth);
  b.box('stone', 0, (top + cap) / 2, z, 9.6, cap - top, depth);
  sides((k) => {
    b.box('stone', (k * (9.6 + w)) / 4, (top + sill) / 2, z, (9.6 - w) / 2, top - sill, depth);
    b.rod(
      'inside',
      k * (w / 2 + 0.042),
      (spring + sill) / 2,
      face - depth,
      0.103,
      spring - sill,
      1,
      12,
    );
  });
  crown(b, w, w * 0.78, face, spring, depth);
  b.put(
    grid(28, 1, (u, v) => [
      (u - 0.5) * w,
      spring + w * 0.78 * Math.sqrt(Math.max(0, (4 - (1 + Math.abs(u * 2 - 1)) ** 2) / 3)),
      face - depth * v,
    ]),
    'inside',
    [0, 0, 0],
  );
  b.arch('inside', 0, spring, face - depth, w + 0.08, w * 0.78, 0.093, 0.17);
  tracery(b, 0, sill, z + 0.074, w, top - sill, lights);
  repeat(4, (i) =>
    b.box('lead', 0, sill + ((spring - sill) * (i + 1)) / 5, z - 0.057, w, 0.032, 0.045),
  );
}
export function exterior(b: Yard) {
  sides((s) => {
    b.zone = s < 0 ? 'north' : 'south';
    repeat(8, (i) => {
      const d = 1.6 + i * 9.6;
      b.at([s * 30, 0, -d - 4.8], (s * PI) / 2, () =>
        lancet(
          b,
          9.6,
          28.9,
          false,
          3,
          s > 0 && i === 6 ? 7 : s < 0 && i === 3 ? 36 : s > 0 && i === 2 ? 3 : 0,
        ),
      );
      b.at([s * 30, 0, -d], (s * PI) / 2, () => {
        strut(b, 29.21);
        if (s > 0 && i === 1) {
          wallFigure(b, 0, -0.615, 7.734, 2.849);
          wallFigure(b, 1, 0.615, 7.734, 2.849);
        }
        if (s > 0 && i === 2) wallFigure(b, 2, 0, 14.28, 2.98);
        if (s > 0 && i === 3) wallFigure(b, 3, 0, 7.187, 2.98);
        if (s > 0 && i === 4) wallFigure(b, 4, 0.47, 7.63, 2.94);
        if (s > 0 && i === 5) {
          wallFigure(b, 5, -0.61, 8.164, 2.92);
          wallFigure(b, 6, 0.61, 7.66, 2.92);
        }
        if (s > 0 && i === 6) {
          wallFigure(b, 7, -0.63, 7.41, 2.93);
          wallFigure(b, 8, 0.62, 7.53, 2.93);
        }
        if (s > 0 && i === 7) {
          wallFigure(b, 9, -0.624, 9.033, 2.95);
          wallFigure(b, 10, 0.623, 7.706, 2.95);
        }
      });
      if (i > 0)
        b.at([s * 19, 0, -d], s < 0 ? PI : 0, () => {
          flyer(b);
        });
      if (i > 0)
        b.at([s * 9.63, 0, -d], s < 0 ? PI : 0, () => {
          b.at([0, 6, 0], 0, () => flyer(b));
        });
      b.at([s * 19.23, 0, -d - 4.8], (s * PI) / 2, () => {
        if (s > 0 || i !== 0) b.box('stone', 0, 33, -0.35, 9.6, 8, 1.27);
        else {
          b.box('stone', 0, 31.31, -0.35, 9.6, 4.62, 1.27);
          sides((k) => b.box('stone', k * 3.1, 35.34, -0.35, 3.4, 3.4, 1.27));
        }
        if (s > 0 || i !== 0) rail(b, 0, 36.6, 0.31, 9.6, 1.37);
      });
      b.at([s * 9.63, 0, -d - 4.8], (s * PI) / 2, () => {
        clerestory(b, 3.83, 37.01, 44.81, 36.63, 46.1, 1.03, -0.22, 3);
        if (s > 0 || i !== 0) rail(b, 0, 46.55, 0.27, 9.6, 1.34);
      });
    });
    b.box('stone', s * 14.39, 34.01, -1.75, 9.73, 6.4, 0.72);
    b.box('stone', s * 24, 25.78, -1.76, 10.14, 10.51, 0.7);
    b.box('stone', s * 35.8, -0.6, -cross, 12.5, 1.01, 38.9);
    b.zone = 'transept';
    b.box('stone', s * 14.7, 46.883, -82.91, 10.616, 0.763, 10.48);
    b.box('stone', s * 24.39, 32.213, -82.95, 9.688, 0.591, 10.11);
    b.box('stone', s * 14.23, 41.7, -78.558, 9.27, 10.68, 0.725);
    sides((k) => {
      const d = cross + k * 19.2;
      b.at([s * 36, 0, -d], k < 0 ? 0 : PI, () => {
        lancet(b, 12.28, 32.1, false, 3, s > 0 && k > 0 ? 15 : 0);
        sides((a) => {
          b.at([a * 5.7, 0, 0], 0, () => strut(b, 32.1));
        });
      });
      // The photographs of V10 and V14 show four lights on the south arm.
      const lights = s > 0 ? 4 : 3;
      b.at([s * 42, 0, -cross + k * 14.4], (s * PI) / 2, () => lancet(b, 9.6, 32.1, false, lights));
      b.at([s * 42, 0, -cross + k * 9.6], (s * PI) / 2, () => {
        strut(b, 39.5);
      });
      repeat(3, (j) =>
        b.at([s * (15 + 9.6 * j), 0, -cross + k * 9.6], k > 0 ? 0 : PI, () => {
          clerestory(b, 3.83, 35, 44.3, 32.1, 47, 1.23, 0, 4);
          rail(b, 0, 46.77, 0.21, 9.6, 1.58);
          lace(b, -4.8, 48.21, 0.29, 9.6, 2.18, 0, 1);
        }),
      );
      b.box('stone', s * 40.605, 39.55, -cross + k * 9.6, 3.21, 14.9, 1.23);
    });
    b.at([s * 42, 0, -cross], (s * PI) / 2, () => lancet(b, 19.2, 46.98, true));
    b.box('stone', s * 25.85, 46.82, -cross, 32.9, 0.95, 19.79);
    sides((k) => b.box('stone', s * 25.85, 32.1, -cross + k * 14.4, 32.9, 0.9, 9.62));
    b.zone = 'choir';
    repeat(3, (i) => {
      const d = 112 + i * 9.6;
      b.at([s * 9.62, 0, -d], (s * PI) / 2, () => {
        clerestory(b, 4.13, 35.46, 44.61, 34.9, 46.98, 0.86, 0, 4);
        rail(b, 0, 46.77, 0.21, 9.6, 1.53);
        lace(b, -4.8, 48.21, 0.29, 9.6, 2.21, 0, 1);
      });
    });

    repeat(2, (i) => {
      const d = 116.8 + i * 9.6;
      b.at([s * 30, 0, -d - 4.8], (s * PI) / 2, () => lancet(b, 9.6, 31.2));
      b.at([s * 30, 0, -d], (s * PI) / 2, () => {
        strut(b, 31.2);
      });
    });
    b.box('stone', s * 24.89, 16, -136, 10.31, 32, 1.4);
    b.box('stone', s * 24.93, 31.72, -126.16, 10.4, 0.74, 19.53);
    b.box('stone', s * 19.87, 34.53, -121.5, 1.18, 5.44, 29.52);
    b.box('stone', s * 9.62, 41.16, -106.98, 0.86, 11.64, 0.44);
    b.box('stone', s * 9.62, 41.16, -136.13, 0.86, 11.64, 0.26);
    b.at([s * 19.87, 0, -121.5], (s * PI) / 2, () => rail(b, 0, galleryTop, 0.22, 29, 1.14));
  });
  b.zone = 'apse';
  const r = 19.92;
  [-1, 0, 1].forEach((i) => {
    const a = PI + (i * PI) / 4;
    b.at([r * sin(a), 0, -136 + r * cos(a)], a, () => {
      const width = 2 * r * Math.tan(PI / 8);
      easternBay(b, width, i);
      sides((s) => {
        b.at([s * 7.58, 0, 0], 0, () => strut(b, galleryTop));
      });
    });
  });
  sides((s) => b.box('stone', s * 19.91, galleryTop / 2, -140.04, 1.2, galleryTop, 8.21));
  choirRoof(b);
  b.box('stone', 0, 43.12, -1.87, 19.28, 8.37, 0.52);
  b.box('stone', 0, 39.43, -1.88, 12, 1.51, 0.77);
  placeSpires(b);
  tower(b);
}
