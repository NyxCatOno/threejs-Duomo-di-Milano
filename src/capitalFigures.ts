import * as T from 'three/webgpu';
import { type Point, tau, PI, sin, cos, repeat, sides } from './masonry.ts';
import type { capitalHeads } from './stonePortrait.ts';

type Ring = [number, number, number, number?, number?, number?];
type Portrait = ReturnType<typeof capitalHeads>;
// The three-quarter view in Columns.jpg, the sanctuary pair and the aisle
// photographs show standing, seated and gathered poses under projecting canopies.
// Treat the remaining postures as studies. Preserve the physical slot as the key.
export function design(serial: number) {
  const seed = (serial * 137) % 419;
  const side = seed % 2 ? 1 : -1;
  const gestures = [Math.floor(seed / 7) % 7, (seed + Math.floor(seed / 13)) % 7];
  const facing = (((seed * 17) % 29) - 14) * 0.042;
  return {
    serial,
    seed,
    side,
    gestures,
    facing,
    headdress: Math.floor(seed / 23) % 6,
    folds: 5 + (seed % 4),
  };
}
export function carvedFigure(serial: number, head?: Portrait, close = false) {
  const { seed, side, gestures, facing, headdress, folds } = design(serial);
  const p: number[] = [],
    uv: number[] = [],
    idx: number[] = [],
    shade: number[] = [];
  const height = 0.954 + (0.058 * ((seed * 53) % 101)) / 101;
  const shift = 0.057 * sin(seed * 1.35);
  const offset = 0.042 * cos(seed * 1.932);
  const drape = seed % 11 === 1;
  const book = seed % 5 === 2;
  const staff = seed % 8 === 0;
  const t = seed * 0.391;
  const point = (x: number, y: number, z: number, tone = 1) => {
    p.push(x * 0.946, 0.952 + y * height * 0.888, z + 0.224);
    uv.push(2.5 + x * 0.63 + z * 0.21, 0.06 + y * 0.31);
    shade.push(tone);
  };
  const band = (start: number, n: number) => {
    repeat(n, (i) => {
      const a = start + i,
        b = start + ((i + 1) % n);
      idx.push(a, b, a + n, b, b + n, a + n);
    });
  };
  const rings = (seq: Ring[], n = 8, flute = false, rotation = 0) => {
    const steps = close && flute ? 3 : 1;
    const strips =
      steps === 1
        ? seq
        : seq.flatMap((ring, r) => {
            if (r === seq.length - 1) return [ring];
            return Array.from(
              { length: steps },
              (_, j) =>
                Array.from({ length: 6 }, (_, k) => {
                  const read = (q: number) =>
                    seq[Math.max(0, Math.min(seq.length - 1, q))][k] ?? Number(k === 5);
                  const u = j / steps;
                  const a = read(r),
                    b = read(r + 1);
                  return (
                    a +
                    (b - a) * u * u * (3 - 2 * u) +
                    0.5 * u * (1 - u) * ((1 - u) * (b - read(r - 1)) - u * (read(r + 2) - a))
                  );
                }) as Ring,
            );
          });
    strips.forEach(([y, rx, rz, x = 0, z = 0, tone = 1], j) => {
      const start = p.length / 3;
      repeat(n, (i) => {
        const a = (tau * i) / n;
        const phase = folds * a + t + 0.72 * sin(y * 3 + a);
        const cut = flute ? 0.104 * cos(phase) + 0.039 * sin(2 * phase) : 0;
        const u = rx * sin(a) * (1 + cut),
          v = rz * cos(a) * (1 + cut);
        const sag = flute ? 0.039 * cos(a + t + y * 1.9) : 0;
        point(
          x + u * cos(rotation) + v * sin(rotation),
          y + sag,
          z + v * cos(rotation) - u * sin(rotation),
          tone * (1 + 1.39 * cut),
        );
      });
      if (j) band(start - n, n);
    });
  };
  const limb = (a: Point, b: Point, wide: number, tip: number, tone = 1, n = 7) => {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const i = new T.Vector3(0, 0, 1);
    if (Math.abs(axis.z) > 0.95) i.set(1, 0, 0);
    const j = new T.Vector3().crossVectors(axis, i).normalize();
    i.crossVectors(j, axis);
    const first = p.length / 3;
    for (const [pos, r] of [
      [a, wide],
      [b, tip],
    ] as const)
      repeat(n, (k) => {
        const u = cos((k * tau) / n) * r,
          v = sin((k * tau) / n) * r;
        point(pos[0] + j.x * u + i.x * v, pos[1] + j.y * u + i.y * v, pos[2] + j.z * u + i.z * v, tone);
      });
    band(first, n);
    repeat(n - 2, (k) =>
      idx.push(first, first + k + 2, first + k + 1, first + n, first + n + k + 1, first + n + k + 2),
    );
  };
  if (close) {
    // Columns.jpg shows a small pointed tabernacle on each exposed face.
    // Follow the faceted plan of the plinth and its common sill height.
    for (const wing of [-1, 0, 1]) {
      const angle = -wing * 0.68;
      const x = wing * 0.376;
      const z = wing === 0 ? 0.27 : 0.136;
      const local = (u: number, v: number, w: number): Point => [
        x + u * cos(angle) - w * sin(angle),
        (v - 0.952) / (height * 0.888),
        z + u * sin(angle) + w * cos(angle),
      ];
      const focus = sin(0.34 * seed + wing * 1.3);
      for (const s of [-1, 1]) {
        const post = s * 0.18;
        limb(local(post, 0.065, 0), local(post, 0.548, 0), 0.028, 0.022, 0.92, 8);
        for (const y of [0.043, 0.48, 0.518])
          limb(local(post, y, 0), local(post, y + 0.033, 0), 0.038, 0.042, 0.85, 8);
        for (const offset of [0, 0.063]) {
          const arch = (q: number) => local(post * (1 - q * q), 0.521 + 0.207 * q + offset, 0.008);
          repeat(5, (k) => limb(arch(k / 5), arch((k + 1) / 5), 0.028, 0.025, 0.98, 7));
        }
        const shoulder = local(0.069 * s, 0.414, 0.014);
        limb(shoulder, local(0.105 * s, 0.284, 0.059), 0.048, 0.034, 0.83, 8);
        limb(
          local(0.105 * s, 0.284, 0.059),
          local(0.007 * s, 0.355 + focus * s * 0.061, 0.098),
          0.035,
          0.024,
          0.95,
          8,
        );
      }
      limb(local(-0.184, 0.063, 0.034), local(0.184, 0.063, 0.034), 0.032, 0.032, 0.85, 8);
      limb(local(0, 0.097, 0), local(0, 0.389, 0.01), 0.102, 0.077, 0.91, 10);
      limb(local(0, 0.375, 0), local(0.012 * focus, 0.458, 0.026), 0.091, 0.042, 0.85, 10);
      const [cx, cy, cz] = local(0.017 * focus, 0.506, 0.043);
      rings(
        Array.from({ length: 7 }, (_, i) => {
          const a = PI * (i / 6 - 0.5);
          return [cy + 0.086 * sin(a), 0.059 * cos(a), 0.061 * cos(a), cx, cz, 0.93];
        }),
        9,
      );
      limb(local(0, 0.716, 0.021), local(0, 0.845, 0.019), 0.049, 0.011, 0.98, 7);
    }
  }
  // Moulded socle. Feet break forward from below the hem.
  rings(
    [
      [-0.23, 0.27, 0.19, 0, 0, 0.45],
      [-0.14, 0.38, 0.26, 0, 0, 0.81],
      [-0.092, 0.34, 0.24],
      [-0.041, 0.384, 0.292],
      [0.014, 0.38, 0.29],
      [0.018, 0.01, 0.01],
    ],
    8,
  );
  sides((s) => {
    const x = 0.135 * s;
    const z = s === side ? 0.228 : 0.137;
    rings(
      [
        [0.01, 0.084, 0.163, x, z, 0.58],
        [0.064, 0.082, 0.155, x, z],
        [0.124, 0.063, 0.079, x, z - 0.051],
        [0.416, 0.091, 0.09, x, z - 0.083],
      ],
      7,
    );
  });
  const skirt = 0.091 + 0.071 * (seed % 4);
  const chest = 1.69 + 0.051 * cos(t);
  const width = 0.285 + 0.027 * sin(t * 3);
  rings(
    [
      [skirt, 0.29, 0.189, 0, 0.032, 0.64],
      [skirt + 0.075, 0.319, 0.209, 0, 0.031],
      [0.558, 0.271, 0.195, offset, drape ? 0.157 : 0.035],
      [0.747, 0.278, 0.208, offset, drape ? 0.164 : 0.055],
      [1.021, 0.292, 0.231, shift, 0.016],
      [1.201, 0.255, 0.2, shift, 0.019, 0.76],
      [1.329, 0.244, 0.197, shift, 0.018],
      [1.539, 0.269, 0.223, shift, 0.021],
      [chest, width, 0.189, shift, 0.009],
      [1.789, 0.131, 0.113, shift, 0.024, 0.65],
      [1.912, 0.114, 0.118, shift, 0.027],
    ],
    close ? 54 : 24,
    true,
  );
  if (seed % 3 !== 0)
    rings(
      [
        [1.263, 0.256, 0.226, shift, 0.013, 0.71],
        [1.32, 0.266, 0.226, shift, 0.013, 0.96],
      ],
      16,
    );
  // A heavy mantle falls from one shoulder, asymmetrical at the hip.
  const lead: Point = [shift + 0.233 * side, chest + 0.038, 0.062];
  const knot: Point = [-0.098 * side, 1.275, 0.236];
  limb(lead, knot, 0.106, 0.057, 0.95, 9);
  limb(knot, [-side * 0.226, skirt + 0.185, 0.166], 0.058, 0.094, 0.81);

  sides((s) => {
    const role = gestures[s === side ? 0 : 1];
    const elbow: Point = [0.345 * s + shift, 1.19 + 0.091 * sin(t + s), 0.094 + 0.061 * cos(t - s)];
    const hands: Point[] = [
      [s * 0.277, 0.86, 0.2],
      [s * 0.032, 1.486, 0.255],
      [s * 0.148, 1.239, 0.311],
      [s * 0.236, 1.647, 0.303],
      [s * 0.103, 1.01, 0.254],
      [s * 0.307, 1.023, 0.063],
      [-s * 0.039, 1.354, 0.326],
    ];
    let hand = hands[role];
    if (book) hand = [s * 0.139, 1.223 + s * 0.07, 0.364];
    if (staff && s === side) hand = [s * 0.372, 1.333, 0.299];

    const shoulder: Point = [s * 0.207 + shift, chest - 0.04, 0];
    limb(shoulder, elbow, 0.137, 0.113, 0.86, close ? 16 : 9);
    const cuff = hand.map((v, k) => v * 0.79 + 0.21 * elbow[k]) as Point;
    limb(elbow, cuff, 0.126, 0.083, 0.91, close ? 16 : 9);
    if (close) {
      // Rounded sleeves cover the elbows and gather into a rolled cuff.
      for (const joint of [elbow, shoulder]) {
        const r = joint === elbow ? 0.126 : 0.137;
        rings(
          Array.from({ length: 7 }, (_, k) => {
            const a = PI * (k / 6 - 0.5);
            return [joint[1] + r * sin(a), r * cos(a), r * cos(a), joint[0], joint[2], 0.92];
          }),
          12,
        );
      }
      const along = (rate: number) => cuff.map((v, k) => elbow[k] + rate * (v - elbow[k])) as Point;
      for (const k of [0.75, 0.91]) limb(along(k), along(k + 0.079), 0.107, 0.092, 0.83, 12);
      const bend = (hand[1] - elbow[1]) * 0.19;
      repeat(4, (k) => {
        const offset = (k - 1.5) * 0.022;
        const first: Point = [hand[0] + offset, hand[1], hand[2] + 0.046];
        const mid: Point = [first[0] - s * 0.025, first[1] + bend * 0.67, first[2] + 0.024];
        const tip: Point = [mid[0] - s * 0.025, mid[1] + bend * 0.39, mid[2] - 0.015];
        limb(first, mid, 0.014, 0.012, 0.95, 6);
        limb(mid, tip, 0.012, 0.009, 0.88, 6);
      });
      limb(
        [hand[0] + s * 0.053, hand[1], hand[2]],
        [hand[0] + s * 0.033, hand[1] + 0.026, hand[2] + 0.073],
        0.024,
        0.015,
      );
    }
    limb(cuff, hand, 0.055, 0.067);
    limb(
      hand,
      [hand[0] - s * 0.045, hand[1] + (hand[1] - elbow[1]) * 0.18, hand[2] + 0.042],
      0.066,
      0.034,
    );
  });
  if (book) limb([-0.095, 1.253, 0.315], [0.092, 1.334, 0.319], 0.175, 0.175, 0.88, 4);
  if (staff) limb([0.375 * side, 0, 0.294], [0.375 * side, 2.09, 0.294], 0.021, 0.016);
  const cx = shift + 0.019 * cos(2 * t);
  if (head) {
    const { positions, indices } = head(serial);
    const first = p.length / 3;
    for (const [x, y, z] of positions) {
      const r = 1.83 * T.MathUtils.smoothstep(y, -0.201, -0.1);
      const depth = 0.094 + (z * cos(facing) - x * sin(facing)) * r;
      const sockets = Math.exp(-(((Math.abs(x) - 0.031) / 0.022) ** 2 + (y / 0.013) ** 2));
      point(
        cx + (x * cos(facing) + z * sin(facing)) * r,
        1.983 + y * 1.69,
        depth,
        0.96 - 0.43 * sockets,
      );
    }
    for (const i of indices) idx.push(first + i);
  }
  rings(
    [
      [1.862, 0.129, 0.116, cx, -0.027, 0.56],
      [2.013, 0.165, 0.16, cx, 0.039],
      [2.116, 0.163, 0.173, cx, 0.062],
      [2.204, 0.121, 0.132, cx, 0.052],
      [2.254, 0.006, 0.009, cx, 0.061],
    ],
    12,
    false,
    facing,
  );
  if (close) {
    // Locks curve away from the brow. Long side locks and beards share the
    // orientation of the portrait, even when the torso is turned away.
    const local = (x: number, y: number, z: number): Point => [
      cx + x * cos(facing) + z * sin(facing),
      y,
      0.075 + z * cos(facing) - x * sin(facing),
    ];
    repeat(19, (k) => {
      const a = 0.83 + ((tau - 1.66) * k) / 18;
      const phase = k * 2.34 + t;
      const length = 0.24 + 0.066 * sin(phase) + (headdress === 3 ? 0.146 : 0);
      const strand = (v: number) => {
        const u = a + 0.065 * sin(phase + v * 6);
        const r = 0.133 + 0.048 * sin(v * PI) + 0.012 * sin(phase + 11 * v);
        return local(r * sin(u), 2.16 - length * v, r * cos(u));
      };
      repeat(5, (j) =>
        limb(
          strand(j / 5),
          strand((j + 1) / 5),
          0.032,
          j === 4 ? 0.012 : 0.028,
          0.75 + 0.14 * sin(phase),
          6,
        ),
      );
    });
    if (headdress === 2 || headdress === 5) {
      repeat(9, (k) => {
        const x = (k - 4) * 0.023;
        const chin = local(x, 1.88 + Math.abs(x) * 0.48, 0.146 - Math.abs(x) * 0.32);
        const curl = local(x * 0.86, 1.793 + Math.abs(x) * 0.44, 0.172);
        const end = local(x * 0.5 + 0.018, 1.667 + Math.abs(x) * 1.28 + 0.023 * sin(k + t), 0.196);
        limb(chin, curl, 0.027, 0.023, 0.79, 7);
        limb(curl, end, 0.025, 0.009, 0.85, 7);
      });
    }
  }
  if (headdress === 1 || headdress === 4)
    rings(
      [
        [2.097, 0.163, 0.174, cx, 0.074],
        [2.141, 0.193, 0.187, cx, 0.068],
        [2.187, 0.164, 0.179, cx, 0.068],
        [headdress === 1 ? 2.462 : 2.329, 0.026, 0.109, cx, 0.023],
      ],
      10,
      false,
      facing,
    );
  if (headdress === 2 || headdress === 5)
    limb(
      [cx + 0.155 * sin(facing), 1.89, 0.206],
      [cx + 0.216 * sin(facing), 1.676, 0.257],
      0.101,
      0.029,
      0.84,
      9,
    );
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('patina', new T.Float32BufferAttribute(shade, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
