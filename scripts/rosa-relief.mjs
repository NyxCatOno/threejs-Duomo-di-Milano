// Source file names and permissions in public/credits.txt. Input directory
// contains the two originals, named after their Commons page IDs.
import sharp from 'sharp';
const dir = process.argv[2] || 'references/rosa';
const layers = [],
  depth = [];
const width = 1280,
  height = 416;
for (const [i, [id, quad]] of [
  [
    1701516,
    [
      [250, 149],
      [574, 278],
      [594, 462],
      [251, 358],
    ],
  ],
  [
    1701539,
    [
      [226, 269],
      [405, 185],
      [413, 356],
      [227, 426],
    ],
  ],
  [
    1701516,
    [
      [83, 244],
      [248, 148],
      [249, 364],
      [80, 442],
    ],
  ],
  [
    1701539,
    [
      [407, 184],
      [532, 242],
      [544, 383],
      [414, 357],
    ],
  ],
].entries()) {
  const { data, info } = await sharp(dir + '/' + id + '.jpg')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const [[a, b], [c, d], [e, f], [g, h]] = quad;
  const det = (c - e) * (h - f) - (g - e) * (d - f);
  const u = ((a - c + e - g) * (h - f) - (b - d + f - h) * (g - e)) / det;
  const v = ((c - e) * (b - d + f - h) - (d - f) * (a - c + e - g)) / det;
  const pixels = Buffer.alloc(width * height * 3);
  const field = Buffer.alloc(width * height);
  for (let j = 0; j < height; j++)
    for (let k = 0; k < width; k++) {
      const s = 0.006 + (0.988 * k) / width,
        t = 0.01 + (0.978 * j) / height;
      const w = 1 + s * u + t * v;
      const x = ((((c * (1 + u) - a) * s + (g * (1 + v) - a) * t + a) / w) * info.width) / 680;
      const y = ((((d * (1 + u) - b) * s + (h * (1 + v) - b) * t + b) / w) * info.height) / 510;
      const idx = 3 * (Math.floor(x) + Math.floor(y) * info.width);
      const lum = (data[idx] * 0.27 + data[idx + 1] * 0.58 + data[idx + 2] * 0.15) / 255;
      const tone = Math.min(1, Math.pow(lum, 0.71) * 0.88 + 0.084);
      const at = j * width + k;
      for (let q = 0; q < 3; q++) pixels[3 * at + q] = tone * [168, 180, 147][q];
      const edge = Math.min(1, k / 40, (width - 1 - k) / 40, j / 17, (height - 1 - j) / 17);
      const patina = Math.min(1, Math.max(0, (data[idx + 1] - data[idx] - 5) / 19));
      field[at] = Math.min(255, edge * (62 + tone * 162) * (1 - patina * 0.75));
    }
  layers.push({
    input: await sharp(pixels, { raw: { width, height, channels: 3 } })
      .sharpen({ sigma: 0.9 })
      .png()
      .toBuffer(),
    top: i * height,
    left: 0,
  });
  depth.push(
    await sharp(field, { raw: { width, height, channels: 1 } })
      .blur(3.1)
      .resize(241, 73, { fit: 'fill' })
      .greyscale()
      .raw()
      .toBuffer(),
  );
}
await sharp({ create: { width, height: height * 4, channels: 3, background: '#000' } })
  .composite(layers)
  .webp({ quality: 94 })
  .toFile('public/assets/rosa-frieze.webp');
await (
  await import('node:fs/promises')
).writeFile('public/assets/rosa-frieze.bin', Buffer.concat(depth));
