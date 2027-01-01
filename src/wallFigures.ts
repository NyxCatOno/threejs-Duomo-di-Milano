import { type Yard, grid, PI, sin, cos, repeat, sides } from './masonry.ts';

type Profiles = [number, number][][];
export function sculpt(profiles: Profiles, heightMap?: Uint8ClampedArray) {
  const width = 448;
  const height = 1280;
  return profiles.map((profile, i) => {
    const piece = (back: boolean) => {
      const shape = grid(back ? 12 : 36, 96, (u, v) => {
        const [left, right] = profile[Math.round((1 - v) * 96)];
        const angle = (u - 0.5) * PI;
        const s = sin(angle) * 0.5 + 0.5;
        const x = left + (right - left) * s;
        const col = i * width + Math.round(s * (width - 1));
        const row = Math.round((1 - v) * (height - 1));
        const level = (heightMap?.[(row * width * profiles.length + col) * 4] ?? 127) / 255 - 0.5;
        const r = Math.min(0.158, (right - left) * 0.424);
        const flare = 0.009 * sin(angle * 7 + v * 5) * (1 - v);
        const depth = back ? -r * 0.68 + flare : r + level * 0.112;
        return [x, v, cos(angle) * depth * (v > 0 && v < 1 ? 1 : 0)];
      });
      const uv = shape.getAttribute('uv');
      repeat(uv.count, (k) => {
        const u = 0.5 + 0.492 * sin((uv.getX(k) - 0.5) * PI);
        uv.setXY(k, (i + u) / profiles.length, 0.002 + uv.getY(k) * 0.996);
      });
      return shape;
    };
    return { front: piece(false), back: piece(true) };
  });
}
let studies: ReturnType<typeof sculpt> = [];
export function installFigures(profiles: Profiles, map: HTMLImageElement) {
  const sheet = document.createElement('canvas');
  sheet.width = map.width;
  sheet.height = map.height;
  const ctx = sheet.getContext('2d')!;
  ctx.drawImage(map, 0, 0);
  studies = sculpt(profiles, ctx.getImageData(0, 0, map.width, map.height).data);
}

// Each photographed work is used once. Positions along the south flank
// are provisional, not a claim that a particular saint has been identified.
export function wallFigure(b: Yard, id: number, x: number, y: number, z: number) {
  const sample = studies[id];
  const h = [2.54, 2.48, 2.23, 2.67, 2.41, 2.36, 2.48, 2.62, 2.81, 2.59, 2.34][id];
  if (sample) {
    b.put(sample.front, 'wallFigure', [x, y, z], [h, h, h]);
    b.put(sample.back, 'stone', [x, y, z], [h, h, h]);
  }
  for (const [level, rise, r, t] of [
    [-0.086, 0.172, 0.472, 1.023],
    [-0.211, 0.091, 0.501, 1.04],
    [-0.304, 0.114, 0.458, 1.122],
    [-0.502, 0.289, 0.341, 1.344],
    [-0.723, 0.144, 0.218, 1.432],
    [-0.83, 0.066, 0.222, 0.91],
    [-0.985, 0.291, 0.063, 3.03],
  ])
    b.rod('trim', x, y + level, z, r, rise, t, 8);
  b.fine(() =>
    repeat(7, (k) => {
      const a = ((k - 3) * PI) / 7;
      b.at([x, y, z], a, () => {
        b.bar('stone', [0, -0.696, 0.256], [0, -0.472, 0.473], 0.059, 7, 1.429);
        sides((s) => b.bar('trim', [0, -0.536, 0.419], [s * 0.094, -0.403, 0.447], 0.051, 5, 0.455));
        b.hoop('trim', 0, -0.477, 0.458, 0.066, 0.027, 10);
      });
    }),
  );
}
