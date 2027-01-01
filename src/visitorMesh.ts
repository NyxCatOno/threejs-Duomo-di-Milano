import { addDrape, bindDrape } from './visitorDrape.ts';
import { addHands, bindHands } from './handRig.ts';
import { visitorScarf } from './visitorScarf.ts';
import { visitorPack } from './visitorPack.ts';
import tailoring, { coatWeights } from './tailoring.ts';
import { visitorShoes } from './visitorShoes.ts';
import { portrait } from './portrait/portrait.js';
import * as T from 'three/webgpu';

// The user's Atlantis archive contains six MakeHuman adult meshes.
// Read the unmodified binary independently of the Atlantis renderer.
// See /visitors/LICENSE.txt and /credits.txt for provenance.
export function readPeople(data: ArrayBuffer, sculpture?: ArrayBuffer, lighting?: ArrayBuffer) {
  const view = new DataView(data);
  let offset = 0;
  const readPart = () => {
    const n = view.getUint16(offset, true);
    const count = view.getUint16(offset + 2, true);
    const points = new Uint16Array(data, offset + 4, n * 10);
    const triangles = new Uint16Array(data, offset + 4 + n * 20, count);
    offset += 4 + 20 * n + 2 * count;
    return {
      points,
      triangles,
      order: triangles,
      blends: [] as Int8Array[],
      shadows: new Map<number, Uint8Array>(),
    };
  };
  const forms = Array.from({ length: 6 }, () => {
    const eyes = view.getFloat32(offset, true);
    const hairline = view.getFloat32(offset + 4, true);
    offset += 8;
    const head = readPart();
    readPart();
    const arm = readPart();
    return { eyes, hairline, head, arm };
  });
  if (offset !== data.byteLength) throw new Error('Unexpected visitor asset format');
  const stride = forms.reduce((sum, form) => sum + (3 * form.head.points.length) / 10, 0);
  if (sculpture) {
    if (sculpture.byteLength !== 8 * stride) throw Error('Invalid portrait morphs');
    let start = 0;
    for (const { head } of forms) {
      const size = (3 * head.points.length) / 10;
      head.blends = Array.from(
        { length: 8 },
        (_, i) => new Int8Array(sculpture, start + i * stride, size),
      );
      start += size;
    }
  }
  if (lighting) {
    let start = 0;
    for (let i = 0; i < 66; i += 1) {
      const { head } = forms[i < 48 ? i % 6 : (i % 3) * 2];
      const size = head.points.length / 10;
      head.shadows.set(i, new Uint8Array(lighting, start, size));
      start += size;
    }
    if (lighting.byteLength !== start) throw Error('Invalid portrait occlusion');
  }
  return forms;
}

let forms: Promise<ReturnType<typeof readPeople>> | undefined;
export function loadForms() {
  forms ??= Promise.all(
    ['people', 'visages', 'portraitShade'].map(async (name) => {
      const r = await fetch('/visitors/' + name + '.bin');
      if (!r.ok) throw Error('Visitor mesh unavailable');
      return r.arrayBuffer();
    }),
  ).then(([base, shapes, shadows]) => readPeople(base, shapes, shadows));
  return forms;
}
const { PI, sin, cos } = Math;
const coats = [
  0xa45637, 0x365470, 0x716e61, 0xe3c99f, 0x244740, 0x602936, 0x474355, 0x303237, 0x939885,
];
const jeans = [0x28394a, 0x2d2b2b, 0x576477, 0x362e25, 0x58514b];
const pigments = [0xdfad89, 0xb57953, 0xd6a182, 0x7b4d33, 0xedbb99, 0xce936d];
const locks = [0x372324, 0x251d16, 0x94847b, 0x211a16, 0x774b29, 0x43312a, 0x937451];
type Form = ReturnType<typeof readPeople>[number];
type Ring = [number, number, number, number?, number?];

export function visitorBody(id: number, form: Form, material: T.Material) {
  const coat = coats[id % coats.length];
  const jeansColor = jeans[(id * 3) % jeans.length];
  const skin = pigments[id % pigments.length];
  const hair = locks[id % locks.length];
  const shoe = id % 2 ? 0x2e2522 : 0xc8c0ac;
  const leather = id % 4 ? 0x352e2b : 0x513220;
  const pack = id % 3 === 0 || id % 5 === 3;
  const dye = new T.Color();
  // Keep the two original portrait subjects but give visitor 25 its own face.
  const seed = id === 0 ? 24 : id === 24 ? 0 : id;
  const model = portrait(form, seed, hair, skin);
  bindHands(model);
  const { positions: vertices, indices, colors, joints, weights, fabric, uv } = model;
  const { smoothstep, lerp } = T.MathUtils;
  const coatRows: number[] = [];
  const seams: [number, number][] = [];
  const hem = [0.894, 0.932, 0.804, 0.955, 0.836, 0.878][id % 6];
  function point(
    x: number,
    y: number,
    z: number,
    color: number,
    joint: number,
    shade = 1,
    other = 0,
    blend = 0,
  ) {
    vertices.push(x, y, z);
    uv.push(x * 1.63 + z, y);
    fabric.push(color === coat ? 1 : color === jeansColor ? 18 : 14);
    dye.setHex(color);
    colors.push(dye.r * shade, dye.g * shade, dye.b * shade);
    joints.push(joint, other, 0, 0);
    weights.push(1 - blend, blend, 0, 0);
  }
  // As on the Atlantis sleeves, keep the UV cut behind the wearer. Each
  // horizontal row shares its first and last normal, but not its warp coordinate.
  function surface(
    rows: Ring[],
    tint: number,
    bone: number,
    n = 16,
    other = bone,
    pivot = 0,
    fold = 0,
    kind = tint === coat ? 1 : tint === jeansColor ? 18 : 14,
  ) {
    const sleeve = bone === 6 || bone === 11;
    const thigh = bone === 3 || bone === 8;
    const body = bone === 1 && other === 0;
    const side = bone > 7 ? 1 : -1;
    const cloth = body || sleeve || thigh;
    const columns = cloth ? n * 2 : n;
    let last = -1;
    function row(y: number, w: number, d: number, x: number, z: number) {
      const start = vertices.length / 3;
      if (body) coatRows.push(start);
      const elbow = other === bone ? 0 : 1 - smoothstep(y, pivot - 0.075, pivot + 0.075);
      const top = sleeve ? smoothstep(y, 1.32, 1.435) * 0.86 : thigh ? smoothstep(y, 0.767, 0.939) : 0;
      const width = body ? 1.1 : sleeve ? 0.432 : thigh ? 0.495 : 2 * PI * Math.max(w, 0.001);
      for (let k = 0; k <= columns; k += 1) {
        const a = 2 * PI * (k / columns - 0.5);
        const u = sin(a),
          v = cos(a);
        const outer = smoothstep(-0.3, 0.81, u * side);
        const local = body
          ? 1 - smoothstep(y, 1.09, 1.28)
          : 1 - smoothstep(0.008, 0.126, Math.abs(y - pivot));
        const set = sleeve ? 0.71 : thigh ? 0.84 : 0.85;
        const pleat = sin(8 * a + 4 * y + sin(y * 25 + id + a) * 0.72 + id);
        const diagonal = sin(y * (sleeve ? 125 : 97) + 3.2 * u + 1.61 * v + 1.5 * sin(y * 18 + id));
        const crease =
          fold *
          set *
          (0.68 * pleat +
            0.41 * cos(5 * a - y * 21 + id) +
            local * (0.84 * diagonal + 0.37 * sin(y * 160 + 3.3 * a + id)));
        const occlusion = !cloth
          ? 1
          : (sleeve ? 0.62 + 0.38 * outer : thigh ? 0.66 + 0.34 * outer : 1 - 0.24 * Math.abs(u) ** 6) *
            (1 - 0.27 * (1 - smoothstep(y, thigh ? 0.12 : 0.87, thigh ? 0.21 : 0.925))) *
            (body && pack
              ? 1 - 0.23 * smoothstep(0.052, 0.104, Math.abs(w * u)) * smoothstep(1.092, 1.278, y)
              : 1);
        const yy = y + (body ? 0.006 * sin(3 * a + id) * (1 - smoothstep(y, hem, hem + 0.1)) : 0);
        // The two long coats need extra ease at the fly when the leading
        // thigh swings forward. Fall back to the fitted waist above the hips.
        const ease = body ? 0.012 * (1 - smoothstep(y, 0.829, 0.892)) * Math.max(v, 0) ** 5 : 0;
        point(
          x + w * u * (1 + crease),
          yy,
          z + d * v * (1 + crease) + ease,
          tint,
          bone,
          occlusion * (0.931 + 3.35 * crease + 0.045 * v),
          top > 0 ? (sleeve ? (side < 0 ? 25 : 26) : 0) : other,
          top || elbow,
        );
        if (body) coatWeights(model, vertices[vertices.length - 3], yy);
        const i = start + k;
        fabric[i] = kind;
        uv[i * 2] = (width * k) / columns;
        uv[i * 2 + 1] = yy + 0.002 * pleat;
        if (last !== -1 && k) indices.push(last + k - 1, last + k, i - 1, last + k, i, i - 1);
      }
      seams.push([start, start + columns]);
      last = start;
    }
    rows.forEach(([y, w, d, x = 0, z = 0], index) => {
      if (index && cloth) {
        const [py, pw, pd, px = 0, pz = 0] = rows[index - 1];
        const steps = Math.ceil((y - py) / 0.015);
        for (let j = 1; j < steps; j += 1) {
          const t = j / steps;
          row(lerp(py, y, t), lerp(pw, w, t), lerp(pd, d, t), lerp(px, x, t), lerp(pz, z, t));
        }
      }
      row(y, w, d, x, z);
    });
  }
  const trim = id % 2 ? 0xc2aa88 : 0x3a3530;
  const stitch = new T.Color(coat).multiplyScalar(0.49).getHex();
  const waist = id % 2 ? 0.148 : 0.168;
  surface(
    [
      [hem, 0.01, 0.01],
      [hem, 0.207, 0.157],
      [hem + 0.009, 0.21, 0.158],
      [hem + 0.023, 0.205, 0.154],
      [1.02, 0.18, 0.129],
      [1.09, waist, 0.124],
      [1.16, waist, 0.12],
      [1.28, 0.184, 0.138, 0, 0.007],
      [1.349, 0.213, 0.131],
      [1.386, 0.216, 0.119],
      [1.411, 0.203, 0.112],
      [1.435, 0.193, 0.101],
      [1.458, 0.139, 0.092],
      [1.474, 0.099, 0.084],
      [1.47, 0.054, 0.059],
    ],
    coat,
    1,
    32,
    0,
    1.1,
    0.021,
  );
  surface(
    [
      [1.425, 0.111, 0.093],
      [1.46, 0.106, 0.09],
      [1.47, 0.102, 0.092],
      [1.489, 0.095, 0.086],
      [1.5, 0.09, 0.084],
      [1.504, 0.086, 0.08],
      [1.504, 0.078, 0.074],
      [1.5, 0.065, 0.062],
      [1.496, 0.052, 0.042],
      [1.45, 0.05, 0.05],
    ],
    id % 2 ? coat : leather,
    1,
    44,
    1,
    0,
    0.012,
    19,
  );
  tailoring(model, coatRows, coat, hem, id % 3 !== 1, trim);
  const drapeStart = fabric.length;
  if (id % 6 === 1 || id % 6 === 4) seams.push(...visitorScarf(model, id));
  if (pack) visitorPack(model, id, leather, trim);
  bindDrape(model, drapeStart);
  for (const s of [-1, 1]) {
    const thigh = s < 0 ? 3 : 8;
    const arm = thigh + 3;
    const x = s * 0.093;
    const a = s * 0.198;
    surface(
      [
        [0.86, 0.023, 0.031, a],
        [0.86, 0.043, 0.049, a],
        [0.865, 0.044, 0.046, a],
        [0.872, 0.049, 0.051, a],
        [0.908, 0.048, 0.054, a],
      ],
      stitch,
      arm + 1,
      30,
      arm + 1,
      0,
      0.013,
      19,
    );
    surface(
      [
        [0.881, 0.047, 0.053, a],
        [0.91, 0.051, 0.057, a],
        [1.02, 0.061, 0.067, a],
        [1.082, 0.063, 0.071, a],
        [1.094, 0.061, 0.064, a],
        [1.115, 0.068, 0.07, a],
        [1.131, 0.063, 0.065, a],
        [1.18, 0.067, 0.074, a],
        [1.31, 0.074, 0.079, a],
        [1.36, 0.074, 0.084, a],
        [1.388, 0.071, 0.082, a - s * 0.005],
        [1.411, 0.064, 0.071, a - s * 0.009],
        [1.425, 0.048, 0.058, a - s * 0.014],
        [1.436, 0.026, 0.04, a - s * 0.023],
        [1.439, 0, 0, a - s * 0.03],
      ],
      coat,
      arm,
      16,
      arm + 1,
      1.119,
      0.032,
    );
    surface(
      [
        [0.119, 0.055, 0.061, x],
        [0.151, 0.064, 0.07, x],
        [0.174, 0.059, 0.063, x],
        [0.196, 0.069, 0.074, x],
        [0.21, 0.064, 0.065, x],
        [0.23, 0.069, 0.071, x],
        [0.365, 0.08, 0.087, x, -0.012],
        [0.477, 0.072, 0.084, x],
        [0.511, 0.078, 0.091, x],
        [0.549, 0.079, 0.092, x],
        [0.696, 0.087, 0.104, x],
        [0.805, 0.093, 0.106, x],
        [0.862, 0.088, 0.103, x * 0.92],
        [0.936, 0.079, 0.091, x * 0.85],
        [0.979, 0.068, 0.086, x * 0.8],
      ],
      jeansColor,
      thigh,
      18,
      thigh + 1,
      0.51,
      0.028,
    );
    visitorShoes(model, id, s, shoe);
  }
  const profile = new Float32Array(fabric.length * 4);
  const features = new T.Float16BufferAttribute(fabric.length * 4, 4);
  const age = (id % 7 === 2 ? 0.68 : 0.073) + (0.286 * ((id * 29) % 47)) / 47;
  // Keep the original linear skin tone across the atlas border. The scan
  // is white-balanced in the fragment shader after perspective interpolation.
  for (let i = 0; i < fabric.length; i += 1) {
    const kind = fabric[i];
    const at = i * 4;
    const face = kind === 3;
    const eye = kind === 7;
    features.setXYZW(i, kind, seed, model.beard, age);
    profile[at] = Number(face);
    profile[at + 1] = Number(eye);
    profile[at + 2] = Number(kind === 1 || (kind >= 17 && kind <= 21));
    profile[at + 3] =
      (
        { 2: 0.48, 3: 0.53, 4: 0.58, 7: 0.15, 9: 0.22, 10: 0.25, 14: 0.59, 16: 0.32 } as Record<
          number,
          number
        >
      )[kind] ?? 0.79;
  }
  // Preserve the original corneal chart in the same space as the eyelids.
  const corneas = fabric.flatMap((kind, i) => (kind === 7 ? [i] : []));
  const geometry = new T.BufferGeometry();
  geometry.userData.faceLength = form.head.triangles.length;
  geometry.userData.eyes = corneas.map((i) => [i, uv[2 * i], uv[2 * i + 1]]);
  geometry.setAttribute('features', features);
  geometry.setAttribute('response', new T.BufferAttribute(profile, 4));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal');
  const left = new T.Vector3(),
    right = new T.Vector3();
  for (const [a, b] of seams) {
    left.fromBufferAttribute(normal, a).add(right.fromBufferAttribute(normal, b)).normalize();
    normal.setXYZ(a, left.x, left.y, left.z);
    normal.setXYZ(b, left.x, left.y, left.z);
  }
  return articulate(id, geometry, material);
}
// Do not visit off-camera skeletons on each interior frame.
class Visitor extends T.SkinnedMesh {
  override updateMatrixWorld(force?: boolean) {
    if (this.visible) super.updateMatrixWorld(force);
  }
}
export function articulate(id: number, geometry: T.BufferGeometry, material: T.Material) {
  const mesh = new Visitor(geometry, material);
  const bones: T.Bone[] = [];
  function bone(parent: number, x: number, y: number, z = 0) {
    const link = new T.Bone();
    link.position.set(x, y, z);
    (bones[parent] ?? mesh).add(link);
    bones.push(link);
  }
  bone(-1, 0, 0.935);
  bone(0, 0, 0.17);
  bone(1, 0, 0.413, 0.008);
  for (const s of [-1, 1]) {
    const leg = bones.length;
    bone(0, s * 0.093, 0);
    bone(leg, 0, -0.425);
    bone(leg + 1, 0, -0.42);
    bone(1, s * 0.195, 0.295);
    bone(leg + 3, 0, -0.286);
  }
  bone(2, 0, 0.109, 0.073);
  bone(2, 0, 0.061, 0.02);
  addHands(bones);
  // Split the original shoulder and head offsets so the scans retain their
  // original bind pose. The new joints lead the arm and share the head turn.
  for (const side of [-1, 1]) {
    bone(1, side * 0.035, 0.27, 0.008);
    const upper = bones[side < 0 ? 6 : 11];
    bones[side < 0 ? 25 : 26].add(upper);
    upper.position.set(side * 0.16, 0.025, -0.008);
  }
  bone(1, 0, 0.351);
  bones[27].add(bones[2]);
  bones[2].position.set(0, 0.062, 0.008);
  addDrape(bones);
  mesh.bind(new T.Skeleton(bones));
  mesh.userData.feet = [new T.Vector4(), new T.Vector4()];
  mesh.userData.gaze = new T.Vector2();
  mesh.userData.expression = new T.Vector4(0, 0, 0, 0);
  mesh.userData.orientation = new T.Vector4(0, 0, 0, 1);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.name = 'Piazza · ' + (id + 1);
  return mesh;
}
