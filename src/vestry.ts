import * as T from 'three/webgpu';
import { grid, type Yard, repeat, sides, PI, cos, sin } from './masonry.ts';
import { fields } from './vestryAtlas.ts';

type Panel = keyof typeof fields;
// Opposing portals. The northern semicircular relief is recessed behind
// three quatrefoils. The southern registers sit below a pointed gable.
export const doorAxis = 121.6;
// Fitted within the free span of the two piers. Neither datum has
// been surveyed. The return on the west side carries the display.
export const northernOffset = 1.31;
export const wallX = 19.2;
export function doorRelief(name: Panel, w: number, h: number, grey?: Uint8Array) {
  const [x, y, width, height] = fields[name];
  const pointed = name === 'tympanum';
  const columns = x === 0 ? 104 : name === 'throne' ? 56 : 28;
  const rows = Math.round((columns * h) / w);
  const g = grid(columns, rows, (u, v) => {
    const a = x + 3 + Math.round((width - 7) * u);
    const b = 4095 - y - 3 - Math.round((height - 7) * (1 - v));
    const sample = (grey?.[a + 2048 * b] ?? 122) / 255;
    const edge = T.MathUtils.smoothstep(Math.min(u, v, 1 - u, 1 - v), 0, 0.054);
    const cap = pointed ? (1 - v) * (1 + 0.52 * v) : 1;
    let depth = 0.04 * sample;
    if (name === 'figures') {
      // The six seated figures have distinct head, shoulder and drapery profiles.
      const seats = [
        [0.041, 0.83, 0.103],
        [0.249, 0.86, 0.113],
        [0.398, 0.866, 0.129],
        [0.586, 0.837, 0.103],
        [0.745, 0.843, 0.136],
        [0.915, 0.852, 0.113],
      ];
      for (const [centre, eye, rise] of seats) {
        const delta = u - centre;
        depth +=
          rise *
          (Math.exp(-((delta / 0.036) ** 2 + ((v - eye) / 0.136) ** 2)) +
            0.92 * Math.exp(-((delta / 0.076) ** 2 + ((v - 0.406) / 0.354) ** 2)));
      }
    } else if (name === 'throne') {
      depth +=
        0.16 * Math.exp(-(((u - 0.504) / 0.177) ** 2 + ((v - 0.503) / 0.365) ** 2)) + sample * 0.077;
    } else if (name === 'judgment') {
      const span = Math.hypot(2 * u - 1, v);
      depth += 0.205 * T.MathUtils.smoothstep(span, 0.48, 0.995);
      depth += 0.14 * Math.exp(-(((u - 0.53) / 0.055) ** 2 + ((v - 0.258) / 0.195) ** 2));
      depth += 0.039 * sample;
    } else if (name === 'medallions' || name === 'corner') {
      const centres = name === 'medallions' ? [0.172, 0.527, 0.852] : [0.077, 0.26, 0.573, 0.88];
      for (const [i, x] of centres.entries()) {
        depth +=
          (0.122 + 0.018 * sin(i * 2)) *
          Math.exp(-(((u - x) / 0.056) ** 2 + ((v - 0.51) / 0.266) ** 2));
      }
    } else if (pointed || name === 'deposition') {
      depth += 0.074 * sample + 0.036 * cos(8 * u + v * 4);
    }
    return [(u - 0.5) * w * cap, v * h, depth * edge];
  });
  const map = g.getAttribute('uv');
  for (let i = 0; i < map.count; i += 1) {
    map.setXY(
      i,
      (x + 3 + (width - 6) * map.getX(i)) / 2048,
      1 - (y + 3 + (height - 6) * (1 - map.getY(i))) / 4096,
    );
  }
  return g;
}

// The historical description places the devotional standard to the left
// of the northern portal. The precise clearances are estimated.
function votiveCase(b: Yard) {
  const panel = (
    x: number,
    y: number,
    w: number,
    h: number,
    [l, t, width, height]: [number, number, number, number],
  ) => {
    const geo = new T.PlaneGeometry(w, h);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(
        i,
        (l + 3 + (width - 6) * uv.getX(i)) / 1280,
        1 - (t + 3 + (height - 6) * (1 - uv.getY(i))) / 1344,
      );
    }
    const trim = l && t ? 'inside' : 'dark';
    b.box(trim, x, y, 0.086, w + 0.044, h + 0.042, 0.158);
    b.put(geo, 'standard', [x, y, 0.169]);
    sides((s) => {
      b.box(trim, x + s * (w / 2 + 0.017), y, 0.164, 0.037, h + 0.074, 0.049);
      b.box(trim, x, y + s * (h / 2 + 0.02), 0.164, w + 0.068, 0.039, 0.056);
      b.box('bronze', x + s * (w / 2 + 0.004), y, 0.191, 0.006, h, 0.01);
    });
  };
  panel(-3.79, 1.61, 0.83, 1.55, [0, 0, 768, 1344]);
  panel(-4.49, 1.547, 0.336, 0.646, [768, 800, 320, 544]);
  panel(-2.951, 1.729, 0.532, 0.608, [768, 0, 512, 800]);
  b.box('dark', -2.951, 2.13, 0.123, 0.666, 0.116, 0.176);
  b.hoop('dark', -2.951, 2.192, 0.153, 0.121, 0.036, 24);
  b.ball('bronze', -2.951, 2.192, 0.161, 0.109, 0.111, 0.062);
  for (const s of [-1, 1]) {
    b.box('dark', -2.951 + 0.24 * s, 1.362, 0.136, 0.14, 0.051, 0.155);
    b.rod('bronze', -2.951 + 0.298 * s, 1.729, 0.171, 0.021, 0.729, 1, 8);
  }
}
export function sacristies(b: Yard) {
  const layer = b.palette.vestry as T.MeshStandardMaterial | undefined;
  const grey = (layer?.bumpMap as T.DataTexture | null)?.image.data as Uint8Array | undefined;
  const put = (name: Panel, x: number, y: number, z: number, w: number, h: number) => {
    b.put(doorRelief(name, w, h, grey), 'vestry', [x, y, z]);
  };
  const previous = b.zone;
  sides((side) => {
    b.zone = side > 0 ? 'sacristy-south' : 'sacristy-north';
    const shift = side < 0 ? northernOffset : 0;
    const origin = -side * 4.8 - shift;
    b.at([side * wallX, 0, -doorAxis - shift], (-side * PI) / 2, () => {
      b.box('inside', origin, 15.61, -0.545, 19.2, 31.22, 1.02);
      for (const y of [0.2, 0.63, 7.14, 14.69, 15.02, 23.3]) {
        b.box('trim', origin, y, 0, 19.2, 0.122, 0.19);
      }
      b.box('shade', 0, 2.15, 0.06, 3.61, 4.3, 0.23);
      for (const k of [-1, 1]) {
        b.box('wood', k * 0.775, 2.06, 0.181, 1.538, 4.12, 0.163);
        for (const y of [0.68, 2.026, 3.374]) {
          b.box('dark', k * 0.776, y, 0.276, 1.271, 1.137, 0.046);
          b.box('wood', k * 0.776, y, 0.31, 1.109, 0.97, 0.066, 0, 2.7);
          for (const s of [-1, 1]) {
            b.box('bronze', k * 0.776 + s * 0.525, y, 0.37, 0.025, 1.064, 0.044);
            b.box('wood', k * 0.776, y + s * 0.435, 0.37, 1.094, 0.038, 0.032, 0, 3);
          }
          b.hoop('bronze', k * 0.776, y, 0.362, 0.275, 0.024, 24);
          b.box('bronze', k * 0.776, y - 0.523, 0.368, 1.2, 0.038, 0.042);
        }
        b.hoop('bronze', k * 0.19, 1.299, 0.374, 0.101, 0.018, 12);
        b.rod('inside', k * 1.927, 2.223, 0.24, 0.254, 4.45, 1, 8);
        for (const s of [-1, 1]) b.rod('trim', k * 1.916 + s * 0.142, 2.221, 0.418, 0.061, 4.42, 1, 12);
        for (const y of [0.16, 0.34, 4.06, 4.312])
          b.rod('trim', k * 1.92, y, 0.23, 0.345, 0.156, 1.09, 8);
      }
      if (side < 0) {
        votiveCase(b);
        // North door, W3218059. Two pairs of pinnacles, a cusped
        // tabernacle and the carved finial above the enthroned figure.
        b.box('inside', 0, 8.069, 0.253, 4.91, 0.772, 0.522);
        put('frieze', 0, 7.729, 0.526, 4.801, 0.68);
        b.box('trim', 0, 8.432, 0.359, 4.893, 0.083, 0.519);
        b.box('inside', 0, 10.044, 0.201, 2.247, 3.205, 0.624);
        b.box('trim', 0, 9.115, 0.447, 2.555, 0.122, 0.52);
        repeat(13, (i) => {
          const x = (i - 6) * 0.173;
          b.rod('trim', x, 8.767, 0.533, 0.044, 0.584, 0.955, 8);
          b.ball('inside', x, 8.977, 0.555, 0.077, 0.096, 0.08);
        });
        put('throne', 0, 9.171, 0.53, 2.161, 2.746);
        b.arch('trim', 0, 10.998, 0.732, 2.187, 0.995, 0.091, 0.194);
        b.hoop('trim', 0, 12.341, 0.512, 0.463, 0.068, 24);
        put('rose', 0, 11.922, 0.411, 0.852, 0.847);
        sides((s) => {
          b.bar('trim', [1.329 * s, 10.778, 0.495], [0, 13.482, 0.495], 0.101, 8);
          b.bar('inside', [1.227 * s, 10.779, 0.65], [0, 13.296, 0.65], 0.042, 8);
          for (const [x, high, r] of [
            [2.127, 14.831, 0.263],
            [1.462, 15.666, 0.187],
          ]) {
            b.rod('inside', x * s, 9.892, 0.354, r, 2.932, 0.918, 8);
            b.rod('trim', x * s, (11.349 + high) / 2, 0.348, r * 0.831, high - 11.349, 0.143, 8);
            b.rod('trim', x * s, high - 0.033, 0.34, r * 0.56, 0.176, 1.247, 8);
            b.ball('trim', x * s, high + 0.113, 0.34, 0.09, 0.112, 0.089);
            for (const f of [-1, 1])
              b.rod('trim', s * x + f * r * 0.72, 9.869, 0.512, 0.038, 2.89, 1, 6);
          }
          repeat(7, (i) => {
            const w = 0.725 - 0.081 * i;
            b.ball('trim', s * w, 12.808 + i * 0.48, 0.19, 0.178, 0.104, 0.128);
          });
        });
        b.rod('inside', 0, 13.884, -0.556, 1.044, 4.628, 0.118, 8);
        b.rod('trim', 0, 16.229, 0.118, 0.206, 0.317, 1.313, 8);
        repeat(7, (i) =>
          b.ball(
            'trim',
            cos((i * 2 * PI) / 7) * 0.216,
            16.446,
            0.114 + sin((i * 2 * PI) / 7) * 0.214,
            0.128,
            0.203,
            0.118,
          ),
        );
        b.box('inside', 0, 5.92, 0.153, 4.99, 3.59, 0.446);
        put('judgment', 0, 5.264, 0.385, 4.83, 2.316);
        put('medallions', 0, 4.215, 0.618, 3.225, 0.872);
        for (const y of [4.15, 5.129, 5.219, 7.647]) {
          b.box('trim', 0, y, 0.431, 5.07, 0.079, 0.48);
        }
        for (const k of [-1, 1]) {
          b.box('inside', k * 2.025, 4.636, 0.393, 0.812, 0.952, 0.563);
          put(k < 0 ? 'leftHead' : 'rightHead', k * 2.018, 4.215, 0.679, 0.79, 0.87);
          b.rod('trim', k * 2.48, 5.913, 0.525, 0.092, 3.59, 1, 8);
        }
        // The inner archivolt is set back from the outer moulding.
        for (const r of [1.284, 2.263, 2.343]) {
          const point = (t: number): [number, number, number] => [
            r * cos(t),
            5.31 + r * 0.952 * sin(t),
            r > 2 ? 0.627 : 0.443,
          ];
          repeat(32, (i) => b.bar('trim', point((i * PI) / 32), point(((i + 1) * PI) / 32), 0.032, 8));
        }
        return;
      }
      b.box('inside', 0, 5.99, 0.11, 4.19, 3.58, 0.37);
      b.arch('inside', 0, 7.753, 0.27, 3.86, 3.88, 0.304, 0.55);
      for (const y of [4.22, 4.59, 5.524, 7.404, 7.779]) {
        b.box('trim', 0, y, 0.351, 4.39, 0.096, 0.33);
      }
      put('foliage', 0, 4.26, 0.503, 4.24, 0.29);
      put('figures', 0, 4.623, 0.446, 4.17, 0.864);
      put('deposition', 0, 5.558, 0.471, 3.77, 1.814);
      b.box('inside', 2.321, 5.042, 0.364, 1.123, 1.033, 0.706);
      put('corner', 2.404, 4.645, 0.723, 1.322, 0.898);
      put('plinth', 2.396, 4.292, 0.724, 1.286, 0.338);
      put('angels', 0, 7.447, 0.413, 3.66, 0.299);
      put('tympanum', 0, 7.812, 0.452, 3.745, 3.79);
      for (const [px, py, pw, ph] of [
        [-2.229, 7.273, 0.738, 1.176],
        [-1.848, 8.948, 0.813, 1.152],
        [-2.141, 8.131, 0.767, 0.59],
      ]) {
        b.box('inside', px, py, 0.242, pw, ph, 0.741);
        for (const s of [-1, 1]) {
          b.rod('trim', px + s * (pw / 2 - 0.008), py, 0.624, 0.037, ph, 1, 8);
          b.box('inside', px, py + s * (ph / 2), 0.423, pw + 0.112, 0.058, 0.627);
        }
        b.arch('trim', px, py + ph / 2, 0.623, pw, 0.242, 0.049, 0.107);
      }
      for (let i = 0; i < 4; i += 1) {
        const x = 2.219 - i * 0.122;
        const y = 6.12 + i * 0.793;
        b.rod('trim', x, y, 0.356, 0.21, 0.861, 0.933, 8);
        b.rod('inside', x, y + 0.389, 0.442, 0.31, 0.175, 1.244, 8);
        b.hoop('trim', x, y + 0.206, 0.547, 0.191, 0.04, 12);
      }
      put('visitation', -2.229, 6.701, 0.623, 0.695, 1.145);
      put('kings', -1.848, 8.392, 0.628, 0.786, 1.112);
      put('canopy', -2.141, 7.856, 0.629, 0.707, 0.552);
      sides((s) => {
        b.rod('trim', s * 2.243, 5.739, 0.299, 0.18, 3.008, 1, 8);
        b.rod('trim', s * 2.243, 8.159, 0.295, 0.177, 1.942, 0.031, 8);
        for (const y of [5.59, 6.643, 7.811, 8.429]) {
          const dx = s * (y > 8 ? 1.899 : 2.232);
          b.rod('inside', dx, y, 0.318, 0.418, 0.115, 1.12, 8);
          b.rod('trim', dx, y + 0.088, 0.321, 0.464, 0.065, 0.93, 8);
        }
        const edge = (t: number, z: number): [number, number, number] => [
          s * 1.923 * (1 - t) * (1 + 0.52 * t),
          7.798 + 3.88 * t,
          z,
        ];
        repeat(16, (i) => {
          const q = i / 16;
          b.bar('trim', edge(q, 0.489), edge(q + 1 / 16, 0.489), 0.106, 9);
          const [x, y] = edge(q, 0.483);
          b.ball('trim', x + s * 0.172, y + 0.039, 0.48, 0.107, 0.138, 0.11);
          b.ball('inside', x + s * 0.197, y + 0.137, 0.492, 0.102, 0.066, 0.094);
        });
      });
      b.rod('trim', 0, 11.832, 0.315, 0.181, 0.82, 0.215, 8);
      repeat(6, (i) =>
        b.ball(
          'trim',
          0.162 * cos((i * PI) / 3),
          11.832,
          0.337 + 0.142 * sin((i * PI) / 3),
          0.117,
          0.138,
          0.093,
        ),
      );
    });
  });
  b.zone = previous;
}
