// South transept, west wall, V09. Reference coordinates are in a 981 × 1424
// proof of Daniel Case's W53644291. Profiles and projection derived under
// CC BY-SA 3.0, see public/credits.txt. Depth is an estimate, not a scan.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { grid, type Yard, PI, sin, cos, sides } from './masonry.ts';

type Section = [number, number, number, number, number];
type Quad = [number, number, number, number, number, number, number, number];
type Field = [number, number, number, number] | Quad;
const pitch = 0.0092;
// Calibrated against the shafts and inscriptions in two additional views.
// Keep the reference pixels for UVs and only adjust the measured spans.
export const plinth = { general: 164, seated: 90, left: -204, right: 214, relief: 390, garland: 320 };
const width = 981;
const height = 1424;
export const casts = {
  general: [
    [827, 429, 440, 7, 4],
    [831, 422, 448, 13, 4],
    [841, 419, 450, 16, 7],
    [854, 421, 448, 14, 9],
    [864, 424, 450, 16, 8],
    [868, 422, 466, 17, 5],
    [878, 413, 479, 25, 4],
    [891, 400, 485, 30, 5],
    [911, 394, 486, 34, 4],
    [931, 392, 490, 33, 2],
    [953, 385, 501, 30, 2],
    [972, 379, 515, 32, 4],
    [993, 380, 521, 38, 8],
    [1004, 388, 521, 41, 9],
    [1016, 390, 509, 42, 8],
    [1038, 391, 516, 43, 9],
    [1065, 392, 519, 38, 6],
    [1094, 395, 519, 31, 4],
    [1111, 399, 515, 30, 2],
    [1122, 406, 514, 28, 1],
    [1127, 475, 510, 9, 1],
  ],
  // Seated figures are traced at 390 × 587 on W1584359 and W1584354.
  // Diameters along the viewing axis are in modelling units.
  militia: [
    [70, 155, 160, 3, 1],
    [80, 151, 181, 8, 3],
    [87, 142, 196, 12, 3],
    [101, 137, 202, 14, 3],
    [118, 137, 204, 14, 5],
    [133, 145, 196, 13, 5],
    [143, 154, 194, 12, 3],
    [148, 156, 247, 16, 3],
    [157, 153, 268, 20, 3],
    [168, 137, 273, 24, 3],
    [184, 132, 279, 26, 4],
    [200, 121, 277, 29, 4],
    [219, 126, 277, 28, 4],
    [237, 124, 281, 30, 5],
    [256, 122, 282, 30, 7],
    [270, 123, 283, 29, 5],
    [284, 134, 286, 29, 5],
    [290, 163, 289, 28, 4],
    [309, 166, 296, 30, 5],
    [319, 137, 299, 32, 8],
    [335, 131, 305, 35, 10],
    [351, 128, 310, 37, 13],
    [368, 120, 315, 39, 16],
    [387, 108, 311, 40, 18],
    [411, 111, 303, 40, 15],
    [432, 112, 301, 38, 14],
    [452, 122, 299, 34, 12],
    [474, 141, 296, 30, 9],
    [492, 137, 292, 29, 7],
    [510, 126, 288, 26, 6],
    [522, 123, 286, 26, 4],
    [532, 127, 282, 28, 1],
  ],
  peace: [
    [79, 198, 223, 6, 2],
    [88, 184, 234, 11, 3],
    [102, 179, 241, 13, 4],
    [120, 179, 243, 14, 5],
    [131, 184, 235, 13, 5],
    [151, 194, 231, 12, 4],
    [159, 181, 250, 19, 4],
    [173, 163, 268, 23, 5],
    [190, 162, 275, 25, 5],
    [212, 163, 278, 27, 7],
    [233, 161, 279, 28, 7],
    [251, 157, 281, 28, 6],
    [270, 153, 283, 30, 8],
    [289, 149, 286, 32, 12],
    [305, 145, 312, 36, 14],
    [319, 143, 322, 39, 16],
    [334, 140, 332, 41, 17],
    [353, 144, 341, 40, 17],
    [370, 155, 339, 40, 15],
    [388, 159, 333, 38, 13],
    [411, 162, 322, 35, 12],
    [430, 161, 314, 31, 9],
    [447, 149, 310, 30, 8],
    [466, 139, 317, 26, 7],
    [486, 133, 322, 26, 6],
    [510, 124, 323, 29, 4],
    [530, 120, 326, 30, 3],
    [539, 121, 325, 31, 1],
  ],
  upperLeft: [
    [553, 98, 106, 6, 1],
    [561, 94, 112, 10, 3],
    [575, 97, 115, 9, 1],
    [587, 101, 113, 8, 0],
    [594, 87, 124, 15, 3],
    [608, 83, 132, 19, 2],
    [627, 89, 131, 19, 1],
    [644, 85, 121, 18, 2],
    [664, 84, 121, 15, 1],
    [686, 83, 120, 18, 2],
    [709, 78, 115, 19, 1],
  ],
  upperRight: [
    [501, 839, 847, 4, 0],
    [508, 832, 852, 11, 3],
    [522, 828, 854, 12, 3],
    [539, 834, 850, 9, 1],
    [546, 823, 871, 18, 1],
    [555, 818, 881, 19, 2],
    [575, 823, 868, 18, 4],
    [594, 821, 871, 20, 1],
    [607, 819, 872, 21, 3],
    [624, 816, 874, 22, 4],
    [648, 820, 875, 18, 5],
    [676, 821, 878, 18, 3],
    [692, 817, 883, 19, 2],
  ],
} satisfies Record<string, Section[]>;

// Swept sections follow each figure's changing centre and cross section.
// A front and a return meet at their silhouette. Back details are unknown.
export function cast(name: keyof typeof casts) {
  const profile = casts[name];
  const first = profile[0][0],
    last = profile.at(-1)![0];
  const upper = name.startsWith('upper');
  const close = name === 'militia' || name === 'peace';
  const scale = close ? 0.494 : 1;
  const origin =
    name === 'militia'
      ? 208
      : name === 'peace'
        ? 222
        : name === 'general'
          ? 451
          : (profile[0][1] + profile.at(-1)![2]) / 2;
  const count = upper ? 28 : 48;
  const shape = grid(count, upper ? 42 : 86, (u, v) => {
    const y = first + (last - first) * (1 - v);
    let k = 1;
    while (k < profile.length - 1 && profile[k][0] < y) k += 1;
    const a = profile[k - 1],
      b = profile[k];
    const t = (y - a[0]) / (b[0] - a[0]);
    const [, left, right, r, offset] = a.map((n, j) => n + (b[j] - n) * t);
    const angle = (u - 0.5) * 2 * PI;
    const s = sin(angle),
      c = cos(angle);
    const x = (left + right) / 2 + (s * (right - left)) / 2;
    const drapery = (1 - v) * sin(angle * 11 + v * 5) * 0.084;
    const knee = name === 'peace' ? -0.36 : name === 'militia' ? -0.72 : 0.35;
    const other = close ? 0.62 * Math.exp(-(((s - 0.54) / 0.24) ** 2 + ((v - 0.29) / 0.16) ** 2)) : 0;
    const leg = other + Math.exp(-(((s - knee) / 0.31) ** 2 + ((v - 0.31) / 0.21) ** 2));
    const end = Math.min(1, v * 86, (1 - v) * 86);
    const z = offset + r * (c * (1 + drapery) + Math.max(c, 0) * leg * 0.48) * end;
    return [(x - origin) * scale, (last - y) * scale, z];
  });
  const uv = shape.getAttribute('uv'),
    pos = shape.getAttribute('position');
  for (let i = 0; i < uv.count; i++) {
    const x = pos.getX(i) / scale + origin;
    const y = last - pos.getY(i) / scale;
    if (close) {
      uv.setXY(i, (name === 'peace' ? 0.5 : 0) + x / 780, 1 - (y * 1542) / 587 / 2048);
      continue;
    }
    uv.setXY(i, x / width, 1 - y / height);
  }
  if (close) shape.scale(0.96, 0.919, 1);
  else if (name === 'general') shape.scale(1, 0.982, 1);
  return shape;
}

function sample(g: T.BufferGeometry, field: Field) {
  const [l, t, r, b] = field;
  const [x0, y0, x1, y1, x2, y2, x3, y3] = field.length === 4 ? [l, t, r, t, l, b, r, b] : field;
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    const x = (1 - u) * (x0 * v + x2 * (1 - v)) + u * (x1 * v + x3 * (1 - v));
    const y = (1 - u) * (y0 * v + y2 * (1 - v)) + u * (y1 * v + y3 * (1 - v));
    uv.setXY(i, x / width, 1 - y / height);
  }
  return g;
}

// Keep the sculptures and architecture in three batches. The six shafts
// have separate veining, tapers, square bases and turned mouldings.
export function medeghino(b: Yard) {
  const stone: T.BufferGeometry[] = [],
    metal: T.BufferGeometry[] = [],
    closeups: T.BufferGeometry[] = [];
  const white: Field = [372, 1158, 502, 1233];
  const grey: Field = [386, 549, 528, 652];
  const edge: Field = [349, 1248, 487, 1281];
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    field: Field = white,
    angle = 0,
  ) {
    const piece = sample(new T.BoxGeometry(w, h, d), field);
    stone.push(piece.rotateZ(angle).translate(x, y + h / 2, z - d / 2));
  }
  function cylinder(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    field: Field,
    top = 1,
    bronze = false,
  ) {
    const g = grid(32, 1, (u, v) => [
      r * (1 + (top - 1) * v) * sin((u - 0.5) * PI * 2),
      v * h,
      r * (1 + (top - 1) * v) * cos((u - 0.5) * PI * 2),
    ]);
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + 0.49 * sin((uv.getX(i) - 0.5) * 2 * PI));
    (bronze ? metal : stone).push(sample(g, field).translate(x, y, z));
  }
  const plaque = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    field: Field,
    rise: number,
    bronze = false,
  ) => {
    const relief = grid(30, 20, (u, v) => {
      const border = Math.min(1, Math.min(u, v, 1 - u, 1 - v) * 12);
      const folds = 0.56 + 0.19 * sin(19 * u + 4 * v) * cos(12 * v) + 0.2 * cos(u * 9 - v * 6);
      return [(u - 0.5) * w, h * v, rise * border * folds];
    });
    (bronze ? metal : stone).push(sample(relief, field).translate(x, y, z));
  };
  block(0, 0, 186, 881, 13, 188, edge);
  block(0, 13, 44, 789, 554, 47);
  block(0, 13, 70, 778, 37, 57, edge);
  block(0, 50, 67, 310, 90, 36);
  block(0, 140, 136, 303, 14, 110, edge);
  block(0, 154, 128, 274, 10, 109);
  block(0, 164, 57, 205, 325, 19);
  block(0, 469, 69, 177, 12, 14, edge);
  block(0, 478, 84, 261, 34, 50);
  block(0, 511, 136, 274, 11, 127, edge);
  block(0, 522, 127, 257, 13, 112);
  block(0, 535, 126, 264, 17, 111, [320, 741, 562, 729, 320, 753, 562, 740]);
  block(0, 552, 140, 291, 12, 131, edge);
  block(0, 564, 151, 305, 12, 143);
  block(0, 576, 70, 653, 196, 74, grey);
  block(0, 593, 79, 222, 161, 17, edge);
  block(0, 601, 86, 196, 142, 8, white);
  block(0, 609, 87, 177, 125, 3, grey);
  block(0, 772, 91, 670, 20, 90, edge);
  block(0, 792, 83, 324, 17, 72, grey);
  block(0, 807, 53, 280, 179, 55, grey);
  block(0, 810, 66, 185, 163, 18, edge);
  plaque(0, 818, 67, 163, 146, [381, 342, 537, 325, 379, 484, 538, 469], 15, true);
  block(0, 986, 81, 352, 15, 84, edge);
  block(0, 1001, 92, 375, 17, 96, grey);

  const left: Field[] = [
    [317, 813, 337, 813, 312, 1088, 339, 1089],
    [132, 823, 155, 821, 126, 1085, 154, 1087],
    [101, 784, 118, 779, 98, 1080, 119, 1080],
  ];
  const right: Field[] = [
    [545, 810, 568, 808, 541, 1092, 574, 1092],
    [750, 799, 779, 796, 749, 1094, 785, 1094],
    [834, 757, 860, 756, 826, 1093, 868, 1093],
  ];
  sides((s) => {
    const west = s < 0,
      x = 216 * s;
    block(82 * s, 164, 71, 12, 307, 18, edge);
    block(96 * s, 164, 66, 10, 311, 12);
    const seat = west ? plinth.left : plinth.right;
    block(seat, 13, 152, 106, 63, 126, edge);
    block(seat, 76, 157, 110, 8, 121);
    block(seat, 84, 154, 107, 6, 128, grey);
    block(x, 90, 55, 135, 418, 17, white);
    block(x, plinth.relief - 9, 64, 121, 88, 14, edge);
    if (west) plaque(x, plinth.relief, 65, 104, 68, [215, 838, 300, 835, 214, 900, 298, 899], 9, true);
    plaque(
      x,
      plinth.garland,
      57,
      116,
      48,
      west ? [205, 937, 291, 933, 204, 978, 291, 976] : [610, 930, 721, 926, 610, 971, 721, 970],
      6,
      true,
    );
    const panel = 214 * s;
    block(panel, 600, 79, 160, 155, 13, edge);
    block(
      panel,
      609,
      82,
      147,
      137,
      5,
      west ? [204, 564, 317, 556, 204, 672, 317, 663] : [602, 538, 726, 528, 602, 651, 726, 639],
    );
    block(120 * s, 577, 86, 25, 193, 27, grey);
    block(322 * s, 576, 89, 28, 196, 26, edge);
    block(114 * s, 808, 78, 35, 178, 27, white);
    block(114 * s, 801, 85, 51, 16, 31, edge);
    block(114 * s, 966, 86, 47, 15, 42, edge);
    block(87 * s, 1033, 64, 179, 13, 67, edge, -s * 0.31);
    block(75 * s, 1026, 51, 137, 12, 56, grey, -s * 0.31);
    const wing = grid(32, 16, (u, v) => {
      const slope = 42 + 134 * (1 - u) ** 2.4 + 33 * u ** 7;
      return [s * (133 + 195 * u), v * slope, 19 * sin(PI * v) + 13 * cos(PI * u)];
    });
    sample(
      wing,
      west ? [322, 368, 168, 451, 333, 503, 167, 508] : [589, 330, 779, 399, 586, 478, 778, 462],
    );
    stone.push(wing.translate(0, 792, 51));
    for (let i = 0; i < 13; i++) {
      const u = i / 13;
      const y = 815 + 109 * (1 - u) ** 2.45 + 29 * u ** 8;
      stone.push(
        sample(new T.SphereGeometry(9 - i * 0.16, 10, 7), grey).translate(s * (146 + 167 * u), y, 71),
      );
    }
    const volute = grid(40, 9, (u, v) => {
      const a = PI * (1.63 - 3.4 * u),
        r = 31 - 26 * u;
      return [
        s * (r + 5 * cos(2 * PI * v)) * cos(a),
        (r + 5 * cos(2 * PI * v)) * sin(a),
        6 * sin(2 * PI * v),
      ];
    });
    stone.push(sample(volute, white).translate(s * 304, 842, 79));

    for (const [i, shaft] of (west ? left : right).entries()) {
      const a = [121, 317, 395][i] * s,
        z = [104, 91, 50][i],
        r = [18, 18, 21][i],
        base = i === 2 ? 180 : 197;
      const h = i === 2 ? 348 : 292;
      block(a, 13, z + 48, 87, 21, z + 48, edge);
      block(a, 34, z + 41, 79, 12, z + 41);
      block(a, 46, z + 31, 58, 108, z + 31, white);
      block(a, 154, z + 41, 77, 9, z + 41, edge);
      block(a, 163, z + 39, 68, 10, z + 39);
      block(a, 173, z + 29, 52, base - 173, z + 18, edge);
      cylinder(a, base - 6, z, r + 8, 7, white, 0.87);
      cylinder(a, base, z, r + 5, 5, edge, 0.8);
      cylinder(a, base + 5, z, r, h - 10, shaft, 0.87);
      cylinder(a, base + h - 6, z, r, 6, white, 1.16);
      cylinder(a, base + h, z, r + 2, 11, edge, 1.37);
      block(a, base + h + 11, z + 31, 61, 10, 62, white);
      if (i === 2) block(a, base + h + 21, z + 33, 76, 27, 74, edge);
      else if (i === 1) {
        block(a, 508, 121, 63, 48, 110);
        block(a, 556, 138, 89, 20, 143, edge);
        block(a, 576, 146, 112, 14, 149);
      }
    }
    block(238 * s, 492, 89, 180, 14, 76, edge);
    block(231 * s, 506, 94, 191, 19, 99, white);
    block(225 * s, 525, 99, 177, 28, 99, grey);
    block(226 * s, 553, 111, 186, 13, 112, edge);
    block(226 * s, 566, 124, 193, 10, 125, white);
    const urn: Field = west ? [138, 577, 149, 642] : [752, 554, 766, 628];
    for (const [y, rad, top, h] of [
      [0, 25, 0.74, 12],
      [12, 15, 1.3, 11],
      [23, 19, 0.47, 18],
      [41, 9, 1.67, 13],
      [54, 15, 0.43, 51],
      [105, 8, 1.32, 9],
      [114, 12, 0.42, 24],
      [138, 6, 1.64, 13],
      [151, 10, 0.06, 24],
    ]) {
      cylinder(s * 317, 590 + y, 98, rad, h, urn, top, true);
      cylinder(s * 308, 858 + y * 0.823, 48, rad * 0.84, h * 0.823, edge, top);
    }
  });
  // The crest and two supporting figures are separate from the window.
  const crest = grid(38, 32, (u, v) => {
    const span = Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 2));
    return [(u - 0.5) * 118 * span, v * 203, 48 * span * sin(PI * u)];
  });
  const front = crest.getAttribute('position'),
    uv = crest.getAttribute('uv');
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (458 + front.getX(i) * 0.93) / width, 1 - (267 - front.getY(i) * 0.96) / height);
  stone.push(crest.translate(0, 1020, 57));
  sides((s) => {
    const putto = grid(26, 16, (u, v) => {
      const h = 40 + 67 * Math.exp(-(((u - 0.4) / 0.21) ** 2));
      return [s * (34 + 108 * u), v * h - 25 * u, 20 * sin(PI * v)];
    });
    const pos = putto.getAttribute('position'),
      map = putto.getAttribute('uv');
    for (let i = 0; i < map.count; i++)
      map.setXY(i, (458 + pos.getX(i)) / width, 1 - (251 - pos.getY(i) - s * 10) / height);
    stone.push(putto.translate(0, 1051, 43));
  });
  for (const [id, x, y, z] of [
    ['general', 5, plinth.general, 94],
    ['militia', plinth.left, plinth.seated, 111],
    ['peace', plinth.right, plinth.seated, 112],
    ['upperLeft', -379, 576, 45],
    ['upperRight', 375, 576, 45],
  ] as const)
    (id === 'peace' || id === 'militia' ? closeups : metal).push(cast(id).translate(x, y, z));

  // The projecting bouquet and baton are free-standing geometry. Their
  // attachment points follow the hand in each close view.
  const flowers = grid(32, 24, (u, v) => {
    const a = u * PI * 2;
    const flare = Math.exp(-(((v - 0.75) / 0.24) ** 2));
    const r = (6.4 + 7.9 * flare + flare * 2 * cos(7 * a)) * Math.min(1, (1 - v) * 7);
    return [-(v * 49), -13 * v + r * sin(a), v * 20 + r * cos(a)];
  });
  const petal = flowers.getAttribute('position'),
    flowerMap = flowers.getAttribute('uv');
  for (let i = 0; i < flowerMap.count; i++)
    flowerMap.setXY(
      i,
      0.5 + (151 + petal.getX(i) * 2) / 780,
      1 - ((307 - petal.getY(i) * 2) * 1542) / 587 / 2048,
    );
  closeups.push(flowers.translate(179, 193, 142));
  const baton = grid(18, 12, (u, v) => {
    const angle = u * 2 * PI;
    const radius = 3.65 - 0.76 * v,
      ridge = radius * cos(angle) * 0.7071;
    return [-232 + 34 * v + ridge, 142 + 33 * v - ridge, 180 - 30 * v + radius * sin(angle)];
  });
  const bronze = baton.getAttribute('uv');
  for (let i = 0; i < bronze.count; i++) {
    const lateral = cos(bronze.getX(i) * 2 * PI) * 3.1;
    const v = bronze.getY(i);
    bronze.setXY(i, (151 + 62 * v + lateral) / 780, 1 - ((414 - 64 * v + lateral) * 1542) / 587 / 2048);
  }
  closeups.push(baton);
  // River panel and the sculptor's inscription under the projecting cornice.
  const panel = grid(38, 20, (u, v) => [
    (u - 0.5) * 104,
    v * 68,
    3.2 * sin(v * PI) * sin(u * PI) * (1 + sin(17 * u + v * 4)),
  ]);
  closeups.push(sample(panel, [3, 1077, 488, 1420]).translate(216, plinth.relief, 66));
  const signed = sample(new T.PlaneGeometry(126, 59), [493, 1077, 978, 1420]);
  closeups.push(signed.rotateX(PI / 2).translate(0, 510.7, 104));
  b.zone = 'medeghino';
  b.at([36, 0, -80.11], PI, () => {
    for (const [parts, paint] of [
      [stone, 'breccia'],
      [metal, 'patina'],
      [closeups, 'allegorie'],
    ] as const) {
      const mesh = mergeGeometries(parts, false);
      mesh.scale(pitch, pitch, pitch);
      b.put(mesh, paint, [0, 0, 0]);
    }
  });
}
