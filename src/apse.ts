import { CircleGeometry } from 'three/webgpu';
import { type Point, type Yard, repeat, PI, tau, cos, sin, grid, sides, rail } from './masonry.ts';
import { lace } from './ornament.ts';
import { crown } from './west.ts';

// Approximate section ordinates, read relative to the 24 m tie line.
// The screen and the interior glass share one centre, independently of the camera fit.
export const roseCentre = 24.15;
export const galleryTop = 37.2;
const sill = 5.81;
const spring = 22.18;
export const eastApex = 30.54;
export const cornice = 33.15;
const apex = eastApex;
const span = 10.2;
const radius = 4.13;
const halfAngle = Math.tan(PI / 8);

// The radiating, hooked leaves run around the rose in W20151945.
// A swept path keeps their stone sections distinct at raking angles.
function leaves(b: Yard, side: number) {
  const count = side ? 7 : 8;
  const profile = (t: number) => {
    const a = t * tau;
    const r = 2.55 + 1.39 * cos(a);
    return [r, 0.32 * sin(a) + 0.32 * cos(a) - 0.078 * sin(2 * a)];
  };
  repeat(count, (i) => {
    const start = (i * tau) / count;
    const point = (j: number): Point => {
      const [r, turn] = profile(j / 26);
      const a = start + turn;
      return [r * sin(a), roseCentre + r * cos(a), 0.54];
    };
    repeat(26, (j) => b.bar('trim', point(j), point(j + 1), 0.064, 7));
    for (const [r, a, w] of [
      [3.22, 0.22, 0.52],
      [2.26, -0.12, 0.41],
      [1.47, 0.15, 0.24],
    ]) {
      b.hoop('stone', r * sin(start + a), roseCentre + r * cos(start + a), 0.57, w, 0.091, 22);
    }
    b.rod('trim', 0.924 * sin(start), roseCentre + 0.924 * cos(start), 0.611, 0.125, 0.25, 0.31, 6);
  });
  b.hoop('trim', 0, roseCentre, 0.53, radius, 0.121, 72);
  b.hoop('stone', 0, roseCentre, 0.64, 0.955, 0.193, 44);
}

export function easternBay(b: Yard, width: number, side: number) {
  // Local +Z points out towards the street. The upper glass follows the pointed reveal.
  b.box('stone', 0, sill / 2, -0.78, width, sill, 1.84);
  b.box('stone', 0, (apex + cornice) / 2, -0.78, width, cornice - apex, 1.84);
  sides((s) =>
    b.box(
      'stone',
      (s * (width + span)) / 4,
      (apex + sill) / 2,
      -0.78,
      (width - span) / 2,
      apex - sill,
      1.84,
    ),
  );
  crown(b, span, apex - spring, 0.14, spring, 1.84);
  b.box('glass', 0, (sill + spring) / 2, -0.66, span, spring - sill, 0.07);
  const top = grid(40, 1, (u, v) => {
    const arc = Math.sqrt(Math.max(0, (4 - (1 + Math.abs(2 * u - 1)) ** 2) / 3));
    return [(u - 0.5) * span, v * arc * (apex - spring), 0];
  });
  b.put(top, 'glass', [0, spring, -0.66]);
  repeat(3, (k) => {
    const w = span + k * 0.27;
    b.arch(
      k === 1 ? 'shade' : 'trim',
      0,
      spring,
      0.22 + 0.1 * k,
      w,
      apex - spring + k * 0.18,
      0.123,
      0.411,
    );
    sides((s) => b.rod('trim', (s * w) / 2, (sill + spring) / 2, 0.22 + 0.1 * k, 0.112, spring - sill));
  });
  // Twelve vertical lights in six pairs. Longer outer mullions flank the wheel.
  const step = span / 12;
  repeat(12, (i) => {
    const x = (i - 5.5) * step;
    const y = 18.43 + 2.16 * (Math.abs(x) / 4.8) ** 2;
    if (i) {
      const h = y - sill + (i % 2 ? 0 : 0.77);
      b.box('trim', x - step / 2, sill + h / 2, -0.26, i % 2 ? 0.088 : 0.125, h, 1.08);
    }
    b.arch('trim', x, y, 0.23, step, 0.86, 0.068, 0.42);
    b.hoop('trim', x, y + 0.91, 0.26, 0.299, 0.089);
    if (!(i % 2)) {
      b.arch('trim', x + step / 2, y + 0.25, 0.31, 2 * step, 1.477, 0.089, 0.37);
      if (i === 0 || i === 10) {
        sides((s) =>
          b.arch('trim', x + step / 2 + (s * step) / 2, 11.62, 0.36, step, 0.93, 0.064, 0.33),
        );
        b.arch('stone', x + step / 2, 11.62, 0.43, 2 * step, 2.17, 0.099, 0.46);
        b.rod('trim', x + step / 2, 14.71, 0.5, 0.215, 2.13, 0.075, 7);
      }
    }
  });
  leaves(b, side);
  for (const y of [1.13, 3.74, 5.26, 5.74, cornice - 0.45, cornice - 0.19, cornice])
    b.box('trim', 0, y, 0.18, width, 0.148, 0.63);
  // The 2004 view separates a solid blind arcade from the open triangular
  // screen above it. Their two heights previously shared the spire datum.
  const bay = width / 13;
  repeat(13, (i) => {
    const x = (i - 6) * bay;
    b.arch('trim', x, 31.16, 0.402, bay * 0.916, 0.904, 0.089, 0.226);
    b.hoop('trim', x, 31.494, 0.321, 0.262, 0.064, 15);
    b.rod('trim', x, 32.443, 0.471, 0.125, 0.367, 1.54, 6);
    b.rod('stone', x - bay / 2, 31.46, 0.346, 0.086, 1.38, 1.137, 8);
    b.box('stone', x - bay / 2, 32.18, 0.411, 0.34, 0.118, 0.412);
    b.fine(() =>
      repeat(3, (k) => {
        const a = (k * tau) / 3;
        b.hoop('trim', x + sin(a) * 0.107, 31.492 + cos(a) * 0.107, 0.417, 0.096, 0.027, 10);
      }),
    );
  });
  lace(b, -width / 2, cornice + 0.046, 0.212, width, 3.027, 0, 1);
  repeat(35, (i) => {
    const step = width / 35;
    const x = (i - 17) * step;
    b.arch('trim', x, 4.793, 0.29, step * 0.953, 0.393, 0.054, 0.213);
    b.rod('trim', x - step / 2, 4.748, 0.311, 0.079, 0.229, 1.21, 6);
  });
  for (let i = 0; i < 14; i += 1)
    b.box('lead', 0, sill + 0.734 + i * 1.136, -0.607, span, 0.034, 0.039);
  // Return the pierced heads inside the panes. The screen needs a strong
  // silhouette against both sky and backlit glass.
  sides((s) => {
    for (const x of [1.7, 3.4]) {
      b.arch('inside', s * x, 18.88 + (x / 4.4) ** 2, -0.773, 1.623, 1.82, 0.094, 0.152);
    }
    const x = s * 4.25;
    b.rod('trim', x, 15.371, 0.517, 0.071, 0.83, 0.68, 7);
    sides((k) => b.bar('trim', [x + k * 0.829, 11.6, 0.443], [x, 14.36, 0.473], 0.084, 7));
    for (let k = 0; k < 4; k += 1) {
      const a = (tau * k) / 4;
      b.bar(
        'trim',
        [x, 15.417, 0.507],
        [x + 0.276 * sin(a), 15.714, 0.507 + 0.276 * cos(a)],
        0.057,
        6,
        1.51,
      );
    }
  });
}
export function eastGlass(b: Yard) {
  const lower = roseCentre - radius;
  b.put(new CircleGeometry(radius, 80), 'sole', [0, roseCentre, -154.77]);
  b.hoop('inside', 0, roseCentre, -154.6, radius, 0.201, 64);
  b.hoop('inside', 0, roseCentre, -154.52, 1.681, 0.162, 40);
  repeat(12, (i) =>
    b.hoop(
      'inside',
      2.91 * cos((i * PI) / 6),
      roseCentre + 2.91 * sin((i * PI) / 6),
      -154.47,
      0.773,
      0.11,
    ),
  );
  b.box('panes', 0, lower - 1.945, -154.76, 9.98, 3.89, 0.045);
  repeat(11, (i) =>
    b.box('lead', ((i - 5) * span) / 12, lower - 1.944, -154.702, i % 2 ? 0.11 : 0.052, 3.892, 0.064),
  );
  b.box('inside', 0, lower, -154.536, span, 0.16, 0.31);
}

// A lower ring around the high choir. Leave the central opening clear of
// slabs. The three inner windows remain visible from both sides.
export function choirRoof(b: Yard) {
  const inner = 9.6;
  const outer = 19.92;
  const base = 136;
  const ring = grid(1, 1, (u, v) => {
    const r = inner + (outer - inner) * v;
    return [(2 * u - 1) * halfAngle * r, 0, -r];
  });
  const wedge = grid(1, 1, (u, v) => [(u * 2 - 1) * halfAngle * inner * v, 0, -inner * v]);
  for (let i = -2; i <= 2; i += 1) {
    b.at([0, 0, -base], (i * PI) / 4, () => {
      if (Math.abs(i) < 2) {
        b.put(ring, 'stone', [0, 32.12, 0]);
        b.put(wedge, 'stone', [0, 47.27, 0]);
        b.box('stone', 0, 46.51, -inner, 2 * inner * halfAngle, 1.56, 0.82);
        b.at([0, 0, -inner], PI, () => {
          const bay = 2 * inner * halfAngle;
          for (const y of [33.51, 40.55, 44.16, 45.88, 46.43, 47.17])
            b.box('trim', 0, y, 0.47, bay, 0.154, 0.307);
          crown(b, 3.36, 2.17, 0.483, 38.03, 0.12);
          for (const d of [0, 0.19]) {
            b.arch('trim', 0, 38.03, 0.51, 3.38 + d * 2, 2.19 + d, 0.102, 0.28);
            sides((s) => b.rod('trim', s * (1.69 + d), 35.84, 0.49, 0.103, 4.441));
          }
          repeat(3, (j) => {
            const x = (j - 1) * 1.091;
            b.arch('stone', x, 37.08, 0.53, 1.032, 1.02, 0.074, 0.21);
            b.hoop('trim', x, 38.06, 0.536, 0.267, 0.074, 14);
            if (j < 2) b.rod('trim', x + 0.543, 35.39, 0.532, 0.081, 3.536);
          });
          b.hoop('trim', 0, 38.92, 0.53, 0.62, 0.132, 26);
          sides((s) => b.rod('trim', s * (bay * 0.5 - 0.184), 39.58, 0.476, 0.261, 15.12, 1, 8));
          const prev = b.zone;
          b.zone = 'parapet-east';
          rail(b, 0, 47.21, 0.24, bay, 1.2);
          lace(b, -bay / 2, 48.36, 0.29, bay, 1.96, 0, 1);
          b.zone = prev;
        });
      }
      if (i < 2) {
        const edge = (r: number, y: number): Point => [-r * halfAngle, y, -r];
        b.bar('stone', edge(inner, 42.71), edge(outer, 36.79), 0.353, 8);
        b.bar('trim', edge(inner, 43.38), edge(outer, 37.46), 0.147);
        b.bar('stone', edge(inner, 39.66), edge(outer, 33.74), 0.266, 8);
        repeat(12, (j) => {
          const r = inner + ((j + 0.5) * (outer - inner)) / 12;
          b.rod('trim', -r * halfAngle, 41.53 - ((j + 0.5) * 5.92) / 12, -r, 0.084, 3.34, 0.79);
        });
      }
    });
  }
  sides((s) => {
    const segment = (r: number) =>
      grid(1, 1, (u, v) => {
        const x = (r === inner ? 0 : inner) * (1 - u) + r * u;
        return [s * x, 0, -base - halfAngle * x * v];
      });
    b.put(segment(inner), 'stone', [0, 47.27, 0]);
    b.put(segment(outer), 'stone', [0, 32.12, 0]);
    const prev = b.zone;
    b.zone = 'parapet-east';
    b.at([s * inner, 0, -138], (s * PI) / 2, () => {
      rail(b, 0, 47.21, 0.24, 4, 1.2);
      lace(b, -2, 48.36, 0.29, 4, 1.96, 0, 1);
    });
    b.at([s * outer, 0, -140.115], (s * PI) / 2, () => {
      rail(b, 0, galleryTop, 0.12, 8.26, 1.12);
      lace(b, -4.13, galleryTop + 1, 0.29, 8.26, 1.64, 0, 1);
    });
    b.zone = prev;
    b.box('stone', s * inner, 43.83, -138, 0.78, 6.91, 4);
    b.box('stone', s * inner, 35.71, -138, 0.78, 9.51, 4);
    b.box('stone', s * 14.76, 31.73, -121.49, 10.32, 0.78, 29.02);
  });
  b.box('stone', 0, 46.84, -121.38, 19.66, 0.86, 29.9);
}
