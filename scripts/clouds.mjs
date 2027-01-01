// Periodic optical depth field. At runtime the sky intersects two horizontal
// layers along the viewing ray. The sun direction controls forward scattering.
import sharp from 'sharp';
let seed = 42487;
const lut = Float32Array.from({ length: 1024 * 1024 }, () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
});
function noise(x, y, n) {
  const a = x * n,
    b = y * n;
  const u = Math.floor(a),
    v = Math.floor(b);
  const f = a - u,
    g = b - v;
  const i = f * f * (3 - 2 * f),
    j = g * g * (3 - 2 * g);
  const left = u & (n - 1),
    right = (u + 1) & (n - 1);
  const up = (v & (n - 1)) * 1024,
    down = ((v + 1) & (n - 1)) * 1024;
  return (
    (lut[left + up] * (1 - i) + lut[right + up] * i) * (1 - j) +
    (lut[left + down] * (1 - i) + lut[right + down] * i) * j
  );
}
const size = 2048;
const field = Buffer.alloc(size * size);
for (let i = 0; i < field.length; i += 1) {
  const x = (i % size) / size,
    y = Math.floor(i / size) / size;
  const f = noise(x, y, 8) * 0.044 + noise(x, y, 32) * 0.016 + noise(x, y, 128) * 0.003;
  let sum = 0,
    scale = 0.345;
  for (let n = 4; n <= 1024; n *= 2) {
    sum += scale * noise(x + f, y - f * 0.496, n);
    scale *= 0.667;
  }
  field[i] = Math.round(255 * sum);
}
await sharp(field, { raw: { width: size, height: size, channels: 1 } })
  .greyscale()
  .png()
  .toFile('public/assets/vapour.png');
