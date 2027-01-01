// Gerda Arendt, CC0. Four corners in a 736px proof. Rectify the glass
// independently of the two carved tablets. Suppress the pin-point flash.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
const file = 'W178827655';
const shots = [
  [
    'banner',
    0,
    0,
    768,
    1344,
    [
      [282, 94],
      [407, 58],
      [289, 291],
      [408, 299],
    ],
  ],
  [
    'monogram',
    768,
    0,
    512,
    800,
    [
      [439, 126],
      [524, 117],
      [441, 219],
      [521, 218],
    ],
  ],
  [
    'recess',
    768,
    800,
    320,
    544,
    [
      [234, 161],
      [274, 155],
      [238, 243],
      [274, 240],
    ],
  ],
];
const { data, info } = await sharp('references/' + file + '.jpg')
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const out = Buffer.alloc(1280 * 1344 * 3, 30);
const mix = (a, b, t) => a + (b - a) * t;
for (const [name, left, top, w, h, [a, b, c, d]] of shots) {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = i / (w - 1),
        v = j / (h - 1);
      const point = (k) => mix(mix(a[k], b[k], u), mix(c[k], d[k], u), v);
      const x = point(0),
        y = point(1);
      const source =
        (Math.round((y * info.width) / 736) * info.width + Math.round((x * info.width) / 736)) * 3;
      const dst = ((j + top) * 1280 + i + left) * 3;
      const glare = Math.hypot(x - 341.5, y - 213.9) < 5;
      for (let k = 0; k < 3; k++) {
        const val = glare ? (data[source + k - 153] + data[source + k + 153]) / 2 : data[source + k];
        out[dst + k] = Math.min(252, val * (name === 'banner' ? 1.87 : 1.18));
      }
    }
}
await sharp(out, { raw: { width: 1280, height: 1344, channels: 3 } })
  .webp({ quality: 96 })
  .toFile('public/assets/banner.webp');
await writeFile(
  'research/detail/banner.json',
  JSON.stringify({ file, width: 736, shots }, null, 2) + '\n',
);
