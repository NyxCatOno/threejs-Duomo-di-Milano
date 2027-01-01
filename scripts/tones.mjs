// Image-space comparison only. Do not rescale exposure or mask the sky or scaffolding.
import fs from 'node:fs/promises';
import sharp from 'sharp';
const root = 'research/architecture/';
const views = JSON.parse(await fs.readFile(root + 'landmarks.json', 'utf8'));
const result = [];
const round = (x) => +x.toFixed(2);
for (const { file, w, h } of views) {
  const scene = ['Door', 'facade'].includes(file) ? 'lit-' : 'registered-';
  const name = scene + file + '.jpg';
  const input = [
    'research/views/photo-' + file + '.jpg',
    root + 'before/' + name,
    'research/views/' + name,
  ];
  const frames = await Promise.all(
    input.map(async (path) => {
      const pixels = await sharp(path).resize(w, h, { fit: 'fill' }).removeAlpha().raw().toBuffer();
      const y = new Float32Array(w * h);
      for (let i = 0; i < y.length; i += 1)
        y[i] = 0.2126 * pixels[3 * i] + 0.7152 * pixels[3 * i + 1] + 0.0722 * pixels[3 * i + 2];
      const tone = y.slice().sort();
      // Match broad areas of shadow and light over the same 12 by 8 grid.
      const cells = new Float64Array(96);
      const count = new Uint32Array(96);
      for (let j = 0; j < h; j += 1)
        for (let i = 0; i < w; i += 1) {
          const k = Math.floor((i * 12) / w) + 12 * Math.floor((j * 8) / h);
          cells[k] += y[j * w + i];
          count[k] += 1;
        }
      return {
        path,
        percentiles: [0.05, 0.5, 0.95].map((p) => round(tone[Math.floor(p * y.length)])),
        mean: round(y.reduce((a, x) => a + x, 0) / y.length),
        cells: Array.from(cells, (v, k) => round(v / count[k])),
      };
    }),
  );
  const error = frames
    .slice(1)
    .map(({ cells }) =>
      round(cells.reduce((s, c, i) => s + Math.abs(c - frames[0].cells[i]), 0) / cells.length),
    );
  console.log(
    file,
    frames.map((r) => r.mean),
    error,
  );
  result.push({ file, w, h, frames, error });
}
await fs.writeFile(root + 'tones.json', JSON.stringify(result, null, 2) + '\n');
