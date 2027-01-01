// North wall: Giovanni Dall'Orto, Attribution. Floor: Alaexis, CC BY-SA 4.0.
// Proof coordinates clockwise from top left, by row. Leave the partly
// sunlit twins out. A dark border returns down the wall past the goat.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
const cuts = [
  [
    'W2149048',
    445,
    0,
    0,
    768,
    768,
    [
      [45, 16],
      [379, 34],
      [18, 368],
      [429, 370],
    ],
  ],
  [
    'W2149062',
    380,
    768,
    0,
    256,
    512,
    [
      [102, 264],
      [302, 264],
      [96, 499],
      [308, 499],
    ],
  ],
  [
    'W148615931',
    480,
    768,
    512,
    128,
    128,
    [
      [40, 35],
      [64, 52],
      [30, 65],
      [54, 79],
    ],
  ],
  [
    'W148615931',
    480,
    896,
    512,
    128,
    128,
    [
      [234, 186],
      [280, 222],
      [212, 218],
      [255, 257],
    ],
  ],
];
const atlas = Buffer.alloc(1024 * 768 * 3, 187);
for (const [file, proof, left, top, w, h, quad] of cuts) {
  const { data, info } = await sharp('references/' + file + '.jpg')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const scale = info.width / proof;
  for (let i = 0; i < h; i++)
    for (let j = 0; j < w; j++) {
      const u = j / (w - 1),
        v = i / (h - 1);
      const point = (k) =>
        Math.round(
          scale *
            ((1 - v) * ((1 - u) * quad[0][k] + u * quad[1][k]) +
              v * ((1 - u) * quad[2][k] + u * quad[3][k])),
        );
      const x = point(0),
        y = point(1);
      if (x < 0 || x >= info.width || y < 0 || y >= info.height) throw Error(file);
      const o = 3 * ((top + i) * 1024 + left + j),
        src = (y * info.width + x) * 3;
      data.copy(atlas, o, src, src + 3);
    }
}
await sharp(atlas, { raw: { width: 1024, height: 768, channels: 3 } })
  .webp({ quality: 97 })
  .toFile('public/assets/meridian.webp');
await writeFile('research/detail/meridian.json', JSON.stringify({ cuts }, null, 2) + '\n');
