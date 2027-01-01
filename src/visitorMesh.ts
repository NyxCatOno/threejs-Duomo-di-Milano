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
  const model = portrait(form, id === 0 ? 24 : id, hair, skin);
  const { positions: vertices, indices, colors, joints, weights, fabric, uv } = model;
  const ink = new T.Color(0x282328);
  const cord = (path: number[][], tone: number, joint: number | number[], count = 6) => {
    model.cord(path, ink.setHex(tone), joint, count);
  };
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
    fabric.push(color === coat || color === jeansColor ? 1 : 14);
    dye.setHex(color);
    colors.push(dye.r * shade, dye.g * shade, dye.b * shade);
    joints.push(joint, other, 0, 0);
    weights.push(1 - blend, blend, 0, 0);
  }
  // Tailored sections in bind coordinates. Blend every vertex near an articulated seam.
  function surface(
    rows: Ring[],
    tint: number,
    bone: number,
    n = 16,
    other = bone,
    pivot = 0,
    fold = 0,
  ) {
    for (const [index, [y, w, d, x = 0, z = 0]] of rows.entries()) {
      const start = vertices.length / 3;
      const blend = other === bone ? 0 : 1 - T.MathUtils.smoothstep(y, pivot - 0.075, pivot + 0.075);
      for (let k = 0; k < n; k += 1) {
        const a = (2 * PI * k) / n;
        const crease =
          fold *
          (sin(7 * a + y * 15) + 0.47 * cos(5 * a - y * 28) + 0.43 * sin(74 * y + 2.34 * cos(a + id)));
        point(
          x + w * sin(a) * (1 + crease),
          y,
          z + d * cos(a) * (1 + crease),
          tint,
          bone,
          0.96 + crease * 2,
          other,
          blend,
        );
        if (index) {
          const p = start + k;
          const q = start + ((k + 1) % n);
          indices.push(p - n, q - n, p, q - n, q, p);
        }
      }
    }
  }
  function oval(
    bone: number,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    n = 12,
  ) {
    const rows: Ring[] = Array.from({ length: 8 }, (_, j) => {
      const a = PI * (j / 7 - 0.5);
      return [y + sin(a) * h, w * cos(a), d * cos(a), x, z];
    });
    surface(rows, tint, bone, n);
  }
  const hem = [0.894, 0.932, 0.804, 0.955, 0.836, 0.878][id % 6];
  const trim = id % 2 ? 0xc2aa88 : 0x3a3530;
  const stitch = new T.Color(coat).multiplyScalar(0.49).getHex();
  const waist = id % 2 ? 0.148 : 0.168;
  surface(
    [
      [hem, 0.01, 0.01],
      [hem, 0.189, 0.136],
      [hem + 0.02, 0.186, 0.13],
      [1.02, 0.177, 0.118],
      [1.09, waist, 0.124],
      [1.16, waist, 0.12],
      [1.28, 0.184, 0.138, 0, 0.007],
      [1.349, 0.213, 0.131],
      [1.386, 0.232, 0.119],
      [1.411, 0.223, 0.112],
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
    0.028,
  );
  surface(
    [
      [1.425, 0.111, 0.093],
      [1.46, 0.104, 0.086],
      [1.488, 0.088, 0.084],
      [1.489, 0.055, 0.05],
      [1.45, 0.05, 0.05],
    ],
    id % 2 ? coat : leather,
    1,
  );
  // Collar, open neck and zip tape follow the thorax, flap pockets follow the pelvis.
  const jacket = id % 3 !== 1;
  if (jacket) {
    for (const side of [-1, 1]) {
      cord(
        [
          [0.064 * side, 1.48, 0.061],
          [0.071 * side, 1.437, 0.094],
          [0.036 * side, 1.39, 0.121],
          [0, 1.285, 0.147],
        ].map((v) => [...v, 0.009]),
        stitch,
        1,
      );
    }
    cord(
      [
        [0, 1.285, 0.147, 0.007],
        [0, 1.211, 0.139, 0.006],
        [0, 1.138, 0.127, 0.006],
        [0, 1.06, 0.126, 0.006],
        [0, hem + 0.014, 0.136, 0.007],
      ],
      stitch,
      1,
    );
    cord(
      [
        [0, 1.279, 0.153, 0.004],
        [0.003, 1.25, 0.157, 0.006],
      ],
      trim,
      1,
    );
  } else {
    for (let i = 0; i < 5; i += 1)
      oval(
        1,
        trim,
        0.004,
        1.386 - i * 0.089,
        [0.122, 0.147, 0.139, 0.125, 0.119][i],
        0.007,
        0.007,
        0.004,
      );
  }
  if (id % 6 === 1 || id % 6 === 4) {
    const scarf = id % 6 === 1 ? 0x9a5237 : 0xd5bd91;
    // The overlap changes sides across the chest. Cross sections share
    // normals across the seam and catch less light inside the wool folds.
    const wool = new T.Color(scarf);
    const hand = id % 6 === 1 ? -1 : 1;
    const steps = 56;
    for (let j = 0; j <= 28; j += 1) {
      const t = j / 28;
      const start = vertices.length / 3;
      for (let k = 0; k < steps; k += 1) {
        const a = (2 * PI * k) / steps;
        const front = (cos(a) + 1) / 2;
        const drape = sin(a) * hand;
        const fold = sin(6 * PI * t + 1.8 * drape + 0.72 * sin(3 * a + 4 * t));
        const pinch = 0.006 * fold + 0.003 * sin(a * 5 - t * 4);
        const width = 0.134 - 0.047 * t + pinch;
        const height =
          1.433 +
          0.087 * t -
          front ** 2 * (0.074 - 0.048 * t) +
          drape * (0.032 - t * 0.051) +
          0.005 * sin(a * 3 + 3 * t);
        const depth = 0.124 - 0.04 * t + pinch + front * (0.036 - 0.023 * t);
        point(width * sin(a), height, depth * cos(a) + 0.004, scarf, 1, 0.78 + 0.17 * fold - 0.11 * t);
        fabric[fabric.length - 1] = 1;
        if (j) {
          const u = start + k;
          const v = start + ((k + 1) % steps);
          indices.push(u - steps, v - steps, u, v - steps, v, u);
        }
      }
    }
    surface(
      [
        [1.423, 0.113, 0.103],
        [1.478, 0.097, 0.09],
        [1.51, 0.083, 0.076],
        [1.513, 0.062, 0.058],
        [1.526, 0.081, 0.079],
        [1.498, 0.092, 0.084],
      ],
      wool.clone().multiplyScalar(0.54).getHex(),
      1,
      28,
    );
    // Narrow pleats turn into the hanging ends and a short untied fringe.
    for (const inset of [0, 1]) {
      const x = hand * (inset ? 0.016 : 0.061);
      const bottom = 1.114 + inset * 0.073;
      const dark = wool
        .clone()
        .multiplyScalar(0.86 - 0.36 * inset)
        .getHex();
      surface(
        [
          [bottom, 0.039, 0.003, x, 0.159 - inset * 0.018],
          [bottom + 0.017, 0.044, 0.011, x, 0.157 - inset * 0.018],
          [1.234, 0.039, 0.014, x * 1.13, 0.153 - inset * 0.014],
          [1.288, 0.041, 0.014, x * 1.09, 0.164 - inset * 0.012],
          [1.348, 0.036, 0.019, x, 0.14],
          [1.405, 0.025, 0.013, x * 0.78, 0.108],
        ],
        dark,
        1,
        24,
        1,
        0,
        0.054,
      );
      for (let k = -6; k <= 6; k += 1) {
        const f = x + k * 0.0058;
        const z = 0.159 - inset * 0.018;
        cord(
          [
            [f, bottom + 0.003, z, 0.002],
            [f + 0.004 * sin(k), bottom - 0.024 + 0.004 * sin(5 * k), z + 0.004, 0.001],
          ],
          dark,
          1,
          4,
        );
      }
    }
  }
  if (pack) {
    surface(
      [
        [0.984, 0.035, 0.035, 0, -0.163],
        [1.01, 0.15, 0.09, 0, -0.172],
        [1.09, 0.167, 0.11, 0, -0.181],
        [1.34, 0.145, 0.096, 0, -0.173],
        [1.415, 0.088, 0.062, 0, -0.143],
        [1.433, 0.01, 0.01, 0, -0.133],
      ],
      leather,
      1,
    );
    oval(1, 0x59473a, 0, 1.124, -0.275, 0.124, 0.091, 0.038);
  }
  for (const s of [-1, 1]) {
    const thigh = s < 0 ? 3 : 8;
    const arm = thigh + 3;
    const x = s * 0.093;
    cord(
      [
        [0.137 * s, 1.127, 0.068, 0.007],
        [0.115 * s, 1.05, 0.092, 0.006],
        [0.087 * s, 0.987, 0.114, 0.007],
      ],
      stitch,
      [0, 1, 0.28],
    );
    if (pack) {
      cord(
        [
          [0.128 * s, 1.06, -0.222, 0.005],
          [0.126 * s, 1.237, -0.239, 0.005],
          [0.094 * s, 1.36, -0.241, 0.005],
          [0, 1.388, -0.228, 0.005],
        ],
        trim,
        1,
      );
      oval(1, trim, s * 0.13, 1.306, 0.126, 0.024, 0.012, 0.006);
    }
    for (let j = 0; j < 4; j += 1) {
      const level = 0.075 + j * 0.009;
      const front = 0.144 - j * 0.017;
      cord(
        [
          [x - 0.034, level - 0.011, front, 0.0022],
          [x, level, front + 0.003, 0.0024],
          [x + 0.034, level - 0.011, front, 0.0022],
        ],
        id % 2 ? 0x978272 : 0xe5ddd5,
        thigh + 2,
      );
    }
    const a = s * 0.198;
    if (pack)
      surface(
        [
          [1.04, 0.014, 0.009, s * 0.17, 0],
          [1.188, 0.021, 0.012, s * 0.142, 0.095],
          [1.35, 0.024, 0.015, s * 0.119, 0.134],
          [1.432, 0.024, 0.016, s * 0.131, 0.11],
          [1.466, 0.024, 0.022, s * 0.131, 0.064],
          [1.472, 0.023, 0.039, s * 0.133, -0.005],
          [1.44, 0.021, 0.023, s * 0.125, -0.095],
          [1.393, 0.023, 0.018, s * 0.105, -0.116],
        ],
        leather,
        1,
        8,
      );

    surface(
      [
        [0.865, 0.044, 0.046, a],
        [0.872, 0.049, 0.051, a],
        [0.908, 0.053, 0.058, a],
      ],
      stitch,
      arm + 1,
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
      0.037,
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
        [0.838, 0.099, 0.12, x],
        [0.942, 0.095, 0.119, x],
      ],
      jeansColor,
      thigh,
      18,
      thigh + 1,
      0.51,
      0.028,
    );
    surface(
      [
        [0.008, 0.001, 0.001, x, 0.047],
        [0.008, 0.061, 0.141, x, 0.047],
        [0.046, 0.064, 0.142, x, 0.047],
      ],
      0x362f29,
      thigh + 2,
    );
    surface(
      [
        [0.037, 0.064, 0.14, x, 0.047],
        [0.072, 0.061, 0.134, x, 0.047],
        [0.097, 0.059, 0.092, x, 0.015],
        [0.129, 0.055, 0.066, x],
        [0.164, 0.055, 0.055, x],
        [0.165, 0, 0, x],
      ],
      shoe,
      thigh + 2,
    );
  }
  const profile = new Float32Array(fabric.length * 4);
  const patches = [0xe9b99c, 0xefc3a5, 0xf0b994, 0xdaaf91].map((value) => new T.Color(value));
  // The donor UV map has four independently balanced complexion patches.
  // Carry a mask to avoid bleeding the boundary into the back of the neck.
  for (let i = 0; i < fabric.length; i += 1) {
    const kind = fabric[i];
    const at = i * 4;
    const face = kind === 3;
    const eye = kind === 7;
    if (face) {
      const white = patches[Math.min(3, Math.max(0, Math.floor(uv[2 * i] * 4)))];
      colors[i * 3] /= white.r;
      colors[i * 3 + 1] /= white.g;
      colors[i * 3 + 2] /= white.b;
    }
    profile[at] = Number(face);
    profile[at + 1] = Number(eye);
    profile[at + 2] = Number(kind === 1);
    profile[at + 3] =
      (
        { 2: 0.48, 3: 0.53, 4: 0.58, 7: 0.15, 9: 0.22, 10: 0.25, 14: 0.59, 16: 0.32 } as Record<
          number,
          number
        >
      )[kind] ?? 0.79;
  }
  // Use the original corneal patch as the rest pose for tiny gaze shifts.
  const corneas = fabric.flatMap((kind, i) => (kind === 7 ? [i] : []));
  const geometry = new T.BufferGeometry();
  geometry.userData.eyes = corneas.map((i) => [i, uv[2 * i], uv[2 * i + 1]]);
  geometry.setAttribute('response', new T.BufferAttribute(profile, 4));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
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
  mesh.bind(new T.Skeleton(bones));
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.name = 'Piazza · ' + (id + 1);
  return mesh;
}
