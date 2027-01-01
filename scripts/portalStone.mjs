// Independent zones of the upward-looking CC0 Door detail, Julian Lupyan.
// Coordinates relative to a 920 px proof, excluding its top 99 rows.
import sharp from 'sharp';
import fs from 'node:fs/promises';

const { data, info } = await sharp('references/Door.jpg').raw().toBuffer({ resolveWithObject: true });
const sample = [
  [385, 116, 538, 116, 385, 158, 538, 158, 0], // underside of projecting sill
  [266, 235, 394, 215, 270, 270, 395, 252, 3],
  [529, 215, 655, 235, 529, 252, 650, 270, 3],
  [151, 369, 198, 369, 127, 441, 190, 441, 0],
  [721, 371, 770, 371, 732, 442, 792, 442, 0],
  [286, 486, 650, 486, 286, 495, 650, 495, 0],
  [100, 259, 820, 259, 106, 276, 814, 276, 79],
  [296, 443, 625, 443, 296, 456, 625, 456, 0],
  [306, 317, 607, 317, 310, 329, 604, 329, 17],
  [290, 331, 307, 333, 280, 397, 302, 397, 0],
  [607, 330, 623, 331, 618, 397, 641, 397, 0],
  [332, 79, 587, 79, 332, 103, 587, 103, 0],
  [411, 230, 510, 230, 412, 330, 507, 330, 0],
  [146, 311, 231, 311, 146, 323, 231, 323, 0],
  [683, 313, 784, 313, 682, 326, 784, 326, 0],
  [242, 262, 675, 262, 247, 274, 671, 274, 36],
];
const w = 640;
const h = 224;
const width = w * 4;
const height = h * 4;
const atlas = Buffer.alloc(width * height * 3);
const depth = Buffer.alloc(width * height);
const clamp = (x) => Math.max(0, Math.min(255, Math.round(x)));
for (const [k, points] of sample.entries()) {
  const source = Buffer.alloc(w * h);
  for (let j = 0; j < h; j += 1) {
    for (let i = 0; i < w; i += 1) {
      const u = i / (w - 1);
      const v = j / (h - 1);
      const [x, y] = [0, 1].map(
        (a) =>
          (points[a] * (1 - u) + points[a + 2] * u) * (1 - v) +
          (points[a + 4] * (1 - u) + points[a + 6] * u) * v,
      );
      const xx = Math.floor((x * info.width) / 920);
      const yy = Math.floor(((y + 99 - points[8] * 4 * u * (1 - u)) * info.width) / 920);
      const p = 3 * (yy * info.width + xx);
      source[j * w + i] = clamp(data[p] * 0.27 + data[p + 1] * 0.61 + data[p + 2] * 0.12);
    }
  }
  const blur = (r) =>
    sharp(source, { raw: { width: w, height: h, channels: 1 } })
      .greyscale()
      .blur(r)
      .raw()
      .toBuffer();
  const [local, form] = await Promise.all([blur(47), blur(3)]);
  for (let i = 0; i < w * h; i += 1) {
    const dst = (Math.floor(k / 4) * h + Math.floor(i / w)) * width + (k % 4) * w + (i % w);
    const lum = (source[i] + 12) / (local[i] + 21);
    const value = clamp(29 + 157 * lum);
    atlas[3 * dst] = value;
    atlas[3 * dst + 1] = clamp(value * 0.936);
    atlas[3 * dst + 2] = clamp(value * 0.874);
    depth[dst] = clamp(((form[i] + 8) * 140) / (local[i] + 18));
  }
}
await sharp(atlas, { raw: { width, height, channels: 3 } })
  .webp({ quality: 96 })
  .toFile('public/assets/soffit.webp');
await sharp(depth, { raw: { width, height, channels: 1 } })
  .greyscale()
  .png()
  .toFile('public/assets/soffit.png');
await fs.writeFile(
  'research/fidelity/soffit.json',
  JSON.stringify({ name: 'Door', width: 920, yOffset: 99, sample }, null, 2) + '\n',
);
