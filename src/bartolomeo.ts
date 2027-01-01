// Marco d'Agrate, 1562. Section edges refer to a 720 x 960 proof of
// W118097168 by Dimitris Kamaras (CC BY 2.0). Depth and pose inferred
// from W118097180 and W118097192. Base proportions follow W118097174.
// The Fabbrica records a return to the retrocoro. Pier offset estimated.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { grid, type Yard, tau, PI, sin, cos, sides } from './masonry.ts';

export const apostle = { x: 3.98, d: 147.94 };
const pitch = 0.00286;
const plinth = 1.77;
type Ring = [number, number, number, number, number];
const sections: Record<string, Ring[]> = {
  head: [
    [102, 362, 370, 16, 3],
    [104, 351, 380, 16, 18],
    [111, 338, 394, 16, 32],
    [124, 330, 403, 18, 41],
    [140, 329, 405, 19, 43],
    [153, 330, 401, 21, 40],
    [165, 334, 399, 24, 37],
    [179, 340, 394, 27, 32],
    [187, 349, 382, 32, 23],
    [192, 353, 373, 33, 7],
  ],
  neck: [
    [161, 350, 389, 6, 23],
    [195, 348, 397, 4, 28],
    [209, 352, 404, 1, 33],
    [233, 353, 427, -6, 40],
    [256, 350, 425, -9, 35],
  ],
  body: [
    [206, 394, 401, -1, 5],
    [219, 374, 444, -3, 34],
    [237, 342, 468, -5, 48],
    [257, 321, 477, -5, 57],
    [292, 308, 469, -4, 69],
    [320, 315, 458, -6, 64],
    [346, 315, 448, -7, 57],
    [379, 306, 437, -3, 57],
    [401, 296, 433, -4, 62],
    [433, 286, 433, -9, 65],
    [474, 280, 430, -9, 72],
    [505, 291, 427, -11, 64],
    [529, 298, 414, -14, 45],
    [555, 342, 398, -12, 26],
  ],
  upperArm: [
    [236, 330, 350, -10, 9],
    [252, 302, 343, -8, 21],
    [279, 289, 323, -7, 25],
    [321, 278, 309, -8, 22],
    [368, 276, 301, -10, 17],
    [404, 273, 286, -12, 13],
    [426, 272, 280, -7, 6],
  ],
  arm: [
    [396, 275, 281, -12, 7],
    [425, 257, 287, 1, 18],
    [446, 250, 277, 14, 15],
    [470, 244, 259, 24, 11],
    [496, 230, 252, 36, 12],
    [503, 228, 251, 39, 10],
  ],
  hand: [
    [489, 235, 249, 34, 8],
    [498, 229, 253, 38, 15],
    [508, 228, 255, 41, 15],
    [521, 225, 249, 43, 12],
    [534, 224, 242, 49, 9],
    [547, 223, 239, 51, 8],
    [554, 228, 235, 47, 4],
  ],
  knife: [
    [510, 242, 252, 47, 7],
    [534, 245, 256, 41, 7],
    [558, 251, 266, 33, 9],
    [600, 258, 274, 28, 9],
    [624, 261, 272, 21, 7],
    [634, 264, 267, 18, 2],
  ],
  sleeve: [
    [208, 444, 450, -21, 4],
    [223, 436, 484, -24, 26],
    [249, 442, 498, -33, 33],
    [275, 455, 514, -36, 35],
    [293, 466, 530, -38, 31],
    [311, 473, 518, -43, 22],
    [345, 485, 525, -46, 23],
    [362, 508, 533, -41, 14],
  ],
  forearm: [
    [315, 516, 522, -50, 6],
    [331, 521, 543, -34, 14],
    [348, 521, 555, -9, 20],
    [368, 519, 559, 20, 21],
    [390, 517, 548, 40, 17],
    [408, 506, 540, 64, 16],
    [424, 510, 540, 71, 12],
  ],
  fingers: [
    [394, 525, 534, 83, 6],
    [402, 504, 548, 92, 14],
    [411, 500, 556, 96, 16],
    [424, 510, 559, 99, 15],
    [434, 525, 552, 102, 10],
    [439, 531, 536, 101, 2],
  ],
  mantle: [
    [230, 349, 357, 26, 5],
    [239, 320, 352, 27, 9],
    [255, 303, 335, 28, 10],
    [291, 285, 316, 32, 16],
    [321, 277, 309, 33, 17],
    [351, 274, 305, 32, 18],
    [382, 278, 296, 34, 12],
    [425, 279, 283, 41, 3],
  ],
  fold: [
    [199, 424, 440, 2, 6],
    [206, 418, 444, 13, 15],
    [238, 417, 461, 23, 24],
    [276, 422, 470, 33, 27],
    [334, 431, 488, 42, 30],
    [400, 447, 503, 33, 25],
    [486, 448, 521, 5, 34],
    [542, 451, 522, -12, 36],
    [598, 457, 530, -22, 38],
    [631, 465, 535, -21, 36],
    [665, 473, 533, -12, 32],
    [703, 463, 530, -22, 34],
    [778, 477, 515, -52, 25],
    [835, 468, 506, -61, 21],
    [869, 467, 519, -55, 28],
    [895, 485, 535, -46, 19],
    [927, 520, 540, -34, 8],
    [938, 535, 539, -29, 3],
  ],
  sash: [
    [331, 421, 426, 45, 4],
    [365, 397, 430, 57, 13],
    [398, 353, 444, 61, 20],
    [430, 299, 427, 63, 22],
    [451, 272, 412, 61, 23],
    [479, 258, 391, 60, 23],
    [501, 263, 357, 56, 18],
    [522, 264, 306, 47, 14],
    [542, 265, 272, 39, 4],
  ],
  calfLeft: [
    [496, 302, 336, -15, 14],
    [521, 288, 344, -22, 31],
    [546, 285, 351, -23, 37],
    [581, 293, 358, -26, 36],
    [622, 313, 357, -24, 27],
    [646, 318, 366, -26, 26],
    [676, 323, 370, -43, 25],
    [720, 322, 376, -65, 32],
    [754, 329, 379, -73, 27],
    [806, 344, 383, -73, 19],
    [845, 353, 385, -76, 16],
    [865, 352, 382, -70, 13],
  ],
  footLeft: [
    [841, 357, 380, -72, 12],
    [858, 350, 383, -58, 16],
    [870, 335, 381, -41, 22],
    [880, 309, 375, -26, 25],
    [888, 296, 364, -19, 17],
    [892, 309, 345, -22, 8],
  ],
  calfRight: [
    [454, 398, 415, 9, 8],
    [484, 374, 433, 21, 27],
    [525, 357, 438, 40, 42],
    [559, 361, 435, 64, 38],
    [594, 359, 419, 85, 34],
    [620, 363, 422, 80, 32],
    [648, 375, 429, 65, 28],
    [695, 383, 445, 40, 34],
    [728, 389, 444, 32, 29],
    [781, 397, 439, 30, 22],
    [823, 401, 437, 33, 17],
    [860, 400, 439, 32, 16],
  ],
  footRight: [
    [842, 405, 432, 39, 14],
    [861, 398, 441, 53, 25],
    [875, 397, 453, 76, 33],
    [885, 399, 456, 88, 34],
    [894, 409, 442, 95, 23],
    [898, 423, 434, 89, 7],
  ],
};

// Interpolate sections with bounded cubic slopes. Preserve the tips and
// the small negative spaces between the arm, the torso and the book.
export function carvedPart(name: string) {
  const rings = sections[name];
  const n = rings.length - 1;
  const head = name === 'head';
  const folds = name === 'sash' || name === 'fold' || name === 'mantle';
  const sides = head ? 64 : folds ? 48 : 32;
  const rows = head ? 72 : Math.max(18, n * 4);
  const geo = grid(sides, rows, (u, v) => {
    const f = (1 - v) * n,
      i = Math.min(n - 1, Math.floor(f)),
      t = f - i;
    function value(k: number) {
      const a = rings[i][k],
        b = rings[i + 1][k];
      const m = (b - rings[Math.max(0, i - 1)][k]) * 0.5;
      const l = (rings[Math.min(n, i + 2)][k] - a) * 0.5;
      return a + (b - a) * t * t * (3 - 2 * t) + t * (1 - t) * (m * (1 - t) - l * t);
    }
    const y = value(0),
      left = value(1),
      right = value(2),
      angle = u * tau;
    const tip = v === 0 || v === 1 ? 0 : 1;
    const x = (left + right) / 2 + ((sin(angle) * (right - left)) / 2) * tip;
    const front = Math.max(0, cos(angle));
    let z = value(3) + value(4) * cos(angle) * tip;
    if (folds) z += Math.min(value(4) * 0.16, 4) * sin(angle * 8 + y * 0.019) * tip;
    if (head) {
      const ridge = (px: number, py: number, w: number, h: number) =>
        Math.exp(-(((x - px) / w) ** 2 + ((y - py) / h) ** 2));
      z +=
        front *
        (16 * ridge(355, 148, 6, 13) +
          6 * ridge(358, 171, 12, 6) +
          5 * ridge(354, 126, 23, 6) -
          5 * ridge(342, 142, 7, 6) -
          6 * ridge(373, 136, 9, 6));
    }
    return [x, -y, z];
  });
  const { position, uv, normal } = geo.attributes;
  // Back-facing sections use a narrow strip of neutral stone from the
  // lower leg. Never project a second face, fingers or lettering onto the back.
  for (let i = 0; i < position.count; i += 1) {
    const a = uv.getX(i) * tau;
    const reverse = T.MathUtils.smoothstep(-cos(a), 0, 0.55);
    const x = position.getX(i),
      y = -position.getY(i);
    uv.setXY(
      i,
      (T.MathUtils.lerp(x, 416 + sin(a) * 12, reverse) - 200) / 400,
      1 - (T.MathUtils.lerp(y, 736 + cos(y * 0.034 + a) * 37, reverse) - 90) / 870,
    );
    if (i % (sides + 1) === sides) {
      const v = new T.Vector3()
        .fromBufferAttribute(normal, i)
        .add(new T.Vector3().fromBufferAttribute(normal, i - sides))
        .normalize();
      normal.setXYZ(i, v.x, v.y, v.z);
      normal.setXYZ(i - sides, v.x, v.y, v.z);
    }
  }
  return geo;
}

export function apostleMesh() {
  const parts = Object.keys(sections).map(carvedPart);
  const book = new T.BoxGeometry(1, 1, 1);
  const { position, uv } = book.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const u = position.getX(i) + 0.5,
      v = 0.5 - position.getY(i),
      t = position.getZ(i) + 0.5;
    const x = 444 + 106 * u - 56 * v + 10 * t;
    const y = 392 + 29 * u + 109 * v + 12 * t - 14 * u * v;
    position.setXYZ(i, x, -y, 58 + 27 * t + 24 * v - 8 * u);
    uv.setXY(i, (x - 200) / 400, 1 - (y - 90) / 870);
  }
  book.computeVertexNormals();
  parts.push(book);
  const inscription = grid(72, 3, (u, v) => {
    const angle = (u - 0.5) * tau;
    return [367 + sin(angle) * (145 + 11 * v), -948 + 61 * v, cos(angle) * (115 + 11 * v)];
  });
  for (let i = 0; i < inscription.attributes.uv.count; i += 1) {
    const tx = inscription.attributes.uv;
    const a = (tx.getX(i) - 0.5) * tau,
      v = tx.getY(i);
    tx.setXY(
      i,
      cos(a) > 0 ? (151 + 119 * sin(a)) / 400 : 0.54,
      cos(a) > 0 ? 1 - (852 - v * 50) / 870 : 0.25 + 0.012 * v,
    );
  }
  parts.push(inscription);
  const mesh = mergeGeometries(parts).translate(-379, 948, 0).scale(pitch, pitch, pitch);
  mesh.computeBoundingBox();
  return mesh;
}
export function bartolomeo(b: Yard) {
  b.zone = 'retrocoro';
  b.at([apostle.x, 0, -apostle.d], PI, () => {
    b.put(apostleMesh(), 'agrate', [0, plinth, 0]);
    for (const [y, w, h, d] of [
      [0.12, 1.064, 0.28, 0.944],
      [0.286, 1.09, 0.052, 0.96],
      [0.34, 1.008, 0.058, 0.921],
      [0.96, 0.86, 1.2, 0.75],
      [1.56, 1.01, 0.084, 0.887],
      [1.625, 0.961, 0.053, 0.85],
      [1.68, 1.025, 0.057, 0.897],
      [1.74, 1.1, 0.062, 0.97],
    ]) {
      b.box('plinth', 0, y, 0, w, h, d, 0, 1.04);
    }
    for (let j = 0; j < 4; j += 1)
      b.at([0, 0, 0], (j * PI) / 2, () => {
        const z = j % 2 === 0 ? 0.376 : 0.431;
        const w = j % 2 === 0 ? 0.28 : 0.23;
        b.box('plinth', 0, 0.91, z, w * 2, 0.94, 0.024, 0, 0.9);
        sides((s) => {
          b.box('plinth', w * s, 0.91, z, 0.034, 0.932, 0.06);
          b.box('plinth', 0, 0.91 + s * 0.464, z, w * 2, 0.033, 0.06);
          b.box('plinth', s * (w + 0.086), 0.954, z, 0.084, 1.145, 0.076);
          const scroll = grid(36, 8, (u, v) => {
            const a = u * PI * 2.8;
            const r = 0.087 - 0.074 * u + 0.021 * cos(v * tau);
            return [s * (w + 0.09) + 0.036 * sin(v * tau), 1.307 + r * cos(a), z + 0.061 + r * sin(a)];
          });
          b.put(scroll, 'plinth', [0, 0, 0]);
        });
      });
  });
}
