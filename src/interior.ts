import { eastGlass } from './apse.ts';
import { type Yard, type Point, repeat, sides, cos, sin, PI, grid, tau } from './masonry.ts';
import { baldachin } from './sanctuary.ts';
import { cross } from './exterior.ts';
import { ambulatory, sacristyScreen, sanctuaryRails } from './ambulatory.ts';
import { capital } from './niches.ts';
export const pillars: Point[] = [];
// Eight short engaged shafts share a continuous fillet at the foot.
// The alternating rolls and coves follow W138239518, scaled to our
// existing pier radius. Each point is height, radius and lobe depth.
const footProfile = [
  [-0.019, 1.338, 0.03],
  [0.082, 1.338, 0.03],
  [0.114, 1.306, 0.031],
  [0.131, 1.305, 0.038],
  [0.175, 1.316, 0.042],
  [0.204, 1.332, 0.047],
  [0.261, 1.323, 0.048],
  [0.31, 1.279, 0.054],
  [0.336, 1.227, 0.054],
  [0.372, 1.2, 0.063],
  [0.407, 1.202, 0.064],
  [0.438, 1.229, 0.064],
  [0.458, 1.228, 0.064],
  [0.484, 1.187, 0.057],
  [0.518, 1.174, 0.061],
  [0.554, 1.188, 0.074],
  [0.6, 1.216, 0.076],
  [0.652, 1.204, 0.078],
  [0.678, 1.157, 0.077],
  [0.71, 1.109, 0.072],
  [0.754, 1.092, 0.074],
  [0.795, 1.129, 0.082],
  [0.831, 1.131, 0.084],
  [0.867, 1.073, 0.089],
  [0.92, 1.032, 0.093],
  [0.95, 0.951, 0.092],
];
export const pierFoot = grid(80, footProfile.length - 1, (u, v) => {
  const [y, r, lobe] = footProfile[Math.round(v * (footProfile.length - 1))];
  const angle = u * tau;
  const radius = r + lobe * cos(angle * 8);
  return [radius * sin(angle), y, radius * cos(angle)];
});
function pier(b: Yard, x: number, d: number, height: number, main = false) {
  const r = main ? 1.475 : 1.275;
  pillars.push([x, r, -d]);
  b.rod('inside', x, height * 0.5, -d, r * 0.83, height, 1, 16);
  repeat(8, (i) => {
    const a = (i * PI) / 4;
    const u = x + cos(a) * r * 0.759,
      v = -d + sin(a) * r * 0.759;
    b.rod('inside', u, height * 0.5, v, r * 0.241, height, 1, 12);
    b.rod('inside', u, 0.57, v, r * 0.288, 0.665, 1, 12);
    if (height > 24) {
      b.rod('inside', u, 24.26, v, 0.353, 0.33, 1.05, 10);
    }
  });
  capital(b, x, d, r, pillars.length - 1);
  b.put(pierFoot, 'inside', [x, 0, -d], [r, r, r]);
  b.rod('inside', x, 17.92, -d, r * 1.08, 0.15, 1.035, 16);
}
function pointed(x: number) {
  return Math.sqrt(Math.max(0, (4 - (1 + Math.abs(x)) ** 2) / 3));
}
const web = grid(32, 1, (u, v) => [(u - 0.5) * 9.6, 7.2 * (v + (1 - v) * pointed(2 * u - 1)), 0]);
function arcade(b: Yard, spring: number, depth: number) {
  for (const side of [-1, 1]) b.put(web, 'inside', [0, spring, side * depth * 0.476]);
  b.arch('inside', 0, spring, 0, 9.6, 7.2, 0.632, depth);
  for (const side of [-1, 1])
    b.arch('rib', 0, spring - 0.04, side * depth * 0.5, 9.41, 7.12, 0.098, 0.156);
}
function vault(b: Yard, w: number, l: number, rise: number) {
  const u = grid(24, 24, (x, y) => [
    (x - 0.5) * w,
    Math.max(pointed(2 * x - 1), pointed(2 * y - 1)) * rise,
    (y - 0.5) * l,
  ]);
  return (x: number, h: number, d: number) => {
    b.put(u, 'vault', [x, h, -d]);
    b.at([x, h, -d], 0, () => {
      sides((s) => {
        const len = Math.sqrt(w * w + l * l);
        b.at([0, -0.23, 0], s * Math.atan2(l, w), () => {
          b.arch('rib', 0, 0, 0, len, rise, 0.315, 0.46);
          b.arch('rib', 0, -0.16, 0, len, rise, 0.114, 0.18);
          sides((k) => b.arch('inside', 0, 0.058, k * 0.291, len, rise, 0.233, 0.099));
        });
        b.arch('rib', 0, -0.39, (s * l) / 2, w, rise, 0.58, 0.76);
        b.arch('rib', 0, -0.61, (s * l) / 2, w, rise, 0.187, 0.27);
        b.at([(s * w) / 2, -0.38, 0], PI / 2, () => b.arch('inside', 0, 0, 0, l, rise, 0.39, 0.55));
      });
      b.bar('lead', [-w / 2, -0.85, l / 2], [w / 2, -0.85, l / 2], 0.053);
      b.bar('lead', [-w / 2, -0.85, l / 2], [-w / 2, -0.85, -l / 2], 0.048);
      b.rod('gold', 0, rise - 0.42, 0, 0.41, 0.28, 1, 12);
      repeat(12, (i) =>
        b.rod(
          'capital',
          cos((tau * i) / 12) * 0.405,
          rise - 0.45,
          sin((tau * i) / 12) * 0.405,
          0.139,
          0.28,
          1.61,
          6,
        ),
      );
    });
  };
}
function pew(b: Yard, w: number) {
  b.box('wood', 0, 0.49, 0, w, 0.115, 0.54);
  b.box('wood', 0, 0.8, 0.23, w, 0.57, 0.102);
  b.box('wood', 0, 1.13, 0.24, w + 0.09, 0.093, 0.14);
  sides((s) => {
    b.box('wood', s * (w / 2 - 0.16), 0.43, 0.04, 0.15, 0.84, 0.57);
  });
}
function altar(b: Yard) {
  b.zone = 'altar';
  baldachin(b);
  repeat(6, (i) => {
    const width = 17 - i * 0.5;
    const depth = 26 - i * 0.8;
    b.box('inside', 0, 0.09 + i * 0.18, -119, width, 0.18, depth);
    b.box('trim', 0, 0.162 + i * 0.18, -119 + depth / 2, width, 0.036, 0.12);
  });
  // The last three steps return around the altar, above the wider choir landing.
  repeat(3, (i) => {
    const z = -108.24 - i * 0.37;
    const w = 9.82 - i * 0.58;
    b.box('inside', 0, 1.16 + i * 0.16, z - 2.55, w, 0.16, 5.1);
    b.box('trim', 0, 1.214 + i * 0.16, z, w + 0.04, 0.051, 0.12);
  });
  // Folded burgundy runner. Follow the nine actual treads, leaving the
  // variegated marble ends and narrow brass binding exposed.
  repeat(9, (i) => {
    const upper = i >= 6;
    const y = upper ? 1.24 + (i - 6) * 0.16 : (i + 1) * 0.18;
    const z = upper ? -108.24 - (i - 6) * 0.37 : -106 - i * 0.4;
    const turn = upper ? 0.37 : i === 5 ? 0.24 : 0.4;
    const w = upper ? 3.101 : 3.892;
    b.box('red', 0, y + 0.016, z - turn / 2, w, 0.017, turn + 0.023);
    b.box('red', 0, y - 0.072, z + 0.012, w, 0.171, 0.019);
    sides((k) => b.box('bronze', k * (w * 0.5 - 0.055), y + 0.027, z - turn / 2, 0.03, 0.01, turn));
    b.bar(
      'gold',
      [-w / 2, y + 0.048, z - turn + 0.043],
      [w / 2, y + 0.048, z - turn + 0.043],
      0.017,
      8,
    );
  });
  b.box('red', 0, 1.58, -109.789, 3.101, 0.02, 0.888);
  // Clusters of task lights directed across the altar from the crossing.
  sides((s) => {
    for (const [x, y, d] of [
      [6.189, 15.735, 106.34],
      [16.637, 14.671, 111.628],
    ]) {
      b.box('bronze', s * x, y, -d, 0.855, 0.085, 0.174);
      repeat(3, (i) =>
        b.ball('spot', s * x + (i - 1) * 0.309, y - 0.134, -d + 0.127, 0.057, 0.046, 0.053),
      );
    }
  });
  b.box('inside', 0, 2.208, -111.2, 4.27, 1.296, 2);
  b.box('inside', 0, 2.93, -111.2, 5, 0.2, 2.47);
  // Keep the mapped frontal in sanctuary.ts unobstructed.
  // The choir stalls continue up behind the short return walls.
  sides((s) => {
    repeat(6, (i) => {
      const x = s * (3.05 + i * 0.865);
      b.box('wood', x, 1.597, -109.028, 0.861, 0.863, 0.135);
      b.box('bronze', x, 1.552, -108.937, 0.737, 0.556, 0.059);
      b.box('wood', x, 1.556, -108.879, 0.642, 0.432, 0.067);
      b.box('wood', x, 2.157, -110.381, 0.852, 1.674, 0.153);
      b.arch('bronze', x, 2.982, -110.317, 0.754, 0.396, 0.067, 0.177, false);
      b.rod('bronze', x + 0.414, 2.138, -110.064, 0.064, 1.911, 1, 10);
      b.ball('gold', x + 0.414, 3.122, -110.064, 0.084, 0.104, 0.084);
      b.rod('bronze', x + 0.413, 1.579, -108.903, 0.061, 0.997, 1, 9);
    });
    for (const y of [1.172, 1.918, 2.018]) b.box('bronze', s * 5.201, y, -108.928, 5.279, 0.095, 0.266);
    b.box('wood', s * 5.201, 2.123, -108.891, 5.293, 0.094, 0.321);
  });
  sides((s) => {
    const y = s < 0 ? 12.42 : 15.83;
    // Two additional dark canvases are visible on the outer sides of the piers.
    b.at([s * 12.636, 15.024, -106.42], s * 0.218, () => {
      b.box(s < 0 ? 'bannerNorth' : 'bannerSouth', 0, 0, 0, 3.01, 7.44, 0.072);
      sides((k) => {
        b.box('bronze', k * 1.526, 0, 0, 0.07, 7.56, 0.115);
        b.box('bronze', 0, k * 3.764, 0, 3.121, 0.081, 0.118);
        b.bar('iron', [k * 1.52, 3.781, 0], [k * 1.52, 8.83, 0], 0.014);
      });
    });
    const h = s < 0 ? 6.35 : 7.97;
    b.at([s * (s < 0 ? 5.23 : 6.21), y, -109.36], -s * 0.421, () => {
      b.box(s > 0 ? 'saints' : 'passion', 0, 0, 0, 3.263, h, 0.077);
      sides((k) => {
        b.box('bronze', k * 1.653, 0, 0, 0.113, h + 0.16, 0.157);
        b.box('bronze', 0, k * h * 0.5, 0, 3.39, 0.104, 0.122);
        b.bar('bronze', [k * 1.63, h * 0.5, 0], [k * 1.63, 10.789, -0.07], 0.016);
      });
    });
    b.bar('bronze', [s * 4.25, 23.73, -109.913], [s * 8.44, 23.73, -108.3], 0.036);
    b.at([s * 3.606, 0.96, -114.8], 0, () => {
      b.rod('bronze', 0, 1.654, 0, 0.524, 3.183, 1, 8);
      for (const y of [0.24, 0.39, 0.57]) b.rod('bronze', 0, y, 0, 0.619, 0.135, 1.06, 8);
      for (const a of [1.221, 1.358, 2.975, 3.108, 3.275])
        b.rod('gold', 0, a, 0, 0.568, 0.092, 1.09, 8);
      b.hoop('gold', 0, 2.121, 0.542, 0.25, 0.033);
    });
    repeat(3, (i) => b.rod('bronze', s * (2.61 + i * 2.11), 1.43, -108, 0.063, 1.34, 1.18, 9));
    b.bar('red', [s * 2.61, 2.07, -108], [s * 6.84, 2.07, -108], 0.032);
  });
  [3.3, 6.27, 6.7, 7.04, 7.2].forEach((v, i) =>
    b.rod(i % 2 ? 'bronze' : 'gold', 0, v, -116, 1.96, 0.129, 1.055, 16),
  );
  repeat(12, (i) =>
    b.at([0, 0, -116], (i * PI) / 6, () => {
      b.hoop('gold', 0, 6.88, 1.93, 0.174, 0.061, 11);
      b.box('bronze', 0, 3.91, 1.97, 0.133, 0.46, 0.153);
    }),
  );

  b.at([6.29, 11.456, -114.25], -0.472, () => {
    b.box('choirSouth', 0, 0, 0, 3.2, 3.23, 0.083);
    sides((s) => {
      b.box('bronze', s * 1.635, 0, 0, 0.066, 3.37, 0.134);
      b.box('bronze', 0, s * 1.65, 0, 3.329, 0.07, 0.134);
    });
  });
  sacristyScreen(b);
  eastGlass(b);
  b.rod('bronze', 0, 4.7, -116, 1.28, 7, 1, 12);

  b.bar('gold', [0, 9.47, -116], [0, 10.493, -116], 0.046);
  b.bar('gold', [-0.224, 10.212, -116], [0.224, 10.212, -116], 0.048);
  repeat(8, (i) => {
    const a = (i * PI) / 4;
    b.rod('gold', 1.65 * cos(a), 5, -116 + 1.65 * sin(a), 0.114, 6);
    b.rod('trim', (i - 3.5) * 0.62, 3.35, -111.43, 0.06, 0.62);
    b.ball('lamp', (i - 3.5) * 0.62, 3.72, -111.43, 0.036, 0.096, 0.039);
  });
  sides((s) => {
    repeat(20, (i) => {
      const d = 113 + 1.09 * i;
      b.at([s * 7.54, 1, -d], (s * PI) / 2, () => pew(b, 1.03));
      b.box('wood', s * 8.13, 3.18, -d, 1, 5, 1.07);
      b.at([s * 7.51, 1, -d], (-s * PI) / 2, () => {
        b.box('bronze', 0, 2.658, 0, 0.872, 3.34, 0.166);
        b.box('wood', 0, 2.551, 0.089, 0.787, 3.124, 0.12);
        b.arch('bronze', 0, 3.313, 0.165, 0.679, 0.678, 0.049, 0.096, false);
        sides((v) => b.rod('bronze', v * 0.354, 2.203, 0.197, 0.035, 2.303, 1, 7));
        for (const y of [1.149, 3.277, 4.234]) b.box('bronze', 0, y, 0.149, 0.862, 0.074, 0.071);
        b.hoop('bronze', 0, 2.178, 0.138, 0.275, 0.083, 18);
        b.box('wood', 0, 4.39, 0.143, 1.12, 0.146, 0.524);
      });
      b.rod('bronze', s * 7.54, 4.3, -d, 0.106, 3.97);
    });
    repeat(4, (i) => {
      b.at([s * 27.41, 0, -(16 + i * 19.2)], (-s * PI) / 2, () => {
        b.box('inside', 0, 0.84, 0, 5.9, 1.67, 1.78);
        b.box('trim', 0, 1.72, 0, 6.53, 0.15, 2.1);
        b.box('wood', 0, 4.26, -0.55, 4.22, 5.61, 0.36);
        b.box('bronze', 0, 4.26, -0.29, 3.61, 5.04, 0.15);
        b.hoop('gold', 0, 4.62, -0.123, 1.2, 0.18, 32);
        b.box('gold', 0, 4.2, 0.04, 0.14, 3.45, 0.2);
        b.box('gold', 0, 4.77, 0.04, 1.46, 0.13, 0.19);
        b.arch('trim', 0, 6.8, -0.32, 4.91, 1.8, 0.32, 0.63, false);
        sides((u) => b.rod('inside', u * 2.46, 4.24, -0.24, 0.264, 5.01, 1, 12));
      });
    });
  });
}
export function interior(b: Yard) {
  pillars.length = 0;
  b.zone = 'nave';
  const high = vault(b, 19.2, 9.6, 14.4),
    low = vault(b, 9.6, 9.6, 7.2);
  repeat(9, (i) => {
    const d = 1.6 + 9.6 * i;
    high(0, 31.2, d + 4.8);
    sides((s) => {
      if (i < 8) {
        if (s > 0 || i > 0) low(24 * s, 16.8, d + 4.8);
        low(14.4 * s, 24, d + 4.8);
      }
      pier(b, s * 9.6, d + 9.6, 31.2, i === 8);
      if (i < 8) pier(b, s * 19.2, d + 9.6, 24);
      b.at([s * 9.6, 0, -d - 4.8], PI / 2, () => {
        arcade(b, 24, 1.07);
        b.box('inside', 0, 33.9, 0, 9.59, 5.46, 1.02);
      });
      if (i < 8)
        b.at([s * 19.2, 0, -d - 4.8], PI / 2, () => {
          arcade(b, 16.8, 1.06);
          b.box('inside', 0, 27.57, 0, 9.6, 7.15, 1.3);
        });
    });
  });
  sides((s) => {
    repeat(38, (i) => {
      b.at([s * 5.2, 0, -10 - i * 1.76], 0, () => pew(b, 5.96));
    });
    repeat(8, (i) => {
      const d = 11.2 + i * 9.6;
      for (const y of [24.18, 31.07]) {
        b.box('lead', s * 7.876, y, -d, 0.57, 0.135, 1.02);
        for (const dz of [-0.295, 0, 0.295])
          b.ball('spot', s * 7.652, y + 0.113, -d + dz, 0.095, 0.089, 0.104);
      }
      b.bar('iron', [s * 8.32, 23.81, -d], [0, 23.81, -d], 0.029);
      b.bar('iron', [s * 10.82, 23.81, -d], [s * 18.1, 23.81, -d], 0.032);
      b.ball('spot', s * 17.302, 24.13, -d, 0.112);
      b.bar('lead', [s * 19.2, 17.432, -d], [s * 17.23, 17.432, -d], 0.041);
      b.box('lead', s * 17.29, 17.51, -d, 0.326, 0.174, 0.566);
      sides((k) => b.ball('spot', s * 17.211, 17.633, -d + k * 0.128, 0.086));
    });
  });
  b.zone = 'choir';
  sides((s) =>
    sides((k) =>
      b.at([s * 10.43, 0, -cross + k * 10.43], 0, () => b.box('inside', 0, 46.53, 0, 9.31, 0.59, 9.31)),
    ),
  );
  sides((s) => {
    [0, 1, 2, 3].forEach((i) => {
      pier(b, s * 9.6, 107.2 + i * 9.6, 31.2, !i);
      if (i < 2) pier(b, s * 19.2, 107.2 + i * 9.6, 24);
    });
    pier(b, s * 28.8, 88, 31.2);
    pier(b, s * 28.8, 107.2, 31.2);
    // A positive local Z points along the signed transept axis after rotation.
    b.at([0, 0, -cross], (s * PI) / 2, () =>
      repeat(3, (i) => {
        const offset = 14.4 + i * 9.6;
        high(0, 31.2, -offset);
        sides((k) => {
          low(k * 14.4, 24, -offset);
          b.at([k * 9.6, 0, offset], PI / 2, () => {
            arcade(b, 24, 1.07);
            b.box('inside', 0, 33, 0, 9.61, 3.61, 1.03);
          });
        });
      }),
    );
    repeat(3, (i) => {
      const d = 112 + 9.6 * i;
      low(14.4 * s, 24, d);
      b.at([9.6 * s, 0, -d], PI / 2, () => {
        arcade(b, 24, 1.07);
        b.box('inside', 0, 34.13, 0, 9.61, 5.92, 1.03);
      });
    });
  });
  repeat(3, (i) => high(0, 31.2, 112 + i * 9.6));
  // Octagonal crossing vault and raised sculptural ribs under the lantern.
  const sail = grid(28, 22, (u, v) => {
    const r = 9.83 * (1 - v) + 0.911 * v;
    return [r * 0.829 * (u - 0.5), 51.35 + 9.77 * sin(v * PI * 0.5) + 0.41 * sin(u * PI) * (1 - v), r];
  });
  repeat(8, (i) =>
    b.at([0, 0, -cross], (i * PI) / 4, () => {
      b.put(sail, 'inside', [0, 0, 0]);
      repeat(16, (j) => {
        const point = (k: number): Point => {
          const r = 9.83 * (1 - k) + 0.911 * k;
          return [r * 0.414, 51.15 + 9.77 * sin(k * PI * 0.5), r];
        };
        b.bar('capital', point(j / 16), point((j + 1) / 16), 0.208, 8);
      });
      for (const y of [48.52, 49.06, 50.72, 51.11]) b.box('capital', 0, y, 9.477, 8.072, 0.183, 0.73);
      repeat(9, (j) => {
        b.arch('inside', (j - 4) * 0.882, 49.398, 9.421, 0.732, 0.872, 0.066, 0.405);
        b.rod('capital', (j - 4) * 0.882, 50.388, 9.242, 0.074, 0.36, 0.337);
      });
      b.bar('inside', [0, 45, 10.27], [0, 51.48, 9.806], 0.39);
      b.arch('inside', 0, 43.11, 9.9, 8.11, 6.3, 0.47, 1.64);
    }),
  );
  b.rod('bronze', 0, 60.991, -cross, 1.37, 0.526, 1, 16);
  repeat(16, (i) =>
    b.ball(
      'capital',
      1.035 * cos((tau * i) / 16),
      60.624,
      -cross + 1.035 * sin((tau * i) / 16),
      0.242,
      0.248,
      0.233,
    ),
  );
  b.ball('gold', 0, 60.661, -cross, 0.731, 0.341, 0.731);
  sides((s) => pier(b, s * 9.6 * Math.tan(PI / 8), 145.6, 24));
  ambulatory(b);
  altar(b);
  sanctuaryRails(b);
}

// W138239518. Pairs of cylindrical luminaires at two different pitches
// on the outer lobes of the nave piers. Brass feet and steel wall plates.
export function pierLights(b: Yard) {
  b.zone = 'nave';
  const pitch = PI / 8;
  for (const side of [-1, 1]) {
    repeat(8, (i) =>
      b.at([19.2 * side, 4.43, -11.2 - i * 9.6], (side * PI) / 2, () => {
        sides((k) =>
          b.at([0, 0, 0], k * pitch, () => {
            b.box('bronze', 0, 0, 1.105, 0.139, 0.776, 0.134);
            b.box('lead', 0, 0, 1.182, 0.081, 1.052, 0.045);
            for (const dir of [-1, 1]) {
              b.ball('bronze', 0, dir * 0.494, 1.16, 0.069, 0.085, 0.11);
              b.bar('bronze', [0, dir * 0.494, 1.181], [0, dir * 0.527, 1.334], 0.035, 8);
              const y = dir * 0.186,
                rise = dir > 0 ? 0.198 : -0.063;
              b.bar('lead', [0, y, 1.165], [0, y + rise, 1.484], 0.134, 12);
              b.bar('bronze', [0, y + rise, 1.484], [0, y + rise * 1.053, 1.501], 0.132, 12);
              b.bar('lamp', [0, y + rise * 1.06, 1.506], [0, y + rise * 1.105, 1.522], 0.1, 12);
            }
          }),
        );
      }),
    );
  }
}
