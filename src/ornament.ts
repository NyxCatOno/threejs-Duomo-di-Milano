import {
  type Yard,
  type Paint,
  repeat,
  cos,
  sin,
  tau,
  sides,
  coping,
  PI,
  grid,
  vec,
} from './masonry.ts';

export function fleuron(b: Yard, x: number, y: number, z: number, r: number, m: Paint = 'trim') {
  b.rod(m, x, y + r * 0.8, z, r * 0.32, r * 2, 0.28, 6);
  b.bar(m, [x - r * 0.54, y + r, z], [x + r * 0.54, y + r, z], r * 0.18);
  b.rod(m, x, y + r * 1.65, z, r * 0.27, r * 0.62, 0.04);
}
export function pinnacle(
  b: Yard,
  x: number,
  base: number,
  z: number,
  h: number,
  r: number,
  major = false,
) {
  if (h >= 8) b.spires.push(vec([x, base, z]).applyMatrix4(b.frame).toArray());
  // Slender octagonal upper shafts, pierced canopies and carved crocket rows.
  if (h > 8) {
    const n = major ? 8 : 6;
    const pos = (k: number) => base + h * k;
    b.rod('stone', x, pos(0.193), z, r * 0.83, h * 0.386, 0.87, n);
    b.rod('shade', x, pos(0.399), z, r * 0.62, h * 0.214, 0.78, n);
    b.rod('stone', x, pos(0.592), z, r * 0.455, h * 0.224, 0.89, n);
    b.rod('stone', x, pos(0.811), z, r * 0.425, h * 0.264, 0.351, n);
    b.rod('stone', x, pos(0.958), z, r * 0.161, h * 0.084, 1, n);
    [
      [0.015, 0.97],
      [0.19, 0.89],
      [0.246, 0.93],
      [0.398, 0.793],
      [0.498, 0.678],
      [0.681, 0.51],
      [0.803, 0.403],
      [0.951, 0.239],
      [0.985, 0.266],
    ].forEach(([k, w], i) => {
      b.rod(i === 2 ? 'shade' : 'trim', x, pos(k), z, w * r, h * (i === 2 ? 0.024 : 0.012), 1.087, n);
    });
    repeat(n, (j) =>
      b.at([x, base, z], (tau * j) / n, () => {
        b.rod('trim', 0, h * 0.197, r * 0.754, r * 0.111, h * 0.394, 1, 6);
        b.rod('stone', 0, h * 0.442, r * 0.754, r * 0.134, h * 0.132, 0.088, 6);
        b.rod('trim', 0, h * 0.606, r * 0.407, r * 0.072, h * 0.217, 1, 5);
        b.bar('trim', [0, h * 0.689, r * 0.418], [0, h * 0.94, r * 0.151], 0.067 * r, 5, 0.53);
        b.fine(() => {
          b.at([0, 0, 0], PI / n, () => {
            b.arch(
              'trim',
              0,
              0.361 * h,
              0.695 * r,
              r * (major ? 0.477 : 0.627),
              h * 0.065,
              0.072 * r,
              0.134 * r,
            );
            b.arch(
              'trim',
              0,
              0.665 * h,
              0.39 * r,
              r * (major ? 0.24 : 0.331),
              h * 0.049,
              0.037 * r,
              0.091 * r,
            );
            b.rod('stone', 0, 0.433 * h, 0.72 * r, r * 0.09, h * 0.065, 0.08, 5);
          });
          repeat(7, (i) => {
            const k = i / 7;
            const q = h * (0.707 + 0.235 * k);
            const v = r * (0.402 - 0.258 * k);
            b.bar('stone', [0, q, v], [0, q + 0.137, v + 0.171 * r], r * 0.061, 5, 1.51);
          });
          repeat(4, (i) =>
            b.rod('trim', 0, h * (0.265 + i * 0.032), r * 0.761, r * 0.156, h * 0.009, 1.18, 6),
          );
        });
      }),
    );
    return;
  }
  const y = base + h * 0.42;
  b.rod('stone', x, base + h * 0.21, z, r * 0.82, h * 0.42, 0.74);
  b.rod('shade', x, base + h * 0.24, z, r * 0.74, h * 0.18);
  b.rod('stone', x, base + h * 0.69, z, r * 0.68, h * 0.56, 0.05);
  repeat(major ? 8 : 6, (i) => {
    const a = (i * tau) / (major ? 8 : 6);
    const u = cos(a) * r * 0.78,
      v = sin(a) * r * 0.78;
    b.rod('trim', x + u, base + h * 0.195, z + v, r * 0.147, h * 0.39, 1, 5);
    b.rod('trim', x + u, y + h * 0.037, z + v, r * 0.205, h * 0.2, 0.025, 5);
    b.bar('trim', [x + u * 0.89, y, z + v * 0.89], [x, y + h * 0.54, z], 0.074 * r, 5, 0.4);
    b.fine(() =>
      repeat(major ? 9 : 5, (j) => {
        const k = j / (major ? 10 : 6);
        b.rod(
          'stone',
          x + u * (0.85 - k * 0.84),
          y + (0.058 + 0.51 * k) * h,
          z + v * (0.85 - k * 0.84),
          r * 0.132,
          h * 0.025,
          0.35,
          5,
        );
      }),
    );
  });
  [0.02, 0.11, 0.35, 0.4, 0.46, 0.59, 0.765, 0.93].forEach((k, i) => {
    const w = [1, 0.93, 0.9, 1, 0.69, 0.53, 0.345, 0.21][i] * r;
    b.rod(i === 2 ? 'shade' : 'trim', x, base + k * h, z, w, h * 0.014, 1.1);
  });
  fleuron(b, x, base + h * 0.958, z, h * 0.022);
}
export function lace(
  b: Yard,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rise: number,
  sign: number,
) {
  const count = Math.max(2, Math.round(w / 1.42)),
    s = w / count;
  repeat(count, (i) => {
    const u = x + sign * s * (i + 0.5),
      H = h + (rise * (i + 0.5)) / count;
    b.arch('stone', u, y + 0.14, z, s * 0.91, H * 0.55, 0.1, 0.31);
    b.arch('trim', u, y + H * 0.45, z, s * 0.91, H * 0.53, 0.13, 0.4);
    b.hoop('trim', u, y + H * 0.475, z, s * 0.223, 0.078, 14);
    sides((a) => {
      b.bar('trim', [u + a * s * 0.5, y + H * 0.49, z], [u, y + H * 1.15, z], 0.099);
    });
    b.rod('stone', u - s * sign * 0.5, y + H * 0.27, z, 0.104, H * 0.54);
    fleuron(b, u, y + H * 1.12, z, 0.38);
    b.fine(() => {
      repeat(3, (j) =>
        b.hoop(
          'stone',
          u + sin((tau * j) / 3) * s * 0.115,
          y + H * 0.475 + cos((tau * j) / 3) * s * 0.115,
          z,
          s * 0.096,
          0.04,
          9,
        ),
      );
    });
  });
}
// Separate nested openings. All dimensions are clear widths.
export function tracery(
  b: Yard,
  x: number,
  sill: number,
  z: number,
  w: number,
  h: number,
  lanes = 4,
  west = false,
  windowId = 0,
) {
  const top = sill + h - w * 0.78;
  const high = top - sill;
  b.box('glass', x, sill + high / 2, z, w, high, 0.09);
  // Filled crown behind the radial mullions.
  const cap = grid(20, 1, (u, v) => [
    (u - 0.5) * w,
    v * w * 0.78 * Math.sqrt(Math.max(0, (4 - (1 + Math.abs(u * 2 - 1)) ** 2) / 3)),
    0,
  ]);
  b.put(cap, 'glass', [x, top, z]);
  if (west) {
    westLights(b, sill, top, w, z);
    return;
  }
  const step = w / lanes;
  // Iron saddle bars and the deep interior reveal on each side light.
  if (w > 4.7 && w < 5 && lanes === 3) {
    const registers = Math.round(high / 2.43);
    // Positions of the transverse iron armatures in upright reference proofs.
    const seams =
      windowId === 3
        ? [
            ...[187, 287, 387, 488, 590, 694].map((y) => 1 - (2732 * y) / 799 / 4608),
            ...[0, 109, 219, 328, 438].map((y) => ((1 - y / 545) * 1876) / 4608),
          ]
        : windowId === 7
          ? [158, 239, 318, 399, 481, 564, 648, 732, 816, 903].map((y) => 1 - y / 935)
          : windowId === 36
            ? [182, 304, 427, 490, 617].map((y) => (810 - y) / 801)
            : windowId === 15
              ? [181, 247, 318].map(
                  (y) => 1 - ((((y - 18) * 1.32) / (376 + 0.32 * (y - 18))) * 16.33) / h,
                )
              : [];
    for (const t of seams) b.box('lead', x, sill + t * h, z - 0.082, w, 0.047, 0.042);
    if (!windowId)
      repeat(registers * 2 - 1, (i) => {
        const y = sill + (high * (i + 1)) / (registers * 2);
        b.box('lead', x, y, z - 0.082, w, i % 2 ? 0.069 : 0.029, 0.042);
      });
    sides((s) => {
      b.rod('inside', s * (w * 0.5 + 0.09), sill + high / 2, z - 0.984, 0.164, high, 1, 10);
      b.rod('trim', s * (w * 0.5 + 0.079), sill + high / 2, z - 0.491, 0.092, high, 1, 10);
    });
    b.arch('inside', x, top, z - 0.982, w + 0.19, w * 0.79, 0.163, 0.349);
    b.box('inside', x, sill - 0.153, z - 0.742, w + 0.955, 0.268, 1.139);
  }
  repeat(lanes - 1, (i) =>
    b.box('inside', x + (i + 1) * step - w / 2, sill + high * 0.5, z - 0.14, 0.16, high, 0.36),
  );
  if (windowId === 3 || windowId === 7 || windowId === 36) {
    const cy = top + 2.59;
    const radius = windowId === 7 ? 0.86 : 1.1;
    for (const face of [-1, 1]) {
      const plane = z + face * 0.154;
      b.hoop('inside', x, cy, plane, radius, 0.137, 32);
      b.hoop('trim', x, cy, plane + face * 0.073, radius + 0.107, 0.043, 32);
      for (let j = -1; j <= 1; j += 1) {
        const head = top + (j === 0 ? -0.19 : 0.18);
        const cx = x + j * step;
        b.arch('inside', cx, head, plane, step * 0.95, 1.04, 0.083, 0.23);
        b.hoop('trim', cx, head + 0.76, plane, 0.305, 0.052, 18);
        if (j)
          b.box(
            'trim',
            x + j * step * 0.5,
            sill + high * 0.5,
            plane + face * 0.079,
            0.094,
            high,
            0.128,
          );
      }
    }
    return;
  }
  b.hoop('inside', x, top + w * 0.49, z - 0.18, w * 0.21, 0.24);
  repeat(12, (i) => {
    const a = (tau * i) / 12;
    b.hoop(
      'inside',
      x + cos(a) * w * 0.139,
      top + w * 0.49 + sin(a) * w * 0.139,
      z - 0.18,
      w * 0.067,
      0.082,
    );
  });
  repeat(lanes, (i) =>
    b.arch(
      'inside',
      x - w * 0.5 + (i + 0.5) * step,
      top - step * 0.33,
      z - 0.16,
      step * 0.91,
      step * 0.96,
      w * 0.018,
      0.33,
    ),
  );
  repeat(lanes, (i) => {
    const a = x - w / 2 + step * (i + 0.5);
    if (i > 0) b.box('trim', a - step / 2, sill + high / 2, z + 0.07, w * 0.021, high, 0.21);
    b.arch('trim', a, top - step * 0.33, z + 0.1, step * 0.91, step * 0.96, w * 0.018, 0.21);
    b.hoop('stone', a, top + step * 0.23, z + 0.14, step * 0.18, 0.06, 14);
    if (i % 2 === 0 && i + 1 < lanes)
      b.arch(
        'stone',
        a + step * 0.5,
        top - step * 0.15,
        z + 0.085,
        step * 1.9,
        step * 1.36,
        w * 0.024,
        0.23,
      );
  });
  const r = w * 0.21;
  b.hoop('trim', x, top + w * 0.49, z + 0.12, r, 0.13);
  repeat(8, (i) => {
    const a = (tau * i) / 8;
    b.hoop(
      'trim',
      x + cos(a) * r * 0.67,
      top + w * 0.49 + sin(a) * r * 0.67,
      z + 0.14,
      r * 0.28,
      0.052,
      14,
    );
  });
  repeat(Math.floor(high / 0.84), (i) =>
    b.box('lead', x, sill + 0.8 * (i + 1), z + 0.056, w, 0.043, 0.06),
  );
  repeat(4, (i) => {
    const u = w / 2 + i * 0.15;
    b.arch(i === 1 ? 'shade' : 'trim', x, top, z + 0.15 * i, u * 2, u * 1.56, 0.15, 0.48);
    sides((s) =>
      b.box(
        i === 1 ? 'shade' : 'stone',
        x + s * (u + 0.075),
        sill + high / 2,
        z + 0.15 * i,
        0.15,
        high,
        0.5,
      ),
    );
  });
  coping(b, x, sill - 0.43, z + 0.28, w + 1.3, 0.54);
}

// The three western windows have three lights, steep gables and a rotating
// five-lobed wheel. Ratios read on the CC0 frontal study, not a measured detail.
function westLights(b: Yard, sill: number, top: number, w: number, z: number) {
  const step = w / 3,
    r = w * 0.371,
    hub = top + w * 0.012;
  const y = hub - r - 0.61 * step;
  const low = sill + (y - sill) * 0.366;
  for (const i of [-1, 0, 1]) {
    const x = i * step;
    if (i < 1) {
      const base = x + 0.5 * step;
      b.box('trim', base, (sill + y) / 2, z + 0.094, w * 0.02, y - sill, 0.334);
      b.rod('stone', base, (sill + y) / 2, z + 0.239, w * 0.012, y - sill, 1, 8);
    }
    b.arch('trim', x, y, z + 0.137, step * 0.94, step * (i === 0 ? 0.58 : 0.83), 0.068, 0.21);
    b.arch('stone', x, low, z + 0.174, step * 0.95, step * 0.69, 0.066, 0.245);
    const crest = low + step * 1.42;
    sides((s) => {
      const start = x + s * step * 0.487;
      b.bar('trim', [start, low, z + 0.228], [x, crest, z + 0.228], w * 0.015);
      repeat(6, (k) => {
        const u = (k + 0.65) / 6;
        const a = start * (1 - u) + x * u;
        const v = low + step * 1.42 * u;
        b.bar(
          'stone',
          [a, v, z + 0.238],
          [a + s * step * 0.081, v + step * 0.134, z + 0.241],
          0.048,
          6,
          0.54,
        );
      });
    });
    fleuron(b, x, crest - 0.024, z + 0.224, 0.185 * step);
    repeat(4, (i) => {
      const angle = (tau * i) / 4;
      b.hoop(
        'trim',
        x + cos(angle) * step * 0.131,
        y + step * 0.307 + sin(angle) * step * 0.131,
        z + 0.145,
        0.106 * step,
        0.039,
        12,
      );
    });
  }
  b.hoop('stone', 0, hub, z + 0.196, r, 0.113, 44);
  b.hoop('trim', 0, hub, z + 0.203, r * 0.236, 0.076, 24);
  repeat(5, (i) => {
    const a = (tau * i) / 5;
    b.hoop('trim', r * 0.424 * cos(a), hub + r * 0.424 * sin(a), z + 0.179, r * 0.184, 0.054, 18);
    for (let k = 0; k < 14; k += 1) {
      const end = (t: number): [number, number, number] => {
        const s = a - 0.62 - t * 1.58;
        const d = r * (0.239 + 0.75 * t ** 1.49);
        return [cos(s) * d, hub + sin(s) * d, z + 0.216];
      };
      b.bar('trim', end(k / 14), end((k + 1) / 14), w * 0.0096, 7);
    }
  });
  for (let i = 0; i < 5; i += 1) {
    const u = w / 2 + i * 0.153;
    const m = i === 1 || i === 3 ? 'shade' : 'stone';
    b.arch(m, 0, top, z + i * 0.19, 2 * u, u * 1.56, 0.154, 0.617);
    sides((s) => b.box(m, s * (u + 0.076), (sill + top) / 2, z + i * 0.19, 0.156, top - sill, 0.612));
  }
  repeat(Math.floor((top - sill) / 0.663), (i) =>
    b.box('lead', 0, sill + (i + 1) * 0.663, z + 0.067, w, 0.024, 0.04),
  );
  coping(b, 0, sill - 0.49, z + 0.694, w + 2.48, 1.117);
  sides((s) => {
    for (const x of [0.388, 0.524]) {
      b.box('shade', s * w * x, sill - 0.918, z + 0.762, 0.377, 0.765, 0.734);
      b.rod('trim', s * w * x, sill - 0.839, z + 1.163, 0.185, 0.555, 1.42);
    }
  });
}

export function relief(b: Yard, data: Uint8ClampedArray) {
  b.zone = 'relief';
  const sculpt = grid(68, 30, (u, v) => {
    const lift = data[(Math.floor((1 - v) * 159) * 384 + Math.floor(u * 383)) * 4] / 255;
    return [(u - 0.5) * 4.84, v * 2.1, lift * 0.147];
  });
  b.put(sculpt, 'lunette', [0, 9.54, 1.46]);
  b.zone = 'west';
}
export function canopy(b: Yard, x: number, y: number, z: number, w: number) {
  b.rod('shade', x, y, z, w * 0.57, w * 0.23, 1.15);
  b.rod('trim', x, y + w * 0.25, z, w * 0.69, w * 0.34, 0.82);
  repeat(5, (i) => {
    const a = (PI * i) / 4;
    b.rod(
      'trim',
      x + cos(a) * w * 0.52,
      y + w * 0.78,
      z + sin(a) * w * 0.52,
      w * 0.13,
      w * 1.34,
      0.04,
      5,
    );
  });
  b.rod('stone', x, y + w, z, w * 0.52, w * 1.45, 0.07);
  fleuron(b, x, y + w * 1.63, z, 0.24 * w);
}
