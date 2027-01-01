import { gable } from './terrace.ts';
import { type Yard, type Paint, PI, repeat, sides, coping, rail, grid } from './masonry.ts';
import { brackets, leafScale, pedestal } from './carvings.ts';
import { Vector3 } from 'three/webgpu';
import { archivolt, hood, jambs } from './portal.ts';
import { canopy, pinnacle, tracery, lace, relief, fleuron } from './ornament.ts';

function door(b: Yard, w: number, h: number, center: boolean, index: number) {
  const rim = center ? 1 : 0.75;
  sides((s) => {
    if (!center)
      b.at([(s * w) / 2, 0, 0.12], 0, () => {
        const size = w / 2,
          x = (-s * size) / 2;
        b.box('bronze', x, h / 2, 0, size, h, 0.23);
        repeat(2, (i) =>
          repeat(5, (j) => {
            const a = x + (i - 0.5) * size * 0.46,
              v = (h * (j + 0.5)) / 5;
            b.box('lead', a, v, 0.124, size * 0.406, h * 0.165, 0.08);
            b.box('bronze', a, v, 0.187, size * 0.35, h * 0.144, 0.09);
            b.hoop('bronze', a, v, 0.26, size * 0.146, 0.115);
            b.fine(() =>
              repeat(8, (k) => {
                const t = (k * PI) / 4 + index;
                b.ball(
                  'bronze',
                  a + Math.cos(t) * size * 0.12,
                  v + Math.sin(t) * size * 0.12,
                  0.247,
                  0.051,
                  0.083,
                  0.037,
                );
              }),
            );
          }),
        );
        repeat(6, (i) => b.box('bronze', x, (h * i) / 5, 0.23, size, 0.111, 0.15));
        b.bar('gold', [x - s * 0.28, h * 0.26, 0.35], [x - s * 0.28, h * 0.38, 0.35], 0.05);
      });
    repeat(4, (i) =>
      b.box(
        i === 1 ? 'shade' : 'trim',
        s * (w / 2 + 0.09 + i * 0.14),
        h * 0.5,
        0.63 + i * 0.14,
        0.185,
        h + 0.18,
        0.87,
      ),
    );
    if (center) return;
    b.box('stone', s * (w / 2 + rim), h * 0.57, 0.87, 0.7, h * 1.14, 1.33);
    b.rod('trim', s * (w / 2 + rim), h * 0.55, 1.53, 0.31, h * 1.1, 1, 16);
    [0, 0.32, h - 0.36, h, h + 0.64].forEach((v) => coping(b, s * (w / 2 + rim), v, 1.29, 0.84, 0.97));
  });
  coping(b, 0, h, 1, w + 1, 1.03);
  const p = w + 2 * rim + 1;
  if (center) hood(b);
  else
    repeat(4, (i) =>
      b.arch(
        i === 2 ? 'shade' : 'trim',
        0,
        h + 1.08,
        1.17 + i * 0.18,
        p + i * 0.21,
        p * 0.204 + i * 0.135,
        0.136,
        0.66,
        false,
      ),
    );
  if (center) {
    jambs(b);
    b.box('shade', 0, 10.58, 1.24, 5.23, 2.51, 0.43);
    [0, 1].forEach((i) => {
      b.box('trim', 0, 9.43 + i * 2.28, 1.64, 5.78, 0.21, 0.63);
    });
    sides((s) => b.box('trim', s * 2.504, 10.58, 1.621, 0.19, 2.41, 0.37));
    sides((s) => {
      b.box('stone', s * 2.74, 10.48, 1.64, 0.36, 2.62, 0.59);
      for (const v of [2.662, 2.757, 2.833]) {
        b.box('trim', s * v, 4.104, 1.22, 0.079, 8.212, 0.194);
      }
    });
  }
  b.box('shade', 0, h + 0.99, 1.02, w + 0.42, 1.39, 0.64);
  if (!center) {
    for (const y of [6, 7.26]) b.box('trim', 0, y, 1.32, 4.03, 0.098, 0.322);
    sides((s) => b.box('trim', s * 1.94, 6.63, 1.36, 0.136, 1.27, 0.34));
  }
}
function wall(b: Yard, span: number, low: number, top: number, gap: number, material: Paint = 'stone') {
  sides((s) =>
    b.box(material, (s * (span + gap)) / 4, (low + top) / 2, -0.55, (span - gap) / 2, top - low, 2.13),
  );
}
export function crown(
  b: Yard,
  w: number,
  h: number,
  z: number,
  spring: number,
  d: number,
  point = true,
) {
  const key = (u: number) =>
    point ? Math.sqrt(Math.max(0, (4 - (1 + u) ** 2) / 3)) : Math.sqrt(Math.max(0, 1 - u * u));
  const crownGeo = grid(28, 1, (u, v) => [
    (u - 0.5) * w,
    h * (v + (1 - v) * key(Math.abs(2 * u - 1))),
    0,
  ]);
  [z, z - d].forEach((v) => b.put(crownGeo, 'stone', [0, spring, v]));
}
function bay(b: Yard, j: number, side: number, pixels?: Uint8ClampedArray) {
  const center = j === 0,
    x = [0, 15.4, 25.18][j] * side;
  const w = center ? 5.26 : 3.39,
    h = center ? 8.64 : 5.52;
  const bottom = center ? 15.93 : 10.6,
    lh = center ? 7.34 : 5.55;
  const span = [13.2, 8.8, 8.38][j];
  const top = [42.5, 32.55, 23.7][j];
  const gw = center ? 4.46 : 2.97;
  b.at([x, 0, 0], 0, () => {
    const lintel = center ? h * leafScale[1] : h;
    wall(b, span, 0, lintel, center ? w * leafScale[0] : w);
    wall(b, span, lintel, bottom, 0);
    if (center) {
      b.at([0, 0, 0], 0, () => {
        b.frame.scale(new Vector3(...leafScale, 1));
        door(b, w, h, true, 0);
        relief(b, pixels!);
      });
      archivolt(b);
      b.rod('shade', 0, 11.227, 2.084, 0.291, 0.937, 1.343, 8);
      b.box('stone', 0, 15.377, 1.47, 7.512, 0.194, 1.594);
      b.box('trim', 0, 15.513, 1.497, 7.646, 0.115, 1.662);
      brackets.forEach((a) => {
        b.box('stone', a, 14.81, 1.186, 0.817, 0.94, 1.334);
        for (const v of [14.31, 15.27]) b.box('trim', a, v, 1.265, 0.936, 0.126, 1.534);
        repeat(6, (i) => b.box('trim', a + (i - 2.5) * 0.131, 14.224, 1.498, 0.093, 0.09, 0.79));
      });
      b.box('stone', 0, 15.34, 1, 7.52, 0.24, 1.77);
      sides((s) => {
        b.box('trim', s * pedestal, 16.204, 1.489, 1.05, 0.32, 1.581);
        b.box('stone', s * pedestal, 15.804, 1.487, 0.968, 0.68, 1.547);
      });
    } else {
      door(b, w, h, false, j * side);
      b.box('shade', 0, 16.85, 1.008, 1.95, 1.32, 0.911);
      sides((s) => {
        b.box('trim', s * 0.98, 16.88, 1.46, 0.16, 1.42, 0.246);
        b.hoop('stone', s * 1.245, 16.593, 1.38, 0.216, 0.126, 18);
      });
      b.box('trim', 0, 16.212, 1.31, 2.95, 0.121, 0.562);
    }
    wall(b, span, bottom, bottom + lh, gw);
    b.box('glass', 0, bottom + lh * 0.5, 0.18, gw, lh, 0.095);
    const spring = bottom + lh - gw / 2;
    crown(b, gw, gw / 2, 0.54, spring, 2.14, false);
    b.arch('trim', 0, spring, 0.76, gw, gw / 2, 0.19, 0.61, false);
    repeat(7, (i) => b.box('lead', 0, bottom + (i * lh) / 7, 0.26, gw, 0.042, 0.092));
    repeat(5, (i) => b.box('lead', ((i - 2) * gw) / 5, bottom + lh / 2, 0.26, 0.044, lh, 0.1));
    coping(b, 0, bottom - 0.66, 1, gw + 2.16, 1.24);
    if (center) {
      // Closely spaced turned balusters between the two solid plinths.
      repeat(14, (i) => {
        const a = (i - 6.5) * 0.313;
        b.rod('stone', a, 15.881, 2.014, 0.064, 0.744, 1.172, 10);
        b.rod('trim', a, 15.806, 2.014, 0.097, 0.192, 0.601, 10);
        for (const y of [15.637, 15.919, 16.156]) b.rod('trim', a, y, 2.014, 0.089, 0.059, 1, 10);
      });
      b.box('shade', 0, 16.208, 1.978, 5.1, 0.114, 0.492);
      b.box('trim', 0, 16.307, 1.997, 5.1, 0.087, 0.522);
      b.box('shade', 0, 13.85, 0.607, 4.722, 1.068, 0.203);
      b.box('stone', 0, 13.85, 0.729, 4.523, 0.86, 0.095);
      // Flattened rosettes and fluted returns beside the round-headed opening.
      sides((s) => {
        for (const i of [0, 1, 2, 3, 4]) {
          b.rod('stone', s * (2.982 + 0.103 * i), 19.552, 1.248, 0.059, 6.73, 1, 9);
        }
        b.hoop('trim', s * 1.887, 22.593, 1.373, 0.246, 0.056, 16);
        repeat(8, (i) =>
          b.ball(
            'stone',
            s * 1.887 + 0.132 * Math.sin((i * PI) / 4),
            22.593 + 0.132 * Math.cos((i * PI) / 4),
            1.38,
            0.06,
          ),
        );
        b.box('shade', s * 2.611, 24.546, 1.296, 0.771, 2.919, 1.134);
        repeat(2, (i) =>
          b.box('trim', s * 2.623, 25.522 + i * 0.194, 1.447, 0.929 + i * 0.184, 0.179, 1.052),
        );
        b.rod('stone', s * 2.643, 24.744, 1.822, 0.304, 1.32, 1.237, 10);
        b.hoop('trim', s * 2.636, 24.071, 2.05, 0.228, 0.1, 16);
        repeat(4, (i) =>
          b.box(
            i % 2 ? 'stone' : 'shade',
            s * (1.63 + i * 0.31),
            24.966 - i * 0.079,
            1.252,
            0.356,
            2.2 - i * 0.118,
            0.572,
          ),
        );
      });
      for (const i of [0, 1, 2]) {
        b.arch(
          i === 1 ? 'shade' : 'trim',
          0,
          spring,
          1.104 + i * 0.098,
          gw + 0.307 + i * 0.162,
          gw / 2 + 0.15 + i * 0.081,
          0.094,
          0.284,
          false,
        );
      }
    } else rail(b, 0, bottom - 0.14, 1.58, gw + 0.56, 0.9);
    sides((s) => {
      repeat(3, (i) =>
        b.box(
          i === 1 ? 'shade' : 'trim',
          s * (gw * 0.5 + 0.11 + i * 0.19),
          bottom + lh / 2 + 0.1,
          0.67 + i * 0.141,
          0.23,
          lh + 0.24,
          0.66,
        ),
      );
      b.box('stone', s * (gw * 0.5 + 0.98), bottom + lh / 2 + 0.3, 0.86, 0.59, lh + 0.84, 0.75);
      coping(b, s * (gw * 0.5 + 0.95), bottom + lh, 1.07, 0.8, 0.97);
      repeat(3, (i) =>
        b.box(
          i === 1 ? 'shade' : 'trim',
          s * (gw + 3) * 0.25,
          bottom + lh + (center ? 3.106 : 1.06) + i * 0.185,
          1.16 + i * 0.15,
          (gw + 3) * 0.55,
          0.165,
          0.98,
          -s * 0.348,
        ),
      );
    });
    // Projecting pediment beds and the small teeth below each sloping cornice.
    const half = (gw + 3) * 0.517;
    const rise = half * 0.36;
    const bed = bottom + lh + (center ? -0.32 : 0.47);
    b.box('shade', 0, bed, 1.117, half * 2, 0.29, 1.27);
    b.box('trim', 0, bed + 0.22, 1.276, half * 2 + 0.15, 0.174, 1.38);
    b.fine(() => {
      repeat(25, (i) => b.box('stone', ((i - 12) * half) / 13, bed - 0.23, 1.65, 0.117, 0.218, 0.36));
      sides((s) =>
        repeat(13, (i) => {
          const u = (i + 0.51) / 13;
          b.box(
            'trim',
            s * u * half,
            bed + (center ? 2.786 : 0.32) + (1 - u) * rise,
            1.686,
            0.126,
            0.193,
            0.328,
            -s * 0.348,
          );
        }),
      );
    });
    if (!center) {
      b.hoop('stone', 0, bed + 0.62, 1.5, 0.293, 0.116, 16);
      sides((s) =>
        b.bar('shade', [s * 0.45, bed + 0.64, 1.48], [s * 1.5, bed + 0.395, 1.51], 0.133, 8, 0.61),
      );
    }
    if (center) {
      // Recess the triangular field behind both sloping cornices.
      b.put(
        grid(36, 1, (u, v) => [
          (u - 0.5) * 6.63,
          24.536 + v * (0.614 + 1.202 * (1 - Math.abs(u * 2 - 1))),
          1.621,
        ]),
        'shade',
        [0, 0, 0],
      );
      sides((s) => {
        b.box('shade', s * 1.239, 25.509, 1.197, 2.97, 1.066, 0.812, -s * 0.351);
        b.box('trim', s * 0.709, 24.923, 1.579, 1.56, 0.186, 0.547, -s * 0.349);
        b.bar('stone', [s * 1.429, 24.862, 1.767], [s * 1.847, 23.607, 1.774], 0.165, 10, 1.34);
        b.hoop('trim', s * 1.843, 23.567, 1.996, 0.189, 0.103);
        b.box('stone', s * 3.04, 25.608, 1.247, 1.549, 0.298, 1.451);
        b.box('shade', s * 3.04, 25.843, 1.372, 1.663, 0.213, 1.517);
      });
      b.box('text', 0, 23.951, 1.536, 2.44, 1.22, 0.61);
      b.box('shade', 0, 24.071, 1, 4.62, 1.951, 0.734);
      for (const y of [23.29, 24.62]) b.box('trim', 0, y, 1.69, 2.73, 0.15, 0.441);
      sides((s) => {
        b.box('trim', s * 1.32, 23.95, 1.69, 0.145, 1.44, 0.45);
        b.bar('stone', [s * 1.343, 24.798, 1.45], [s * 1.957, 23.49, 1.45], 0.185, 12, 1.354);
        b.hoop('trim', s * 1.924, 23.497, 1.71, 0.232, 0.136);
      });
    }
    const base = center ? 29.3 : 20,
      ww = center ? 4.38 : 3.55;
    if (j !== 2) {
      const wh = center ? 10.63 : 8.08;
      wall(b, span, bottom + lh, base, 0);
      wall(b, span, base, base + wh, ww);
      crown(b, ww, ww * 0.78, 0.49, base + wh - ww * 0.78, 2.1);
      tracery(b, 0, base, 0.02, ww, wh, 3, true);
      sides((k) => {
        const u = k * (center ? 2.64 : 2.09);
        const v = center ? 31.12 : 21.47;
        b.box('shade', u, v, 0.937, 0.823, 1.89, 0.311);
        b.rod('stone', u, v - 1.031, 1.092, 0.39, 0.188, 1.19, 8);
        b.rod('trim', u, v - 1.198, 1.081, 0.176, 0.191, 2.13, 8);
        b.arch('stone', u, v + 0.735, 1.16, 0.894, 0.657, 0.099, 0.236);
      });
      wall(b, span, base + wh, top, 0);
    } else wall(b, span, bottom + lh, top, 0);
    coping(b, 0, top, 0.13, span, 2.28);
    rail(b, 0, top + 0.45, 1.16, span, 0.84);
    repeat(Math.floor(span / 0.77), (i) => {
      const a = (i + 0.5) * 0.77 - span / 2;
      b.rod('stone', a, top - 0.51, 1.05, 0.225, 1, 1.34, 6);
      b.rod('shade', a, top - 1.02, 1.05, 0.05, 0.53, 3.7, 6);
    });
    if (center) {
      // The perforated crest rises above the ridge and is visible from both sides.
      b.box('stone', 0, 44.56, -0.11, span, 3.6, 1.76);
      sides((s) => lace(b, 0, 46.37, 0.49, span / 2, 5.58, -4.11, s));
      repeat(9, (i) => {
        const x = (i - 4) * 1.439;
        b.arch('trim', x, 43.84, 1, 1.21, 1.82, 0.116, 0.44);
        b.hoop('trim', x, 44.59, 1.02, 0.451, 0.093);
        b.rod('trim', x - 0.716, 44.83, 1.15, 0.076, 2.94);
        b.rod('shade', x - 0.716, 45.79, 1.17, 0.149, 0.33, 1.19);
        b.arch('stone', x, 46.25, 0.49, 1.24, 1.1, 0.14, 0.46);
      });
      gable(b);
      fleuron(b, 0, 52.5, 0.49, 0.712);
      repeat(9, (i) => {
        const x = (i - 4) * 1.43;
        const y = 52.22 - Math.abs(i - 4) * 0.893;
        b.rod('trim', x, y + 0.234, 0.51, 0.107, 1.448, 0.641, 6);
        b.bar('stone', [x - 0.311, y + 0.61, 0.51], [x + 0.311, y + 0.61, 0.51], 0.111, 6);
        repeat(3, (j) => b.rod('trim', x, y + 0.146 + j * 0.272, 0.51, 0.174, 0.109, 1.246, 6));
      });
    } else lace(b, (-side * span) / 2, top + 1.23, 1, span, 7.05, -5.36, side);
  });
}
function buttress(b: Yard, x: number, w: number, top: number, spire: number, dual: boolean) {
  b.at([x, 0, 0], 0, () => {
    b.box('stone', 0, top * 0.5, 0.12, w, top, 4.26);
    b.box('shade', 0, 1.63, 0.6, w + 0.54, 3.26, 4.94);
    b.box('stone', 0, 1.83, 3.04, w - 0.25, 1.82, 0.22);
    repeat(dual ? 2 : 1, (i) => {
      const u = dual ? (i - 0.5) * w * 0.46 : 0;
      const size = dual ? w * 0.415 : w * 0.79;
      if (Math.abs(x) < 10) {
        b.box('shade', u, 4.355, 2.778, 1.788, 1.198, 0.635);
        sides((s) => {
          b.box('trim', u, 4.355 + s * 0.611, 2.952, 1.89, 0.1, 0.481);
          b.box('trim', u + s * 0.856, 4.355, 2.982, 0.1, 1.225, 0.38);
        });
        repeat(3, (k) => {
          const a = u + (k - 1) * 0.649;
          b.arch('trim', a, 2.692, 3.182, 0.582, 0.301, 0.072, 0.354, false);
          b.rod('stone', a - 0.32, 2.66, 3.2, 0.078, 0.232, 1.44);
        });
      }
      if (Math.abs(x) < 10)
        for (const y of [24.58, 35.136]) {
          b.box('shade', u, y, 2.498, 1.011, 2.323, 0.581);
          b.rod('stone', u, y - 1.246, 2.786, 0.522, 0.192, 1.087, 8);
          b.rod('trim', u, y - 1.469, 2.785, 0.224, 0.264, 2.22, 8);
          b.arch('trim', u, y + 0.982, 2.751, 1.064, 0.914, 0.152, 0.438);
          sides((a) =>
            b.bar('stone', [u + a * 0.581, y + 1.03, 2.799], [u, y + 2.123, 2.799], 0.092, 6),
          );
          fleuron(b, u, y + 2.063, 2.794, 0.205);
        }
      b.box('shade', u, 1.78, 3.172, size, 1.49, 0.118);
      b.box('stone', u, 1.78, 3.248, size - 0.184, 1.31, 0.071);
      sides((s) => {
        b.box('trim', u + (s * (size - 0.044)) / 2, 1.78, 3.322, 0.081, 1.61, 0.162);
        b.box('trim', u, 1.78 + s * 0.749, 3.314, size, 0.105, 0.167);
      });
    });
    if (Math.abs(x) > 26) {
      const s = Math.sign(x);
      b.at([(s * w) / 2, 0, 0.064], (s * PI) / 2, () => {
        [0, 5.82, 14.9, 22.9].forEach((h) => coping(b, 0, h, 0, 4.35, 0.46));
        repeat(4, (i) => {
          const v = (i - 1.5) * 1.04;
          b.rod('trim', v, 13.96, 0.141, 0.158, 21.56, 1, 8);
          [6.48, 15.49].forEach((h) => {
            b.arch('stone', v, h + 2.57, 0.26, 0.86, 2.82, 0.117, 0.323);
            canopy(b, v, h + 1.52, 0.28, 0.71);
          });
        });
      });
    }
    [0, 0.42, 3.04, 3.51, top - 1.15, top].forEach((y) =>
      coping(b, 0, y, 0.65, w + 0.38, y > 4 ? 3.78 : 5.16),
    );
    const n = dual ? 5 : 3;
    repeat(n, (i) => {
      const u = (i / (n - 1) - 0.5) * (w - 0.55);
      b.fine(() =>
        repeat(Math.floor(top / 0.38), (j) => {
          const y = j * 0.38;
          b.bar('trim', [u - 0.115, y, 2.89], [u + 0.115, y + 0.21, 2.89], 0.069, 5);
          b.bar('stone', [u + 0.115, y + 0.21, 2.89], [u - 0.115, y + 0.38, 2.89], 0.067, 5);
        }),
      );
      b.box('shade', u, top * 0.5, 2.3, 0.56, top, 0.69);
      b.rod('trim', u, top * 0.5, 2.72, 0.19, top, 1, 7);
      if (i > 0)
        repeat(Math.floor((top - 2) / 9.18), (j) => {
          b.arch(
            'trim',
            u - (0.5 * (w - 0.55)) / (n - 1),
            4.04 + 9.18 * j,
            2.886,
            ((w - 0.55) / (n - 1)) * 0.891,
            2.253,
            0.093,
            0.243,
          );
        });
      b.fine(() =>
        repeat(2, (k) => b.rod('stone', u + (k - 0.5) * 0.45, top * 0.5, 2.59, 0.071, top, 1, 6)),
      );
      for (let y = 5; y < top - 2.1; y += 9.18) {
        b.rod('trim', u, y, 2.92, 0.35, 0.43, 1.33);
        b.rod('stone', u, y - 0.37, 2.92, 0.125, 0.53, 2.8);
        canopy(b, u, y + 2.41, 2.97, 0.81);
        if (y + 6 < top) {
          b.arch('stone', u, y + 4.65, 2.82, 0.55, 1.17, 0.088, 0.24);
          b.box('shade', u, y + 5.02, 2.718, 0.43, 1.34, 0.11);
        }
      }
      repeat(5, (k) => b.rod('trim', u, (top * (k + 1)) / 6, 2.74, 0.259, 0.14));
    });
    repeat(dual ? 2 : 1, (i) => {
      const u = dual ? (i - 0.5) * w * 0.53 : 0;
      b.box('stone', u, top + 1.27, 0.5, w * (dual ? 0.45 : 0.93), 2.61, 3.11);
      b.arch('trim', u, top + 0.38, 2.26, w * (dual ? 0.38 : 0.68), 2.65, 0.19, 0.58);

      sides((s) => pinnacle(b, u + s * 1.01, top + 0.2, 2.12, 4.99, 0.32));
    });
  });
}
export function west(b: Yard, pixels: Uint8ClampedArray) {
  b.zone = 'west';
  bay(b, 0, 0, pixels);
  sides((s) => {
    bay(b, 1, s);
    bay(b, 2, s);
    buttress(b, s * 9.11, 5.28, 43.16, 12.81, true);
    buttress(b, s * 20.44, 3.35, 33.2, 14.3, false);
    buttress(b, s * 30.76, 5.36, 24.8, 16.27, true);
    repeat(6, (i) => fleuron(b, s * (i + 1), 42.86, 1.44, 0.35));
  });
  repeat(6, (i) => b.box('stone', 0, -0.075 - i * 0.15, 2.3 + i * 0.57, 68 + i * 0.6, 0.15, 5.31));
}
