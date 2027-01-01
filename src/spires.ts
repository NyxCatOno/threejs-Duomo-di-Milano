import { galleryTop } from './apse.ts';
import { drum } from './terrace.ts';
import { studies } from './attitudes.ts';
import { catalogue } from './catalogue.ts';
import { pinnacle } from './ornament.ts';
import { type Yard, type Point, repeat, PI, grid, cos, sin, tau, sides } from './masonry.ts';
import type { View } from './views.ts';

export type Spire = {
  id: number;
  x: number;
  d: number;
  base: number;
  h: number;
  r: number;
  title: string;
  source: string;
};
function locate([id, left, top, title, source]: (typeof catalogue)[number]): Spire {
  let x = ((left - 383.5) * 9.6) / 65.25;
  let d = 97.6 + ((402 - top) * 9.6) / 65.25;
  let base = 31,
    h = 16.75,
    r = 1.22;
  const side = Math.sign(x);
  if (id === 135) {
    x = 0;
    d = 97.6;
    base = 64.3;
    h = 44.2;
    r = 4;
  } else if (id <= 2 || (id >= 9 && id <= 18)) {
    d = id === 2 || id === 9 ? 1.26 : -1.04;
    if (Math.abs(x) < 13) {
      base = 45.2;
      h = 12.81;
      r = 1.06;
    } else if (Math.abs(x) < 24) {
      base = 35.2;
      h = 14.3;
      r = 1.24;
      x = side * 20.44;
    } else {
      base = 26.88;
      h = 16.26;
      r = 1.04;
    }
  } else if (id >= 115) {
    base = 47;
    h = 20.6;
    r = 1.51;
  } else if (id <= 8) {
    base = 32.32;
    h = 17.6;
    r = 1.12;
  } else if (id <= 58) {
    if (id <= 25 || id >= 52) {
      d = 11.2 + (id <= 25 ? id - 19 : 58 - id) * 9.6;
      x = 31.08 * side;
    } else if (id >= 37 && id <= 40) {
      base = galleryTop;
      r = 1.21;
    } else if (id === 36 || id === 41) {
      base = 32.12;
      h = 15.02;
    } else if (Math.abs(d - 97.6) < 11) {
      base = 45.96;
      r = 1.02;
      h = 15.12;
    } else {
      base = 32.41;
      h = 16.49;
      r = 1.02;
    }
  } else if (id <= 86) {
    base = 37.27;
    h = 14.92;
    r = 1.045;
    if (d < 80 && Math.abs(x) < 24) {
      base = 37.11;
      x = 19.32 * side;
    } else if (id === 70 || id === 75) {
      base = 32.12;
    } else if (d < 116 && Math.abs(d - 97.6) > 12) {
      base = 32.57;
    } else {
      base = galleryTop;
      r = 0.95;
    }
  } else {
    base = 47.12;
    h = 14.43;
    r = 0.973;
  }
  if (id === 1 || (id >= 10 && id <= 18)) h -= 1.58;
  // Twin pairs terminate the terrace. Heights are a compromise between
  // frontal and terrace photographs, not an as-built survey elevation.
  if (id >= 13 && id <= 16) h = 16.26;
  return { id, x, d, base, h, r, title, source };
}
export const mapped = catalogue.map(locate);
export function aspect(s: Spire) {
  if (s.d < 4) return 0.15 * Math.sign(s.x);
  if (s.d > 119) return Math.atan2(s.x, 97.6 - s.d);
  return Math.sign(s.x) * PI * 0.5;
}
export function spireView(s: Spire): View {
  if (!studies[s.id] && ((s.id >= 87 && s.id <= 91) || (s.id >= 110 && s.id <= 114))) {
    return {
      p: [s.x - Math.sign(s.x) * 3.52, s.base + s.h + 1.43, -s.d - 6.92],
      target: [s.x, s.base + s.h + 1.12, -s.d],
      mm: 39,
      name: s.title,
      group: 6,
    };
  }
  if (s.id === 1 || (s.id >= 10 && s.id <= 18))
    return {
      p: [s.x * 0.92, s.base + s.h + 0.7, 9.51],
      target: [s.x, s.base + s.h + 0.79, -s.d],
      mm: 52,
      name: s.title,
      group: 1,
    };
  if (s.id === 57)
    return { p: [-39.92, 47.21, -17.58], target: [s.x, 48.83, -s.d], mm: 47, group: 6, name: s.title };
  if (s.id !== 135) {
    // Move the eye clear of the second tower in the close pairs on the
    // west corners and at each end of the transept. Keep the sculpture fixed.
    const offset: Partial<Record<number, number>> = {
      2: 0.634,
      9: -0.634,
      27: -0.522,
      33: 0.538,
      43: -0.52,
      49: 0.56,
      69: 0.396,
      75: -0.499,
      5: 0.404,
      6: -0.404,
      67: -0.359,
    };
    const angle = aspect(s) + (offset[s.id] ?? 0.116);
    const top = s.base + s.h;
    const flag = [5, 6, 115, 118].includes(s.id);
    return {
      p: [s.x + sin(angle) * 5.46, top - 1.62, -s.d + cos(angle) * 5.46],
      target: [s.x, top + (flag ? 1.208 : s.id === 39 ? -0.341 : 0.905), -s.d],
      mm: flag ? 29 : 39,
      name: s.title,
      group: 6,
    };
  }
  return { p: [-9, 92, -68], target: [0, 97, -97.6], mm: 30, group: 7, name: s.title };
}
function joan(b: Yard, s: Spire) {
  const h = s.base + s.h;
  b.at([s.x, h, -s.d], -PI / 2, () => {
    const cape = grid(48, 28, (u, v) => {
      const a = u * PI * 0.93 + 0.23;
      const r = 0.29 + 0.18 * (1 - v) + 0.041 * sin(a * 9 + v * 3) + 0.028 * cos(21 * a - v * 4);
      return [cos(a) * r, 0.69 + 1.32 * v + 0.051 * sin(a * 6), -sin(a) * r * 0.86 - 0.045];
    });
    b.put(cape, 'carving', [0, 0, 0]);
    b.rod('stone', 0, -0.063, 0, 0.383, 0.21, 1.14, 8);
    b.rod('carving', 0, 1.54, 0, 0.264, 0.73, 1.17, 12);
    b.rod('carving', 0, 1.09, 0, 0.371, 0.28, 0.71);
    b.ball('carving', 0, 2.116, 0, 0.167, 0.223, 0.178);
    b.ball('shade', 0, 2.165, -0.046, 0.181, 0.202, 0.167);
    b.rod('stone', 0, 1.97, -0.006, 0.096, 0.242);
    b.bar('carving', [0, 2.141, 0.166], [0, 2.072, 0.198], 0.018, 10, 1.49);
    b.ball('carving', 0, 2.029, 0.172, 0.047, 0.014, 0.01);
    repeat(9, (j) =>
      b.bar('carving', [-0.18 + j * 0.044, 1.267, 0.15], [-0.18 + j * 0.044, 1.745, 0.258], 0.014, 5),
    );
    repeat(6, (j) => b.rod('carving', 0, 1.21 + j * 0.05, 0, 0.274 - j * 0.004, 0.039, 1.15, 12));
    sides((k) => {
      b.bar('stone', [k * 0.139, 0.058, k * 0.055], [k * 0.12, 1.124, 0], 0.108, 12, 1.17);
      b.ball('carving', k * 0.146, 0.078, 0.091 + k * 0.065, 0.105, 0.066, 0.204);
      b.ball('carving', k * 0.124, 0.582, 0.052, 0.122, 0.14, 0.112);
      b.ball('shade', k * 0.066, 2.146, 0.167, 0.043, 0.009, 0.01);
      b.ball('carving', k * 0.065, 2.169, 0.153, 0.051, 0.013, 0.018);
      repeat(5, (j) => b.rod('trim', k * 0.139, 0.158 + j * 0.061, k * 0.055, 0.112, 0.024));
      repeat(4, (j) =>
        b.bar(
          'carving',
          [k * 0.425 + (j - 1.5) * 0.024, 1.127, 0.118],
          [k * 0.436 + (j - 1.5) * 0.019, 1.003, 0.107],
          0.014,
          7,
          0.87,
        ),
      );
      b.ball('trim', k * 0.306, 1.835, 0, 0.117, 0.159, 0.166);
      b.bar('carving', [k * 0.29, 1.81, 0.02], [k * 0.429, 1.19, 0.06], 0.108, 10, 0.75);
      b.ball('carving', k * 0.438, 1.125, 0.071, 0.065, 0.126, 0.088);
    });
    b.bar('shade', [0.423, 1.39, 0.102], [0.416, 0.195, -0.185], 0.05, 6, 0.56);
    b.bar('carving', [0.227, 1.063, 0.081], [0.593, 1.063, 0.081], 0.025);
  });
}
export function placeSpires(b: Yard) {
  const extra = [45, 46, 47, 48]
    .map((i) => mapped.find((s) => s.id === i)!)
    .map((s) => ({ ...s, id: 77 - s.id, x: -s.x }));
  [...mapped, ...extra].forEach((s) => {
    const { x, base, d, h, r, id } = s;
    if (id === 135) return;
    b.zone = 'footings';
    if ((d > 76 && d < 119 && Math.abs(x) > 40) || id === 66 || id === 79) {
      b.rod('stone', x, base * 0.5, -d, r * 0.86, base, 1, 8);
      repeat(4, (j) => b.rod('trim', x, ((j + 1) * base) / 5, -d, r, 0.15));
    }
    if (id === 5 || id === 6 || id === 36 || id === 41)
      b.rod('stone', x, base * 0.5, -d, 1.16, base, 1);
    if (id === 37 || id === 40) b.rod('stone', x, base * 0.5, -d, 1.37, base, 1);
    b.zone = d < 4 ? 'spire-west' : d > 120 ? 'spire-east' : x < 0 ? 'spire-north' : 'spire-south';
    const ridge = (id >= 87 && id <= 114 && d < 79) || (id >= 13 && id <= 16);
    if (ridge) drum(b, x, -d, base, h, r);
    else pinnacle(b, x, base, -d, h, r, d < 4 || id >= 115 || id === 57);
    if (id === 57) joan(b, s);
  });
}
