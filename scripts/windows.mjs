import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
// Carlo Dell'Orto, CC BY-SA 3.0 and Ludvig14, CC BY-SA 4.0. See public/credits.txt. Locations in a 430px wide proof.
// Cut panes independently so occluded sculpture and space between stone mullions are excluded.
const slots = [
  [
    'Vecchio',
    [
      [14, 126, 49, 21, 130, 661],
      [165, 266, 49, 166, 267, 661],
      [309, 410, 50, 306, 410, 661],
    ],
  ],
  [
    'Glorie',
    [
      [82, 152, 43, 69, 147, 283],
      [182, 253, 44, 180, 259, 283],
      [284, 354, 44, 291, 370, 283],
    ],
  ],
  [
    'Giuseppe',
    [
      [41, 137, 116, 38, 133, 257],
      [175, 270, 116, 175, 270, 257],
      [309, 404, 119, 311, 405, 264],
    ],
  ],
  ['Nuovo', [[86, 339, 1, 9, 418, 266]]],
  [
    'Apocalisse',
    [
      [27, 88, 96, 0, 56, 270],
      [99, 155, 96, 71, 128, 270],
      [178, 236, 96, 159, 217, 270],
      [247, 306, 96, 238, 296, 270],
      [334, 390, 96, 330, 393, 270],
    ],
  ],
  [
    'Testamento',
    [
      [10, 130, 16, 2, 130, 211],
      [185, 304, 16, 190, 311, 211],
      [339, 429, 16, 346, 429, 211],
    ],
  ],
  // Additional photographic registers. The proof width here is 215, so
  // multiply by two for the common sampler. V32 spans two adjoining slots.
  ...[
    [
      'W128026979',
      [
        [11, 62, 0, 12, 62, 306],
        [83, 134, 0, 84, 134, 306],
        [156, 206, 0, 156, 206, 306],
      ],
    ],
    [
      'W128030384',
      [
        [17, 61, 137, 19, 65, 919],
        [82, 126, 165, 86, 133, 919],
        [145, 190, 136, 153, 199, 919],
      ],
    ],
    [
      'W128027539',
      [
        [10, 61, 1, 11, 62, 408],
        [83, 133, 10, 84, 134, 408],
        [155, 205, 2, 155, 206, 408],
      ],
    ],
    [
      'W128031413',
      [
        [14, 63, 112, 16, 64, 474],
        [84, 133, 139, 85, 132, 420],
        [154, 200, 112, 153, 198, 474],
      ],
    ],
    [
      'W25478516',
      [
        [17, 58, 0, 16, 59, 320],
        [75, 115, 0, 78, 121, 320],
        [132, 172, 0, 141, 183, 320],
      ],
    ],
    // Slot 11 is the lower half of V32. Two further slots hold V14 and the top of V37.
    [
      'W25478513',
      [
        [1, 41, 2, 1, 40, 309],
        [57, 99, 2, 56, 98, 309],
        [114, 155, 2, 113, 156, 309],
        [171, 213, 2, 169, 213, 309],
      ],
    ],
    [
      'W25478517',
      [
        [47, 77, 46, 40, 76, 246],
        [95, 123, 46, 93, 128, 246],
        [139, 171, 43, 143, 178, 246],
      ],
    ],
  ].map(([name, boxes]) => [name, boxes.map((row) => row.map((v) => 2 * v))]),
];
// Stitch V10 on the bottom of the execution scene and just under the
// Medici arms. Drop the foreground rail and overlapping glass.
slots.push(
  [
    'W25688049',
    [
      [31, 105, 17, 10, 86, 485],
      [128, 201, 17, 108, 185, 485],
      [224, 297, 17, 207, 285, 485],
      [319, 393, 17, 309, 385, 485],
    ],
  ],
  [
    'W25688047',
    [
      [121, 162, 90, 113, 155, 274],
      [175, 216, 90, 169, 210, 274],
      [228, 269, 90, 224, 265, 274],
      [281, 322, 90, 278, 321, 274],
    ],
  ],
);
slots.push([
  'W25688048',
  [
    [29, 105, 7, 26, 104, 424],
    [129, 206, 8, 128, 205, 424],
    [230, 305, 13, 229, 305, 424],
    [331, 408, 6, 330, 407, 424],
  ],
]);
const w = 1024,
  h = 1280;
const output = Buffer.alloc(w * h * 16 * 3);
const registers = [];
for (const [n, [label, boxes]] of slots.entries()) {
  const { data, info } = await sharp('references/' + label + '.jpg')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const slot = Math.min(15, n >= 11 ? n + 1 : n);
  const top = n === 14 ? 702 : 0;
  const rows = n === 7 ? 2 * h : n === 15 ? 702 : h - top;
  if (slot >= 14) registers.push({ source: label, slot, top, rows, boxes });
  for (let i = 0; i < w; i += 1)
    for (let j = 0; j < rows; j += 1) {
      const a = (i * boxes.length) / w;
      const [l, r, y, L, R, Y] = boxes[Math.floor(a)];
      const f = j / (rows - 1),
        u = a % 1;
      const v = (f * (r - l)) / ((R - L) * (1 - f) + (r - l) * f);
      const sx = Math.floor(
        (((l * (1 - u) + u * r) * (1 - v) + (L * (1 - u) + u * R) * v) * info.width) / 430,
      );
      const sy = Math.floor(((y * (1 - v) + Y * v) * info.width) / 430);
      const k = (i + (slot % 4) * w + (Math.floor(slot / 4) * h + j + top) * w * 4) * 3;
      if (u > 0.018 && u < 0.982)
        data.copy(output, k, (sy * info.width + sx) * 3, (sy * info.width + sx) * 3 + 3);
    }
}
await sharp(output, { raw: { width: w * 4, height: h * 4, channels: 3 } })
  .webp({ quality: 93 })
  .toFile('public/assets/vetrate.webp');
await writeFile(
  'research/detail/san-giacomo.json',
  JSON.stringify({ proof: 430, cell: [w, h], registers }, null, 2) + '\n',
);
