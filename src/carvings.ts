import { MaterialLoader } from './textureDelivery.ts';
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { grid } from './masonry.ts';

// Rectangles in the texture atlas, followed by the corresponding side in model space.
// Depth is deliberately bounded. Luminance is only a proxy for the chisel marks.
type Panel = [number, number, number, number, number, number, number, number, number, number];
const panels: Panel[] = [];
// Joint horizontal fit of facade and upward portal photographs with the
// balcony height and depth held fixed. See scripts/architecture.mjs.
export const pedestal = 2.78;
export const brackets = [-3.12, -1.86, 1.86, 3.12];
export const leafScale = [4.32 / 5.26, 1] as const;
[-25.18, -15.4, 15.4, 25.18].forEach((x, i) => {
  const a = (i < 2 ? -9.11 : 9.11) + (i % 2 ? 1 : -1) * 1.2144;
  panels.push([326 + 300 * i, 628, 290, 260, a, 1.78, 3.287, 1.826, 1.293, 0.157]);
  panels.push([326 + 300 * i, 900, 290, 218, a, 4.355, 3.1, 1.632, 1.134, 0.152]);
  panels.push([i * 384 + 4, 4, 376, 134, x, 6.63, 1.35, 3.76, 1.22, 0.128]);
  panels.push([i * 256 + 4, 150, 248, 170, x, 16.85, 1.47, 1.79, 1.19, 0.138]);
  panels.push([i * 256 + 4, 332, 248, 278, brackets[i], 14.81, 1.86, 0.776, 0.85, 0.357]);
});
for (const s of [-1, 1]) {
  const x = s * 3.66 * leafScale[0];
  panels.push([
    s < 0 ? 4 : 160,
    622,
    144,
    910,
    x,
    4.236 * leafScale[1],
    1.28,
    0.568,
    6.882 * leafScale[1],
    0.157,
  ]);
  panels.push([
    s < 0 ? 1040 : 1290,
    156,
    234,
    354,
    x,
    8.209 * leafScale[1],
    1.481,
    0.704,
    1.01 * leafScale[1],
    0.38,
  ]);
}
panels.push([1220, 1330, 288, 178, 0, 11.28, 2.155, 1.146, 1.07, 0.296]);
// Each corresponds to a different patch, including the two jambs on each light.
const upperFigures = [
  ...[35.136, 24.58].flatMap((y) =>
    [-10.327, -7.893, 7.893, 10.327].map((x) => [x, y, 2.79, 0.969, 2.298]),
  ),
  ...[0, -15.4, 15.4].flatMap((a) =>
    [-1, 1].map((s) => [a + s * (a ? 2.09 : 2.64), a ? 21.47 : 31.12, 1.087, 0.812, 1.886]),
  ),
];
for (const [i, [x, y, z, w, h]] of upperFigures.entries()) {
  panels.push([328 + 148 * (i % 8), i < 8 ? 1125 : 1330, 132, 194, x, y, z, w, h, 0.371]);
}
export function reliefFields(pixels: Uint8ClampedArray, size: number, resolution: number) {
  const geometries = panels.map(([u0, v0, nx, ny, x, y, z, w, h, lift]) => {
    const g = grid(Math.ceil(nx * resolution), Math.ceil(ny * resolution), (u, v) => {
      const col = Math.floor(((u0 + u * (nx - 1)) * size) / 1536);
      const row = Math.floor(((v0 + (1 - v) * (ny - 1)) * size) / 1536);
      return [x + (u - 0.5) * w, y + (v - 0.5) * h, z + (lift * pixels[4 * (row * size + col)]) / 255];
    });
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(
        i,
        (u0 + 1 + uv.getX(i) * (nx - 2)) / 1536,
        1 - (v0 + 1 + (1 - uv.getY(i)) * (ny - 2)) / 1536,
      );
    }
    return g;
  });
  const merged = mergeGeometries(geometries);
  geometries.forEach((geo) => geo.dispose());
  return merged;
}
export async function carvedFields(scene: T.Scene) {
  const loader = new MaterialLoader();
  const [map, height] = await Promise.all(
    ['webp', 'png'].map((ext) => loader.loadAsync('/assets/carvings.' + ext)),
  );
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const surface = new T.MeshStandardMaterial({
    map,
    bumpMap: height,
    bumpScale: 0.026,
    roughness: 0.76,
  });
  const canvas = document.createElement('canvas');
  const size = height.image.width;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(height.image, 0, 0);
  const pixels = ctx.getImageData(0, 0, size, size).data;
  const lod = new T.LOD();
  for (const [resolution, distance] of [
    [0.31, 0],
    [0.095, 29],
    [0.035, 60],
  ]) {
    const mesh = new T.Mesh(reliefFields(pixels, size, resolution), surface);
    mesh.receiveShadow = true;
    mesh.castShadow = distance === 0;
    lod.addLevel(mesh, distance, 0.12);
  }
  scene.add(lod);
}
