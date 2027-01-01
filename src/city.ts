import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Yard, type Paint, grid, random, repeat, tau, sin, cos } from './masonry.ts';
import { type Plan, type Block, prepare } from './streets.ts';

const height = new Map([
  [498555011, 25.7],
  [1264816366, 21.6],
  [45179349, 29.7],
  [45671212, 29.7],
  [139242417, 14.4],
  [1078593841, 17.4],
  [27626227, 14.3],
  [369882296, 17.5],
  [204721783, 17.5],
  [204721782, 17.5],
  [529659467, 22],
  [435768733, 26],
  [435768732, 21.5],
  [547209974, 23.5],
  [340720479, 23],
  [440457121, 21],
  [503252711, 24],
  [27595334, 19],
  [104245934, 24],
]);
const frontages = new Set([...height.keys(), 1329872356, 1329872358, 166623700, 166623707]);
const vecs = (outline: Plan) => outline.map(([x, z]) => new T.Vector2(x, -z));

function shell(b: Block, h: number, y: number) {
  const shape = new T.Shape(vecs(b.p));
  b.holes?.forEach((p) => shape.holes.push(new T.Path(vecs(p))));
  const g = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, y, 0);
  const { position, normal, uv } = g.attributes;
  const floors = b.levels || Math.max(1, Math.round(h / 4.1));
  for (let i = 0; i < position.count; i += 1) {
    const a = position.getX(i) * normal.getZ(i) - position.getZ(i) * normal.getX(i);
    uv.setXY(i, a / 3.27, ((position.getY(i) - y) * floors) / h);
  }
  return g;
}
export function city(yard: Yard, data: Block[]) {
  const batches = new Map<Paint, T.BufferGeometry[]>();
  function batch(paint: Paint, g: T.BufferGeometry) {
    if (!batches.has(paint)) batches.set(paint, []);
    batches.get(paint)!.push(g);
  }
  prepare(data).forEach((b) => {
    const h = height.get(b.id) ?? b.height ?? (b.levels || 3 + Math.floor(random() * 4)) * 4.1 + 1.1;
    const near = frontages.has(b.id);
    batch(near ? 'stucco' : 'district', shell(b, h, -1));
    const top = b.id % 5 === 0 ? 'slate' : 'clay';
    batch(top, shell(b, 0.65, h - 1));
    // A pair of inclined eaves along each sufficiently long roof edge.
    const side = T.ShapeUtils.isClockWise(vecs(b.p)) ? 1 : -1;
    b.p.forEach(([x, z], i) => {
      const [xx, zz] = b.p[(i + 1) % b.p.length];
      const len = Math.hypot(xx - x, zz - z);
      if (len < 8) return;
      const depth = Math.min(6.1, len * 0.34);
      const yaw = Math.atan2(x - xx, z - zz) + (side === -1 ? Math.PI : 0);
      const center: [number, number, number] = [(x + xx) / 2, h - 0.48, (z + zz) / 2];
      yard.at(center, yaw, () => {
        yard.box(top, depth / 2, depth * 0.139, 0, depth + 0.36, 0.36, len + 0.11, 0.28);
        if (len > 13 && random() < 0.48) {
          yard.box('brick', 2.3, 1.06, -3, 0.9, 2.42, 1.08);
          yard.box('slate', 2.3, 2.39, -3, 1.17, 0.24, 1.31);
        }
      });
    });
  });
  batches.forEach((geos, m) => yard.put(mergeGeometries(geos), m, [0, 0, 0]));
  // Only beyond the map extract. Low contrast peripheral masses blend into haze.
  repeat(34, (i) =>
    repeat(34, (j) => {
      const x = 36 * (i - 17),
        z = 36 * (j - 17) - 45;
      if (x > -245 && x < 235 && z > -389 && z < 300) return;
      const h = 13 + random() * 18;
      yard.box('plaster', x, h / 2 - 1, z, 33, h, 30, 0, 0.57 + random() * 0.37);
      yard.box((i + j) % 3 ? 'clay' : 'slate', x, h, z, 33.5, 2, 31);
      yard.box('shade', x - 4, h + 1.6, z + 8, 7, 2.5, 4);
    }),
  );
  repeat(2, (j) => {
    const radius = 572 + j * 139;
    const ridge = grid(720, 1, (u, v) => {
      const a = u * tau,
        north = Math.max(0, -cos(a));
      const r = radius + sin(a * 9) * 23 + (1 - v) * 44;
      const h =
        18 +
        Math.pow(north, 2) *
          (53 + j * 34 + 13 * sin(a * 17) + 7 * sin(a * 37) + 6 * cos(a * 103) + 3 * sin(a * 211));
      return [r * cos(a), v * h - 5, r * sin(a)];
    });
    yard.put(ridge, 'slate', [0, 0, 0]);
  });
}
