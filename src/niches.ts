import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { capitalHeads } from './stonePortrait.ts';
import type { readPeople } from './visitorMesh.ts';
import { carvedFigure } from './capitalFigures.ts';
import { grid, type Yard, repeat, sides, PI } from './masonry.ts';

export const crownTop = 24;
export const crownFoot = 18;
const width = 192;
const height = 512;
export const fieldCount = 24;
// Only the stone framing uses the old photographic samples. Keep the
// niche recessed behind the free-standing figure and clear of the old image.
export function fields(pixels?: Uint8ClampedArray) {
  return Array.from({ length: fieldCount }, (_, slot) => {
    const col = slot % 4,
      row = Math.floor(slot / 4);
    // The lower tier in Columns.jpg has three small pointed bays on
    // projecting stone supports. Allocate more samples to the two carved
    // edges and leave a planar inset behind the free-standing figure.
    const levels = [0, 0.049, 0.119, 0.18, 0.202, 0.214, 0.24, 0.65, 0.705, 0.77, 0.85, 0.93, 1];
    const g = grid(10, levels.length - 1, (u, rowV) => {
      const v = levels[Math.round(rowV * (levels.length - 1))];
      const x = col * width + Math.round(u * (width - 1));
      const y = row * height + Math.round((1 - v) * (height - 1));
      const level = (pixels?.[(y * width * 4 + x) * 4] ?? 128) / 255;
      const rib = Math.max(0, Math.cos(u * 6 * PI)) ** 3;
      const plinth =
        0.43 - 0.83 * Math.max(0, Math.abs(u - 0.5) - 0.16) + 0.1 * (level - 0.5) + rib * 0.052;
      const projection =
        v <= 0.214
          ? plinth + (v >= 0.202 ? 0.061 : 0)
          : v < 0.67
            ? -0.047
            : 0.087 + 0.268 * (level - 0.36);
      return [(u - 0.5) * 1.182, v * 3.925, projection];
    });
    const attr = g.getAttribute('uv');
    const tones = new Float32Array(attr.count);
    repeat(attr.count, (i) => {
      const u = attr.getX(i),
        v = levels[Math.round(attr.getY(i) * (levels.length - 1))];
      const plinth = v <= 0.214;
      // The three rectified bases at the top left of the atlas contain
      // the small tabernacles, not a second copy of a large standing saint.
      const c = plinth ? slot % 3 : col;
      const r = plinth ? 0 : row;
      const sample = plinth ? v * [1.08, 0.77, 0.82][c] : v;
      tones[i] = plinth ? 0.58 : v < 0.67 ? 0.12 : 0.88;
      attr.setXY(i, (c + 0.012 + 0.976 * u) / 4, (5 - r + 0.006 + 0.988 * sample) / 6);
    });
    g.setAttribute('patina', new T.BufferAttribute(tones, 1));
    return g;
  });
}
let carvings = fields();
export function installNiches(source: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0);
  carvings = fields(ctx.getImageData(0, 0, source.width, source.height).data);
}
export function capital(b: Yard, x: number, d: number, r: number, pier: number) {
  const extra = r - 1.275;
  const face = 1.49 + extra;
  const bay = Math.round(d / 9.6);
  const section = bay * 7 + Math.round(Math.abs(x) / 9.6) * 11 + Number(x > 0) * 5;
  b.rod('inside', x, 21, -d, face * 1.064, 5.15, 1, 8);
  // Octagonal abacus and lower corbel bands.
  for (const [y, rad, h] of [
    [18.1, 1.42, 0.2],
    [18.28, 1.54, 0.19],
    [18.49, 1.64, 0.24],
    [18.715, 1.71, 0.16],
    [18.88, 1.63, 0.15],
    [23.32, 1.61, 0.18],
    [23.54, 1.69, 0.24],
    [23.76, 1.62, 0.19],
    [23.94, 1.53, 0.12],
  ]) {
    b.rod('inside', x, y, -d, rad + extra, h, 1.02, 8);
  }
  repeat(8, (i) =>
    b.at([x, 0, -d], PI / 8 + (i * PI) / 4, () => {
      const sculpture = carvedFigure(pier * 8 + i, b.heads);
      const panel = mergeGeometries([carvings[(section + i * 5) % fieldCount], sculpture], false);
      panel.userData.field = (section + i * 5) % fieldCount;
      panel.userData.pier = pier;
      panel.userData.slot = i;
      b.put(panel, 'niche', [0, 18.936, face], [1 + extra * 0.6, 1, 1]);
      sides((s) => {
        b.rod('capital', s * (face * 0.392), 21.08, face + 0.037, 0.058, 4.21, 0.93, 6);
        b.rod('capital', s * 0.526, 22.68, face + 0.113, 0.087, 1.3, 0.053, 6);
        b.bar('capital', [s * 0.537, 21.67, face + 0.11], [0, 22.955, face + 0.15], 0.054, 5);
      });
      // Flared canopy and corbel. The lower bead follows the octagonal face.
      b.rod('inside', 0, 18.855, face + 0.04, 0.21, 0.165, 1.52, 8);
      b.rod('capital', 0, 18.971, face + 0.054, 0.326, 0.081, 1, 8);
      b.rod('inside', 0, 22.028, face - 0.018, 0.475, 0.144, 0.631, 8);
      b.rod('capital', 0, 22.145, face - 0.018, 0.329, 0.176, 0.568, 8);
      b.rod('capital', 0, 23.03, face + 0.142, 0.064, 0.62, 0.15, 6);
      b.fine(() => {
        repeat(5, (k) => b.rod('capital', (k - 2) * 0.236, 18.34, face - 0.051, 0.057, 0.43, 1.83, 5));
        b.hoop('capital', 0, 22.39, face + 0.12, 0.133, 0.033, 10);
        sides((s) => {
          b.bar('capital', [0, 22.027, face + 0.46], [s * 0.476, 21.694, face + 0.116], 0.037, 5);
          b.rod('inside', s * 0.441, 21.69, face + 0.187, 0.062, 0.388, 1.136, 5);
          b.rod('capital', s * 0.493, 22.913, face + 0.117, 0.079, 0.66, 0.054, 6);
        });
      });
    }),
  );
}

type Study = {
  field: number;
  transform: T.Matrix4;
  tint: number;
  serial: number;
};
// The ground-level aisle never touches the near-field cache. Load the original
// topology for an elevated observer. Release it beyond the adjacent bay.
export function focusCapitals(objects: T.InstancedMesh[], forms: ReturnType<typeof readPeople>) {
  const heads = capitalHeads(
    forms,
    forms.map(({ head }) => Array.from(head.triangles)),
  );
  const entries = objects
    .filter((o) => o.geometry.userData.studies)
    .map((mesh) => ({
      mesh,
      original: mesh.geometry,
      centre: mesh.geometry.userData.range.centre as T.Vector3,
      studies: mesh.geometry.userData.studies as Study[],
    }));
  let active = false;
  return (eye: T.Vector3) => {
    if (!active && (eye.y < 9 || eye.y > 32)) return;
    active = false;
    for (const { mesh, original, centre, studies } of entries) {
      const d = eye.distanceToSquared(centre);
      if (d > 13 * 13 && mesh.geometry !== original) {
        mesh.geometry.dispose();
        mesh.geometry = original;
      }
      if (d < 10 * 10 && mesh.geometry === original) {
        const pieces = studies.map(({ field, serial, transform, tint }) => {
          const part = mergeGeometries([carvings[field], carvedFigure(serial, heads, true)], false);
          const a = part.getAttribute('patina');
          for (let i = 0; i < a.count; i += 1) a.setX(i, a.getX(i) * tint);
          return part.applyMatrix4(transform);
        });
        const nearby = mergeGeometries(pieces, false);
        nearby.computeBoundingSphere();
        mesh.geometry = nearby;
      }
      active ||= mesh.geometry !== original;
    }
  };
}
