import { stonePortrait } from './stonePortrait.ts';
import * as T from 'three/webgpu';
import { type Point, type Yard, grid, sin, cos, tau, sides, repeat, vec, PI } from './masonry.ts';
import { type Study, type Gesture, studies } from './attitudes.ts';
import { mapped, aspect } from './spires.ts';
import { type readPeople } from './visitorMesh.ts';

type Form = ReturnType<typeof readPeople>[number];

// Cross sections from the plinth up, including the shift to the supporting leg.
type Ring = [number, number, number, number, number];
function loft(rings: Ring[], pleats = 0, fall = 0) {
  return grid(pleats ? 64 : 24, (rings.length - 1) * 3, (u, v) => {
    const r = v * (rings.length - 1),
      i = Math.min(rings.length - 2, Math.floor(r));
    const [y, rx, rz, x, z] = rings[i].map((a, j) => a + (rings[i + 1][j] - a) * (r - i));
    const angle = tau * u;
    const ripple =
      pleats *
      (0.66 * sin(11 * angle + 3 * v + 2 * sin(3 * angle)) +
        0.29 * sin(21 * angle - 4 * v) +
        0.41 * cos(6 * angle + v * 4));
    const sag = fall * (0.62 * sin(angle + 0.5) + 0.39 * cos(2 * angle + 0.73)) * (1 - v);
    return [x + (rx + ripple) * sin(angle), y + sag, z + (rz + ripple) * cos(angle)];
  });
}
const trunk = loft([
  [0.919, 0.14, 0.11, 0.038, 0],
  [1.037, 0.195, 0.145, 0.043, 0],
  [1.18, 0.169, 0.117, 0.029, 0.01],
  [1.305, 0.177, 0.123, 0.008, 0],
  [1.466, 0.224, 0.153, -0.003, 0.007],
  [1.564, 0.229, 0.147, -0.009, 0],
  [1.629, 0.171, 0.119, -0.009, -0.009],
  [1.681, 0.076, 0.085, 0, -0.011],
  [1.75, 0.072, 0.074, 0, 0],
]);
const robes = {
  tunic: loft(
    [
      [0.747, 0.276, 0.224, 0.016, 0.01],
      [0.96, 0.249, 0.197, 0.019, 0.014],
      [1.18, 0.189, 0.149, 0.034, 0],
      [1.235, 0.203, 0.168, 0.01, 0],
      [1.29, 0.188, 0.142, 0.012, 0],
      [1.53, 0.255, 0.167, 0, 0.01],
      [1.598, 0.232, 0.155, -0.009, 0],
      [1.66, 0.098, 0.1, 0, 0],
    ],
    0.017,
    0.085,
  ),
  armour: loft(
    [
      [0.801, 0.263, 0.212, 0.019, 0.01],
      [1.051, 0.221, 0.159, 0.023, 0.007],
      [1.147, 0.195, 0.149, 0.022, 0],
      [1.177, 0.211, 0.153, 0.023, 0],
      [1.24, 0.181, 0.142, 0.021, 0],
      [1.47, 0.235, 0.175, -0.007, 0],
      [1.577, 0.23, 0.166, 0, 0],
      [1.65, 0.101, 0.112, 0, 0],
    ],
    0.005,
    0.03,
  ),
  mantle: loft(
    [
      [0.18, 0.291, 0.235, -0.006, 0],
      [0.55, 0.248, 0.203, -0.025, 0.044],
      [0.87, 0.247, 0.197, 0.013, 0.015],
      [1.12, 0.216, 0.177, 0.04, 0],
      [1.32, 0.202, 0.158, 0.011, 0],
      [1.55, 0.257, 0.191, -0.01, 0],
      [1.659, 0.114, 0.119, 0, 0],
    ],
    0.028,
    0.131,
  ),
  robe: loft(
    [
      [0.086, 0.336, 0.288, 0.017, -0.009],
      [0.42, 0.271, 0.226, -0.015, 0.011],
      [0.77, 0.255, 0.212, 0.022, 0],
      [1, 0.234, 0.192, 0.028, 0],
      [1.204, 0.181, 0.153, 0.018, 0],
      [1.33, 0.211, 0.162, 0.01, 0.009],
      [1.524, 0.24, 0.18, 0, 0],
      [1.644, 0.131, 0.119, 0, 0],
    ],
    0.024,
    0.042,
  ),
  vestment: loft(
    [
      [0.054, 0.31, 0.244, 0, 0],
      [0.59, 0.267, 0.233, 0.021, 0],
      [1.05, 0.248, 0.202, 0.022, 0],
      [1.405, 0.249, 0.195, 0.014, 0.019],
      [1.588, 0.271, 0.189, 0, 0],
      [1.661, 0.136, 0.134, 0, 0],
    ],
    0.019,
    0.023,
  ),
  wrap: loft(
    [
      [0.561, 0.246, 0.204, 0.021, 0],
      [0.77, 0.247, 0.185, 0.036, 0.034],
      [1.02, 0.233, 0.166, 0.033, 0],
      [1.106, 0.239, 0.172, 0.04, 0.023],
    ],
    0.019,
    0.265,
  ),
  cloak: loft(
    [
      [0.694, 0.256, 0.211, 0.027, 0],
      [0.94, 0.243, 0.19, 0.028, 0.023],
      [1.191, 0.184, 0.145, 0.037, 0],
      [1.5, 0.232, 0.166, 0, 0],
      [1.565, 0.248, 0.153, 0, 0],
      [1.642, 0.143, 0.129, 0, 0],
    ],
    0.012,
    0.151,
  ),
};
const stole = grid(54, 24, (u, v) => {
  const a = (u - 0.5) * 4,
    drape = 0.009 * sin(27 * v + 4 * u) + 0.013 * cos(13 * v - 3 * u) + 0.013;
  return [
    (0.25 + drape) * sin(a) + 0.012,
    1.035 + 0.54 * v + 0.132 * sin(a + 0.3) + 0.058 * (1 - cos(a)) - 0.145 * sin(v * PI) - 0.113 * v,
    (0.19 + drape) * cos(a) + 0.023,
  ];
});
const chlamys = grid(52, 30, (u, v) => {
  const a = (u * 0.668 + 0.166) * tau;
  const ripple = 0.029 * sin(13 * a + v * 3) + 0.012 * sin(23 * a - v);
  return [
    (0.323 - 0.057 * v + ripple) * sin(a) + 0.088 * (1 - v),
    0.16 + v * 1.451 + 0.083 * cos(5 * a) * (1 - v),
    (0.273 - 0.082 * v + ripple) * cos(a) - 0.066 * (1 - v),
  ];
});
const wing = grid(30, 17, (u, v) => {
  const span = sin(PI * v) ** 0.7;
  return [
    0.165 + v * 0.563 + span * (u - 0.5) * 0.53,
    1.224 + v * 1.382 + 0.088 * span * cos(u * 17),
    -0.09 - 0.226 * span + 0.041 * sin(13 * PI * u) * span - 0.285 * v,
  ];
});
const hair = loft(
  [
    [-0.021, 0.121, 0.126, 0, -0.024],
    [0.062, 0.119, 0.132, 0, -0.012],
    [0.124, 0.094, 0.11, 0, -0.019],
    [0.154, 0.041, 0.055, 0, -0.025],
    [0.16, 0.002, 0.002, 0, -0.024],
  ],
  0.011,
);
export function visage(form: Form, id: number) {
  const { head } = form;
  const profile = stonePortrait(form, id);
  const geo = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < head.points.length; i += 10) {
    const [x, y, z] = profile(i / 10);
    const w = 1.21 * T.MathUtils.smoothstep(y, -0.24, -0.139);
    pts.push(x * w, y * 1.21, z * w);
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  geo.setIndex(new T.BufferAttribute(head.triangles, 1));
  geo.computeVertexNormals();
  return geo;
}
function portrait(b: Yard, face: T.BufferGeometry, kind: Study[1]) {
  b.put(face, 'effigy', [0, 0, 0]);
  sides((k) => {
    b.ball('effigy', k * 0.036, 0, 0.106, 0.016, 0.011, 0.015);
    b.bar('effigy', [k * 0.013, 0.019, 0.12], [k * 0.063, 0.018, 0.104], 0.008, 6, 0.64);
  });
  if (kind === 'mitre') {
    b.put(hair, 'effigy', [0, -0.017, -0.018]);
    b.ball('effigy', 0, 0.159, 0, 0.142, 0.193, 0.139);
    b.rod('effigy', 0, 0.336, 0, 0.122, 0.182, 0.012, 6);
    b.rod('trim', 0, 0.081, 0, 0.149, 0.02, 1, 16);
    b.box('trim', 0, 0.202, 0.132, 0.019, 0.233, 0.014);
  } else if (kind === 'hat') {
    b.rod('effigy', 0, 0.073, 0, 0.272, 0.044, 0.48, 6);
    b.rod('effigy', 0, 0.124, 0, 0.145, 0.059, 0.76);
  } else if (kind === 'helm' || kind === 'crest') {
    b.ball('effigy', 0, 0.054, -0.02, 0.139, 0.123, 0.158);
    b.rod('trim', 0, 0.047, -0.005, 0.16, 0.027, 0.85, 16);
    sides((k) =>
      b.bar('effigy', [k * 0.124, 0.037, -0.007], [k * 0.109, -0.087, 0.05], 0.033, 6, 0.67),
    );
    if (kind === 'crest')
      repeat(9, (i) =>
        b.bar('effigy', [0, 0.157, 0], [0, 0.334 - i * 0.019, 0.065 - i * 0.039], 0.023, 6, 1.4),
      );
  } else if (kind === 'veil') {
    b.ball('effigy', 0, 0.046, -0.043, 0.164, 0.133, 0.169);
    sides((k) =>
      b.bar('effigy', [k * 0.112, 0.079, -0.027], [k * 0.194, -0.253, -0.086], 0.059, 8, 1.55),
    );
  } else {
    if (kind !== 'tonsure') b.put(hair, 'effigy', [0, 0.052, -0.008]);
    repeat(kind === 'tonsure' ? 26 : 22, (i) => {
      const a = (i * tau) / (kind === 'tonsure' ? 26 : 22);
      const x = 0.116 * sin(a),
        z = 0.132 * cos(a) - 0.018;
      const y = 0.003 + 0.069 * cos(a) + 0.014 * cos(6 * a);
      if (kind !== 'tonsure' || cos(a) < 0.37)
        b.bar('effigy', [x * 0.75, y + 0.034, z * 0.829], [x, y - 0.027, z], 0.025, 8, 0.694);
      if (cos(a) < 0.44 && kind === 'long')
        b.bar('effigy', [x, y, z], [1.48 * x, -0.253 + 0.055 * sin(a * 7), 1.23 * z], 0.041, 7, 0.72);
    });
    if (kind === 'beard')
      repeat(11, (i) => {
        const a = 2.83 * (i / 10 - 0.5);
        b.bar(
          'effigy',
          [0.086 * sin(a), -0.059, 0.117 * cos(a) + 0.001],
          [0.041 * sin(a), -0.25 + 0.064 * Math.abs(a), 0.141],
          0.027,
          7,
          0.45,
        );
      });
  }
}
// Round transitions into the deltoid, biceps, elbow, calf and ankle.
const muscle = (widths: number[], curve: number, flutes = 0) =>
  loft(
    widths.map((r, i): Ring => [
      i / (widths.length - 1),
      r,
      r * 0.963,
      0,
      curve * sin((i * PI) / (widths.length - 1)),
    ]),
    flutes,
  );
const upperArm = muscle([0.045, 0.088, 0.092, 0.082, 0.079, 0.076, 0.062, 0.067], 0.014);
const lowerArm = muscle([0.067, 0.075, 0.073, 0.063, 0.052, 0.045, 0.041], 0.008);
const thigh = muscle([0.105, 0.123, 0.124, 0.12, 0.109, 0.099, 0.092, 0.083], 0.017);
const shin = muscle([0.08, 0.088, 0.088, 0.097, 0.085, 0.071, 0.055, 0.051, 0.061], -0.026);
const sleeveUpper = muscle([0.067, 0.109, 0.115, 0.117, 0.125, 0.143, 0.13], 0.014, 0.013);
const sleeveLower = muscle([0.122, 0.132, 0.123, 0.129, 0.119, 0.117, 0.126, 0.072], -0.017, 0.011);
const axisY = new T.Vector3(0, 1, 0);
function limb(b: Yard, surface: T.BufferGeometry, start: Point, end: Point) {
  const d = vec(end).sub(vec(start));
  b.put(
    surface,
    'effigy',
    start,
    [1, d.length(), 1],
    new T.Quaternion().setFromUnitVectors(axisY, d.normalize()),
  );
}
const hands: Record<Gesture, Point> = {
  hip: [0.25, 1.106, 0.072],
  side: [0.342, 0.866, 0.065],
  chest: [0.048, 1.469, 0.23],
  reach: [0.514, 1.302, 0.466],
  gather: [0.201, 1.106, 0.204],
  raised: [0.412, 1.777, 0.378],
  high: [0.468, 2.145, 0.16],
  cross: [-0.177, 1.347, 0.232],
  pray: [0.039, 1.453, 0.268],
  lift: [0.172, 1.341, 0.362],
  low: [0.039, 1.037, 0.219],
  standard: [0.428, 1.427, 0.336],
};
function arm(b: Yard, k: number, g: Gesture, robe: Study[0], offset: number) {
  const start = vec([k * 0.225, 1.541, 0]);
  const end = vec(hands[g]);
  end.x *= k;
  end.y += offset;
  const aim = end.clone().sub(start);
  const out = vec([k * (g === 'hip' ? 1.24 : 0.5), -1, g === 'side' ? -0.84 : -0.18]);
  const axis = aim.clone().normalize();
  out.addScaledVector(axis, -out.dot(axis)).normalize();
  const bend = start
    .clone()
    .lerp(end, 0.51)
    .addScaledVector(out, Math.sqrt(Math.max(0.002, 0.354 ** 2 - aim.lengthSq() / 4)));
  const elbow = bend.toArray();
  const sleeve = robe === 'vestment' || robe === 'robe';
  const r = sleeve ? 0.124 : 0.069;
  b.ball('effigy', ...start.toArray(), r, r * 0.965, r);
  limb(b, sleeve ? sleeveUpper : upperArm, start.toArray(), elbow);
  b.ball('effigy', ...elbow, r, r, r);
  limb(b, sleeve ? sleeveLower : lowerArm, elbow, end.toArray());
  const tangent = end.clone().sub(bend).normalize();
  if (g === 'raised' || g === 'pray') tangent.set(0, 1, 0.23).normalize();
  const palm = end.clone().addScaledVector(tangent, 0.033);
  b.ball('effigy', ...palm.toArray(), 0.05, 0.06, 0.055);
  const across = tangent
    .clone()
    .cross(vec([0, 0, 1]))
    .normalize();
  repeat(4, (i) => {
    const base = palm.clone().addScaledVector(across, (i - 1.5) * 0.019);
    const tip = base
      .clone()
      .addScaledVector(tangent, g === 'raised' && i === 0 ? 0.131 : 0.077 - i * 0.006);
    b.bar('effigy', base.toArray(), tip.toArray(), 0.013, 6, 0.79);
  });
  return palm;
}

function attributes(b: Yard, detail: Study[5], right: T.Vector3, left: T.Vector3) {
  if (!detail) return;
  const pole = detail === 'flag' ? left : right;
  const { x, y, z } = pole;
  switch (detail) {
    case 'lance':
    case 'banner':
    case 'flag': {
      const height = detail === 'lance' ? 2.504 : 2.862;
      b.rod('lead', x, height / 2, z, 0.016, height, 1);
      b.rod('bronze', x, height + 0.056, z, 0.037, 0.161, 0.01);
      if (detail === 'flag') {
        b.box('lead', x + 0.147, 2.611, z, 0.296, 0.282, 0.023);
        repeat(3, (j) => b.box('lead', x + 0.416, 2.499 + j * 0.111, z, 0.296, 0.061, 0.02));
      } else if (detail === 'banner') {
        b.box('lead', x - 0.228, 2.563, z, 0.473, 0.137, 0.031);
        repeat(3, (j) =>
          b.bar(
            'lead',
            [x - 0.432, 2.6 - j * 0.039, z],
            [x - 0.748 + j * 0.096, 2.647 - j * 0.102, z],
            0.035,
            5,
            0.13,
          ),
        );
        b.hoop('bronze', x - 0.192, 2.563, z, 0.094, 0.015, 16);
      }
      break;
    }
    case 'book':
      b.box('shade', left.x - 0.102, left.y + 0.058, left.z, 0.359, 0.085, 0.191, -0.124);
      repeat(2, (i) =>
        b.box(
          'effigy',
          left.x - 0.102,
          left.y + 0.013 + i * 0.084,
          left.z,
          0.379,
          0.017,
          0.204,
          -0.124,
        ),
      );
      break;
    case 'cross':
      b.box('effigy', 0, y, z, 0.441, 0.047, 0.044, 0.065);
      b.box('effigy', 0, y + 0.039, z, 0.048, 0.215, 0.046, 0.065);
      break;
    case 'sword':
      b.bar('effigy', right.toArray(), [0.318, 0.305, 0.172], 0.046, 6, 0.56);
      b.box('effigy', x, y - 0.068, z, 0.265, 0.037, 0.062, 0.422);
      break;
    case 'scroll':
      b.bar('effigy', [x - 0.063, y + 0.164, z], [x + 0.064, y - 0.171, z], 0.041, 12);
      break;
    case 'branch':
    case 'palm': {
      const p = detail === 'palm' && left.y > right.y ? left : right;
      const k = Math.sign(p.x);
      b.bar('shade', p.toArray(), [p.x + k * 0.135, p.y + 0.59, p.z], 0.012);
      if (detail === 'palm')
        repeat(9, (i) =>
          sides((s) => {
            const a = p.x + k * 0.014 * i,
              h = p.y + 0.06 * i;
            b.bar('effigy', [a, h, p.z], [a + s * 0.056, h + 0.095, p.z], 0.018, 5, 0.15);
          }),
        );
      break;
    }
    case 'roses':
    case 'flowers':
    case 'garland':
      b.hoop('effigy', left.x, left.y + 0.13, left.z + 0.04, 0.139, 0.024, 16);
      repeat(13, (i) => {
        const a = (i * tau) / 13;
        const r = detail === 'garland' ? 0.132 : 0.141 * Math.sqrt(i / 13);
        b.ball(
          'effigy',
          left.x + r * sin(a),
          left.y + 0.13 + r * cos(a),
          left.z + 0.077,
          0.051,
          0.045,
          0.046,
        );
      });
      break;
  }
}
export function effigies(b: Yard, forms: Form[]) {
  for (const s of mapped) {
    const study = studies[s.id];
    if (!study) continue;
    const [robe, crown, right, left, yaw, detail] = study;
    b.zone =
      s.d < 4 ? 'spire-west' : s.d > 120 ? 'spire-east' : s.x < 0 ? 'spire-north' : 'spire-south';
    b.at([s.x, s.base + s.h - 0.014, -s.d], aspect(s), () => {
      const scale = 0.946 + (s.id % 7) * 0.019;
      b.frame.scale(new T.Vector3(scale, scale, scale));
      b.rod('effigy', 0, -0.088, 0, 0.218, 0.248, 1.38, 8);
      b.rod('trim', 0, 0.015, 0, 0.326, 0.079, 1, 8);
      b.rod('effigy', 0, 0.059, 0, 0.297, 0.052);
      b.put(trunk, 'effigy', [0, 0, 0]);
      sides((k) => {
        const side = k * (s.id % 3 === 0 ? -1 : 1);
        const long = ['robe', 'vestment', 'mantle'].includes(robe);
        const ankle: Point = [k * (long ? 0.104 : 0.145), 0.186, side * (long ? 0.03 : 0.083) - 0.023];
        const knee: Point = [k * 0.109 + 0.026, 0.577, 0.091 * side + 0.048];
        if (!long) {
          limb(b, thigh, [k * 0.108 + 0.033, 1.042, 0], knee);
          b.ball('effigy', ...knee, 0.085, 0.085, 0.088);
          limb(b, shin, knee, ankle);
        } else if (robe === 'mantle') b.rod('effigy', ankle[0], 0.266, ankle[2], 0.069, 0.297, 1.12, 8);
        b.ball('effigy', ankle[0], 0.138, ankle[2] + 0.064, 0.073, 0.067, 0.139);
        if (robe === 'armour' || robe === 'tunic')
          repeat(4, (i) =>
            b.rod(
              'effigy',
              ankle[0],
              0.211 + i * 0.042,
              ankle[2] + 0.007 * i,
              0.073 + i * 0.003,
              0.021,
            ),
          );
      });
      if (robe !== 'classical') b.put(robes[robe], 'effigy', [0, 0, 0]);
      if (['cloak', 'mantle', 'vestment', 'armour'].includes(robe))
        b.put(
          chlamys,
          'effigy',
          [0, robe === 'cloak' ? 0.338 : 0, 0],
          [1, robe === 'cloak' ? 0.79 : 1, 1],
        );
      if (robe === 'mantle' || robe === 'vestment' || robe === 'cloak')
        b.put(stole, 'effigy', [0, 0.036, 0]);
      if (robe === 'armour') {
        repeat(16, (i) =>
          b.at([0.024, 0, 0], (i * tau) / 16, () => {
            b.bar('effigy', [0, 1.141, 0.192], [0, 0.812, 0.246], 0.036, 6, 1.32);
            b.ball('trim', 0, 0.85, 0.277, 0.014);
          }),
        );
        sides((k) => {
          b.ball('effigy', k * 0.244, 1.54, 0.005, 0.097, 0.098, 0.124);
          repeat(3, (i) =>
            b.rod('effigy', k * (0.249 + 0.007 * i), 1.544 - i * 0.042, 0.012, 0.103, 0.059, 1.068, 12),
          );
        });
        repeat(3, (i) =>
          b.rod('effigy', 0.019, 1.201 + i * 0.036, 0, 0.193 - i * 0.002, 0.026, 0.986, 14),
        );
      }
      if (detail === 'wings' || detail === 'roses')
        sides((k) => b.put(wing, 'carving', [0, 0.013, -0.056], [k, 1, 1]));
      const a = arm(b, -1, right, robe, right === 'cross' ? -0.067 : 0);
      const d = arm(b, 1, left, robe, left === 'cross' ? 0.059 : 0);
      attributes(b, detail, a, d);
      b.at([-0.011, 1.822, 0.019], yaw * 0.379, () => {
        b.frame.multiply(new T.Matrix4().makeRotationX(((s.id % 6) - 1.6) * 0.054));
        portrait(b, visage(forms[s.id % forms.length], s.id), crown);
      });
    });
  }
}
