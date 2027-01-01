// Yair Haklai, Exterior of the Duomo (Milan) – Statues-2, CC BY-SA 4.0.
// Slabs only. Coordinates on a 600 px proof, excluding mortar, figures and plinths.
import sharp from 'sharp';
import fs from 'node:fs/promises';
const cuts = [
  [4, 21, 47, 38, 45],
  [53, 37, 108, 57, 49],
  [4, 89, 45, 103, 39],
  [19, 144, 52, 154, 39],
  [32, 193, 103, 216, 51],
  [4, 253, 36, 264, 32],
  [22, 301, 99, 324, 30],
  [49, 350, 93, 362, 28],
  [4, 401, 29, 409, 35],
  [38, 411, 92, 424, 38],
  [3, 454, 86, 474, 27],
  [38, 501, 90, 515, 27],
  [32, 543, 86, 555, 50],
  [4, 601, 49, 612, 52],
  [4, 663, 44, 673, 53],
  [4, 737, 74, 752, 40],
  [416, 5, 487, 28, 17],
  [416, 32, 450, 44, 40],
  [414, 91, 483, 117, 28],
  [412, 128, 458, 144, 21],
  [426, 186, 465, 199, 19],
  [209, 49, 254, 28, 42],
  [208, 106, 251, 85, 38],
  [209, 166, 251, 146, 26],
  [277, 603, 308, 592, 49],
  [317, 593, 354, 603, 49],
  [312, 700, 352, 709, 24],
  [275, 767, 306, 758, 29],
  [561, 85, 596, 96, 58],
  [559, 168, 595, 176, 41],
  [559, 244, 592, 252, 48],
  [559, 306, 596, 314, 58],
];
// Left and right flanks of four additional photographs, proof width 390.
// UVs only sample clear masonry off the contours of the tall statues.
const additional = [
  [
    'W110512315',
    [
      [154, 44, 183, 52, 21],
      [160, 175, 184, 182, 26],
      [160, 307, 183, 304, 25],
      [195, 405, 217, 397, 32],
    ],
  ],
  [
    'W110512427',
    [
      [152, 16, 201, 24, 34],
      [171, 98, 207, 109, 29],
      [183, 268, 213, 274, 37],
      [225, 373, 254, 361, 23],
    ],
  ],
  [
    'W110524018',
    [
      [161, 21, 207, 19, 34],
      [155, 113, 198, 108, 24],
      [179, 248, 228, 244, 44],
      [161, 411, 206, 407, 36],
    ],
  ],
  [
    'W110524062',
    [
      [24, 13, 65, 26, 28],
      [227, 53, 257, 62, 32],
      [192, 281, 221, 291, 34],
      [206, 374, 233, 379, 31],
    ],
  ],
];
// Low wall courses underneath the glazing, from Gerda Arendt's CC0 image.
// Keep the warm bands, grey inclusions and pink blocks in separate cells.
const aisle = [
  'W178827655',
  1050,
  [
    [790, 104, 861, 88, 39],
    [882, 84, 952, 67, 43],
    [965, 71, 1033, 56, 43],
    [786, 160, 856, 147, 38],
    [886, 144, 951, 135, 46],
    [972, 129, 1038, 112, 47],
    [780, 222, 843, 207, 37],
    [873, 208, 940, 196, 49],
    [953, 196, 1030, 177, 43],
    [798, 271, 861, 268, 40],
    [870, 269, 947, 264, 44],
    [959, 263, 1039, 256, 38],
    [773, 329, 834, 330, 37],
    [861, 325, 941, 323, 38],
    [861, 386, 942, 392, 41],
    [947, 390, 1024, 397, 38],
  ],
];
const fields = [['W110512174', 600, cuts], ...additional.map(([key, rows]) => [key, 390, rows]), aisle];
const input = new Map();
for (const [file] of fields)
  input.set(
    file,
    await sharp('references/' + file + '.jpg')
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
  );
const all = fields.flatMap(([file, proof, rectangles]) =>
  rectangles.map((rect) => [file, proof, rect]),
);
const w = 384;
const h = 192;
const atlas = Buffer.alloc(8 * w * 8 * h * 3);
for (const [i, [file, proof, [l, y, r, y1, depth]]] of all.entries()) {
  const { data, info } = input.get(file);
  const scale = info.width / proof;
  const samples = [];
  const mean = [0, 0, 0];
  for (let j = 0; j < h; j += 1) {
    for (let k = 0; k < w; k += 1) {
      const u = k / (w - 1);
      const row = scale * (y + (y1 - y) * u + (j * depth) / h);
      const col = scale * (l + (r - l) * u);
      const index = 3 * (Math.floor(row) * info.width + Math.floor(col));
      for (let c = 0; c < 3; c += 1) {
        const a = index + c;
        const dx = col % 1;
        const dy = row % 1;
        const next = a + 3 * info.width;
        const value =
          (data[a] * (1 - dx) + data[a + 3] * dx) * (1 - dy) +
          (data[next] * (1 - dx) + data[next + 3] * dx) * dy;
        mean[c] += value / (w * h);
        samples.push(value);
      }
    }
  }
  const grey = mean.reduce((s, v) => s + v, 0) / 3;
  // Keep each slab's own hue and veining. Remove most of the exposure variation.
  for (const [j, value] of samples.entries()) {
    const row = Math.floor(j / (w * 3));
    const pixel = 3 * w * ((i % 8) + (Math.floor(i / 8) * h + row) * 8) + (j % (w * 3));
    atlas[pixel] = Math.min(
      253,
      Math.max(
        70,
        [219, 213, 208][j % 3] +
          (grey - 163) * 0.81 +
          (mean[j % 3] - grey) * 1.18 +
          (value - mean[j % 3]) * 1.38,
      ),
    );
  }
}
await sharp(atlas, { raw: { width: w * 8, height: h * 8, channels: 3 } })
  .webp({ quality: 96 })
  .toFile('public/assets/ashlar.webp');
await fs.writeFile(
  'research/detail/stone.json',
  JSON.stringify(
    {
      file: 'W110512174',
      width: 600,
      fields: ['left', 'topLeft', 'right', 'topRight', 'height'],
      cuts,
      additional,
      additionalWidth: 390,
      aisle,
    },
    null,
    2,
  ) + '\n',
);
