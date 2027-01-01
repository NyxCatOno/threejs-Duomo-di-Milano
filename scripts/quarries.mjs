// Unknown lights use abstract coloured glass. Sample fragments, not complete
// scenes, from the eleven rectified studies in vetrate.webp. Avoid false iconography.
import sharp from 'sharp';
const { data, info } = await sharp('public/assets/vetrate.webp')
  .raw()
  .toBuffer({ resolveWithObject: true });
let state = 1378;
function random() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
}
const n = 2048;
const field = Buffer.alloc(n * n * 3);
const size = 256;
for (let cell = 0; cell < 64; cell += 1) {
  const col = cell % 8;
  const row = Math.floor(cell / 8);
  const hue = [0, 0, 0, 0, 0, 0];
  const lead = [5, 6, 10];
  const panel = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10][Math.floor(random() * 10)];
  const seeds = Array.from({ length: 46 }, (_, i) => {
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random());
    const tile = i % 3 ? panel : Math.floor(random() * 11);
    const x = (tile % 4) * 1024 + Math.floor(90 + 842 * random());
    const y = Math.floor(tile / 4) * 1280 + Math.floor(90 + 1088 * random());
    return {
      u: Math.cos(a) * r * 164 + 128,
      v: Math.sin(a) * r * 164 + 128,
      x,
      y,
      scale: 0.56 + random() * 0.91,
    };
  });
  const warmth = 0.916 + random() * 0.189;
  for (let v = 0; v < size; v += 1) {
    for (let u = 0; u < size; u += 1) {
      const i = 3 * ((row * size + v) * n + col * size + u);
      const x = u + 2.1 * Math.sin(v * 0.083 + u * 0.041) + 5.38 * Math.sin(u / 39 + v / 23);
      const y = v + 3.81 * Math.cos(v * 0.055 + u * 0.026);
      let a = Infinity;
      let b = Infinity;
      let piece = seeds[0];
      for (const seed of seeds) {
        const d = (seed.u - x) ** 2 + (seed.v - y) ** 2;
        if (d < a) {
          b = a;
          a = d;
          piece = seed;
        } else if (d < b) b = d;
      }
      const gap = Math.sqrt(b) - Math.sqrt(a);
      const edge = Math.min(u, v, 255 - u, 255 - v);
      const px = Math.round(piece.x + (u - piece.u) * piece.scale);
      const py = Math.round(piece.y + (v - piece.v) * piece.scale);
      const intensity =
        Math.min(1, Math.max(0, (gap - 1.4) / 1.79)) * Math.min(1, Math.max(0, (edge - 2) / 1.2));
      const silver = 0.54 + random() * 0.29;
      for (let c = 0; c < 3; c += 1) {
        const light = data[(py * info.width + px) * 3 + c];
        const glint = edge > 5 && edge < 10 ? [172, 135, 68][c] : light;
        const value = glint * (c === 0 ? warmth : 1) * silver;
        field[i + c] = Math.round(lead[c] + intensity * value);
        hue[c] += light;
      }
    }
  }
}
await sharp(field, { raw: { width: n, height: n, channels: 3 } })
  .webp({ quality: 94 })
  .toFile('public/assets/quarries.webp');
