import { pierRanges } from './pierVisibility.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { capitalHeads } from './stonePortrait.ts';
import * as T from 'three/webgpu';

export type Point = [number, number, number];
export type Paint =
  | 'stone'
  | 'trim'
  | 'shade'
  | 'inside'
  | 'floor'
  | 'bronze'
  | 'gilt'
  | 'gold'
  | 'wood'
  | 'dark'
  | 'lamp'
  | 'streetLamp'
  | 'paving'
  | 'glass'
  | 'red'
  | 'plaster'
  | 'slate'
  | 'lead'
  | 'text'
  | 'frontal'
  | 'choirSouth'
  | 'saints'
  | 'bannerNorth'
  | 'bannerSouth'
  | 'passion'
  | 'sole'
  | 'panes'
  | 'eastLeft'
  | 'eastCentre'
  | 'eastRight'
  | 'vault'
  | 'rib'
  | 'spot'
  | 'diaper'
  | 'petal'
  | 'soffit'
  | 'wallFigure'
  | 'niche'
  | 'capital'
  | 'carving'
  | 'lunette'
  | 'earth'
  | 'brick'
  | 'silver'
  | 'brocade'
  | 'repousse'
  | 'allegorie'
  | 'agrate'
  | 'plinth'
  | 'breccia'
  | 'patina'
  | 'vestry'
  | 'standard'
  | 'north'
  | 'south'
  | 'inlay'
  | 'fan'
  | 'district'
  | 'sash'
  | 'boutique'
  | 'intonaco'
  | 'pietra'
  | 'shutter'
  | 'rosso'
  | 'terracotta'
  | 'clay'
  | 'shop'
  | 'iron'
  | 'canopy'
  | 'crest'
  | 'copper'
  | 'verderame'
  | 'rosaFrieze'
  | 'lionStone'
  | 'granito'
  | 'stucco'
  | 'effigy'
  | 'figure';
export type Palette = Record<Paint, T.Material>;
export const { PI, sin, cos } = Math;
export const tau = PI * 2;
export const repeat = (n: number, fn: (i: number) => void) => {
  for (let i = 0; i < n; i += 1) fn(i);
};
export const sides = (fn: (sign: number) => void) => [-1, 1].forEach(fn);
export const vec = (p: Point) => new T.Vector3(...p);
let state = 1386;
export function random() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
}
const geometries = new Map<string, T.BufferGeometry>();
function shape(key: string, create: () => T.BufferGeometry) {
  if (!geometries.has(key)) geometries.set(key, create());
  return geometries.get(key)!;
}
const up = new T.Vector3(0, 1, 0);
type Batch = { geo: T.BufferGeometry; paint: Paint; matrices: T.Matrix4[]; colors: T.Color[] };
export class Yard {
  heads?: ReturnType<typeof capitalHeads>;
  batches = new Map<string, Batch>();
  frame = new T.Matrix4();
  spires: Point[] = [];
  zone = 'west';
  detail = 0;
  palette: Palette;
  scene: T.Scene;
  constructor(palette: Palette, scene: T.Scene) {
    this.palette = palette;
    this.scene = scene;
  }
  at(pos: Point, angle: number, fn: () => void) {
    const original = this.frame;
    this.frame = original.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(...pos));
    fn();
    this.frame = original;
  }
  fine(fn: () => void) {
    this.detail += 1;
    fn();
    this.detail -= 1;
  }
  put(
    geo: T.BufferGeometry,
    m: Paint,
    pos: Point,
    scale: Point = [1, 1, 1],
    rot = new T.Quaternion(),
    tint = 1,
  ) {
    const matrix = new T.Matrix4().compose(vec(pos), rot, vec(scale)).premultiply(this.frame);
    // A shared bounding box for both civic elevations spans the entire nave.
    // Split at the west apron so the native frustum test can reject the
    // piazza as a unit, independently in the main, reflection and shadow passes.
    const part = this.zone === 'city' && matrix.elements[14] > 4 ? 'piazza-' + geo.uuid : geo.uuid;
    const key = [this.zone, this.detail, part, m].join('/');
    let b = this.batches.get(key);
    if (!b) {
      b = { geo, paint: m, matrices: [], colors: [] };
      this.batches.set(key, b);
    }
    b.matrices.push(matrix);
    b.colors.push(new T.Color().setScalar(tint * (0.91 + random() * 0.11)));
  }
  box(m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, roll = 0, t = 1) {
    if (w <= 0 || h <= 0 || d <= 0) return;
    this.put(
      shape('box', () => new T.BoxGeometry()),
      m,
      [x, y, z],
      [w, h, d],
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), roll),
      t,
    );
  }
  rod(m: Paint, x: number, y: number, z: number, r: number, h: number, top = 1, n = 8, t = 1) {
    this.put(
      shape('cyl' + n + ':' + top, () => new T.CylinderGeometry(top, 1, 1, n)),
      m,
      [x, y, z],
      [r, h, r],
      undefined,
      t,
    );
  }
  ball(m: Paint, x: number, y: number, z: number, w: number, h = w, d = w) {
    this.put(
      shape('sphere', () => new T.SphereGeometry(1, 14, 11)),
      m,
      [x, y, z],
      [w, h, d],
    );
  }
  bar(m: Paint, a: Point, b: Point, r: number, n = 6, tip = 1) {
    const axis = vec(b).sub(vec(a));
    const len = axis.length();
    if (len < 0.0001) return;
    const q = new T.Quaternion().setFromUnitVectors(up, axis.normalize());
    this.put(
      shape('cyl' + n + ':' + tip, () => new T.CylinderGeometry(tip, 1, 1, n)),
      m,
      vec(a).lerp(vec(b), 0.5).toArray(),
      [r, len, r],
      q,
    );
  }
  hoop(m: Paint, x: number, y: number, z: number, r: number, thick = 0.1, n = 24) {
    this.put(
      shape('ring' + n, () => new T.TorusGeometry(1, 0.08, 5, n)),
      m,
      [x, y, z],
      [r, r, thick / 0.08],
    );
  }
  arch(
    m: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    t: number,
    d: number,
    pointed = true,
  ) {
    const f = +(t / w).toFixed(3);
    const g = shape('arc' + f + pointed, () => {
      const path = new T.Shape();
      function add(k: number, reverse: boolean) {
        repeat(25, (i) => {
          const a = (reverse ? 24 - i : i) / 12 - 1;
          const u = sin((a * PI) / 2);
          const b = pointed
            ? Math.sqrt(Math.max(0, (4 - (1 + Math.abs(u)) ** 2) / 3))
            : cos((a * PI) / 2);
          if (!i && !reverse) path.moveTo((u * k) / 2, b * k);
          else path.lineTo((u * k) / 2, b * k);
        });
      }
      add(1, false);
      add(1 + 2 * f, true);
      path.closePath();
      return new T.ExtrudeGeometry(path, { bevelEnabled: false, depth: 1 }).translate(0, 0, -0.5);
    });
    this.put(g, m, [x, y, z], [w, h, d]);
  }
  // Geometry is different in all eight openings. Batch by pier rather than
  // emitting a separate draw call for each hand-carved profile.
  private packNiches() {
    const groups = new Map<string, T.BufferGeometry[]>();
    for (const [key, entry] of this.batches) {
      if (entry.paint !== 'niche') continue;
      const { geo, matrices, colors } = entry;
      if (matrices.length !== 1) throw Error('Each capital figure needs its own geometry');
      const group = key.split('/').slice(0, 2).join('/') + '/pier-' + geo.userData.pier + '/niche';
      let list = groups.get(group);
      if (!list) {
        list = [];
        groups.set(group, list);
      }
      const attr = geo.getAttribute('patina');
      for (let i = 0; i < attr.count; i += 1) attr.setX(i, attr.getX(i) * colors[0].r);
      geo.userData.origin = new T.Vector3().setFromMatrixPosition(matrices[0]);
      geo.userData.study = {
        transform: matrices[0],
        tint: colors[0].r,
        field: geo.userData.field,
        serial: geo.userData.pier * 8 + geo.userData.slot,
      };
      list.push(geo.applyMatrix4(matrices[0]));
      this.batches.delete(key);
    }
    groups.forEach((list, key) => {
      const geo = mergeGeometries(list, false);
      if (list.length === 8) {
        pierRanges(geo, list);
        geo.userData.studies = list.map((part) => part.userData.study);
      }
      this.batches.set(key, {
        geo,
        paint: 'niche',
        matrices: [new T.Matrix4()],
        colors: [new T.Color(1, 1, 1)],
      });
    });
  }
  flush() {
    this.packNiches();
    this.batches.forEach(({ geo, paint, matrices, colors }, key) => {
      const mesh = new T.InstancedMesh(geo, this.palette[paint], matrices.length);
      matrices.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, colors[i]);
      });
      // All transforms are baked into the per-instance matrices.
      mesh.matrixAutoUpdate = false;
      mesh.matrixWorldAutoUpdate = false;
      mesh.name = key;
      mesh.userData.zone = key.split('/')[0];
      mesh.userData.detail = +key.split('/')[1];
      mesh.castShadow = ![
        'lamp',
        'streetLamp',
        'glass',
        'diaper',
        'floor',
        'paving',
        'canopy',
        'text',
      ].includes(paint);
      mesh.receiveShadow = paint !== 'lamp';
      mesh.computeBoundingSphere();
      this.scene.add(mesh);
    });
    this.batches.clear();
  }
}
export function grid(nx: number, ny: number, point: (u: number, v: number) => Point) {
  const g = new T.PlaneGeometry(1, 1, nx, ny);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1)
    p.setXYZ(i, ...point(g.attributes.uv.getX(i), g.attributes.uv.getY(i)));
  g.computeVertexNormals();
  return g;
}
export function rail(b: Yard, x: number, y: number, z: number, w: number, h = 1) {
  const n = Math.max(1, Math.round(w / (h * 0.78))),
    step = w / n;
  b.box('trim', x, y + h, z, w, 0.16, 0.38);
  b.box('shade', x, y, z, w, 0.2, 0.4);
  repeat(n, (i) => {
    const u = x - w / 2 + (i + 0.5) * step;
    b.box('stone', u - step / 2, y + h * 0.43, z, 0.12, h * 0.95, 0.19);
    b.arch('trim', u, y + h * 0.43, z, step * 0.84, h * 0.39, 0.065, 0.19);
    b.fine(() => b.hoop('stone', u, y + h * 0.48, z, step * 0.25, 0.052, 12));
  });
}
export function coping(b: Yard, x: number, y: number, z: number, w: number, d: number) {
  [0, 0.12, 0.24, 0.38].forEach((a, i) =>
    b.box(i === 1 ? 'shade' : 'trim', x, y + a, z, w + i * 0.07, 0.13, d + i * 0.12),
  );
}
