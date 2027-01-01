import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
await mkdir('public/assets', { recursive: true });

// Tileable mineral fields in metres, baked once for both graphics APIs.
let seed = 1386;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const table = Float32Array.from({ length: 1024 * 1024 }, random);
function noise(u, v, n) {
  const a = u * n,
    b = v * n,
    x = Math.floor(a),
    y = Math.floor(b);
  const sx = (a - x) ** 2 * (3 - 2 * (a - x)),
    sy = (b - y) ** 2 * (3 - 2 * (b - y));
  const i = x & (n - 1),
    j = (x + 1) & (n - 1),
    k = (y & (n - 1)) * 1024,
    l = ((y + 1) & (n - 1)) * 1024;
  return (
    ((1 - sx) * table[i + k] + sx * table[j + k]) * (1 - sy) +
    ((1 - sx) * table[i + l] + sx * table[j + l]) * sy
  );
}
const w = 2048;
const pixels = new Uint8ClampedArray(w * w * 3);
const height = new Uint8ClampedArray(w * w);
for (let i = 0; i < w * w; i += 1) {
  const x = (i % w) / w,
    y = Math.floor(i / w) / w;
  const f =
    noise(x, y, 4) * 0.17 +
    noise(x, y, 16) * 0.044 +
    noise(x, y, 64) * 0.018 +
    noise(x, y, 128) * 0.006 +
    noise(x, y, 512) * 0.002;
  const m = noise(x + f, y - f, 8);
  const band = Math.abs(Math.sin((x - y * 2 + f * 2) * Math.PI * 5));
  const mineral = Math.exp(-band * 22) * (1 - m) * 64 + Math.exp(-band * 4) * 26 + Math.pow(m, 5) * 30;
  const crystal = (random() - 0.5) * 22 + noise(x, y, 1024) * 24 + noise(x, y, 256) * 12 - 18;
  const base = crystal - mineral + 20 * (noise(x, y, 32) - 0.5) + 32 * (noise(x + 0.22, y, 8) - 0.5);
  pixels[i * 3] = 226 + base;
  pixels[i * 3 + 1] = 215 + base - 6 * m;
  pixels[i * 3 + 2] = 201 + base + 6 * m;
  height[i] = 135 + crystal * 1.8 - mineral + random() * 25;
}
const write = (array, channels, name) =>
  sharp(Buffer.from(array.buffer), { raw: { width: w, height: w, channels } })
    .webp({ quality: 90 })
    .toFile('public/assets/' + name + '.webp');
await Promise.all([write(pixels, 3, 'candoglia'), write(height, 1, 'crystal')]);
