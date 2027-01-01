// Daniel Case, View west along Duomo roof, Milan. Adaptations CC BY-SA 3.0.
// Each profile has a separate sky mask. Neither its reverse nor its identity can be recovered here.
import sharp from 'sharp';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { MeshoptEncoder as encoder } from 'meshoptimizer/encoder';
import fs from 'node:fs/promises';
await encoder.ready;
const west = await sharp('references/facade.jpg')
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const terrace = await sharp('references/roof.jpg')
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const rects = [
  [31, 16.4, 70.3],
  [113, 129, 165.1],
  [162, 195, 226.3],
  [202, 243.9, 271.2],
  [249, 242.5, 267.6],
  [439, 244.1, 271.5],
  [486, 246.2, 274.1],
  [525, 199, 229.6],
  [576, 132.7, 172.2],
  [660, 14.9, 74.1],
  // Facade by Julian Lupyan (CC0). Top and bottom centres follow vertical convergence.
  [78, 131.9, 145.75, 73.85],
  [104, 130.41, 146.39, 101.13],
  [196.88, 78.18, 90.25, 194.89],
  [277.1, 25.52, 35.02, 276.51],
  [301, 26.88, 36.21, 300.47],
  [420.21, 26.39, 36.39, 421.04],
  [396, 26.21, 35.71, 396.58],
  [499.46, 78.19, 89.9, 501.54],
  [591.04, 134.18, 148.22, 594.68],
  [616.67, 135.34, 147.2, 619.31],
];
await fs.mkdir('public/statues', { recursive: true });
function surface(n, [x0, y0, y1, foot]) {
  const { data, info } = foot ? west : terrace;
  const mesh = new MarchingCubes(n, undefined, false, false, n * n * 6);
  const field = mesh.field;
  field.fill(-2);
  mesh.isolation = 0;
  const scale = (y1 - y0) / (n - 10);
  for (let y = 5; y < n - 5; y += 1) {
    const h = (y - 5) / (n - 11);
    const row = Math.round(((y1 - h * (y1 - y0)) * info.width) / 700);
    const luma = [];
    for (let x = 0; x < n; x += 1) {
      const axis = foot ? foot + (x0 - foot) * h : x0;
      const col = Math.round(((axis + (foot ? 1 : -1) * (x - n * 0.5) * scale) * info.width) / 700);
      const offset = (row * info.width + col) * 3;
      const [r, g, b] = [data[offset], data[offset + 1], data[offset + 2]];
      const inside =
        (foot ? g < 192 && r < 188 : g < 160 && b < 183 && b - r < 46) &&
        Math.abs(x - n * 0.5) < n * (foot ? 0.294 : 0.258);
      luma.push(inside ? (g + b + r) / 3 : 0);
    }
    if (foot) {
      const l = luma.findIndex(Boolean);
      const right = luma.findLastIndex(Boolean);
      if (l > 0 && right > l) {
        // Fill isolated pale marble flecks. Preserve openings at the arms.
        for (let col = l + 1; col < right; col += 1) {
          if (luma[col]) continue;
          let end = col;
          while (end < right && !luma[end]) end += 1;
          if (end - col < n * 0.063 || (h < 0.71 && h > 0.213)) luma.fill(147, col, end);
          col = end;
        }
      }
    }
    let x = 0;
    while (x < n) {
      if (!luma[x]) {
        x += 1;
        continue;
      }
      const a = x;
      while (luma[x] && x < n) x += 1;
      const radius = (x - a) / 2;
      if (radius < n * 0.007) continue;
      for (let i = a; i < x; i += 1) {
        const lift = Math.sqrt(Math.max(0.01, radius ** 2 - (i - a + 0.5 - radius) ** 2));
        const pleats =
          h > 0.86
            ? 1
            : 1 +
              0.047 * Math.cos(((i - a) * 19) / radius + h * 7) +
              0.032 * Math.sin(((i - a) * 11) / radius - h * 4);
        const cap = foot ? 0.126 : 0.166;
        const r = lift * Math.min(1, (n * cap) / radius) * (h > 0.86 ? 0.975 : 0.784) * pleats;
        const center = n * 0.5 + 0.019 * n * Math.cos(h * 6);
        const fold = (0.015 * n * (luma[i] - 74)) / 50;
        for (let z = Math.floor(center - r - 3); z < Math.ceil(center + r + 3); z += 1) {
          if (z > 0 && z < n - 1)
            field[i + n * (y + n * z)] = Math.max(-2, Math.min(2, r + fold - Math.abs(z - center)));
        }
      }
    }
  }
  // A short 3D convolution preserves the open spaces around individual arms.
  for (const stride of n > 50 ? [1, n, n * n, n, 1, n * n, n] : [1, n, n * n]) {
    const prev = field.slice();
    for (let i = stride; i < field.length - stride; i += 1)
      field[i] = (prev[i - stride] + prev[i] * 3 + prev[i + stride]) * 0.2;
  }
  mesh.update();
  const g = mesh.geometry;
  const indices = Uint32Array.from(g.index.array.subarray(0, g.drawRange.count));
  const [map, count] = encoder.reorderMesh(indices, true, false);
  if (count < 30 || count >= 65536) throw Error('Inspect profile size ' + count);
  const quantized = new Int16Array(count * 4);
  const positions = g.attributes.position.array;
  for (let i = 0; i < map.length; i += 1) {
    if (map[i] === 0xffffffff) continue;
    for (let k = 0; k < 3; k += 1) quantized[map[i] * 4 + k] = Math.round(positions[i * 3 + k] * 32767);
  }
  const vb = encoder.encodeVertexBuffer(new Uint8Array(quantized.buffer), count, 8);
  const ib = encoder.encodeIndexBuffer(new Uint8Array(indices.buffer), indices.length, 4);
  const head = new Uint32Array([count, indices.length, vb.byteLength, n]);
  g.dispose();
  return Buffer.concat([Buffer.from(head.buffer), Buffer.from(vb), Buffer.from(ib)]);
}
for (const [i, rect] of rects.entries()) {
  for (const resolution of [42, 142]) {
    const bytes = surface(resolution, rect);
    await fs.writeFile('public/statues/roof-' + i + '-' + resolution + '.bin', bytes);
    console.log(i, resolution, bytes.readUInt32LE(0), bytes.readUInt32LE(4) / 3, bytes.length);
  }
}
