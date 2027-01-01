// Original implicit surface studies after the Milan monument by Ercole Rosa.
// Smooth, oriented ellipsoids for the large muscle groups. Subtract the eye,
// cheek and nostril hollows before extracting an indexed isosurface.
import * as T from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { MeshoptSimplifier as opt } from 'meshoptimizer';
import { writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
await opt.ready;
const { min, max, cos, sin, sqrt, abs } = Math;
function model(centre, span, n, build, limit) {
  const volume = new MarchingCubes(n, new T.MeshBasicMaterial(), false, false, 450000);
  const field = volume.field;
  volume.isolation = 0;
  field.fill(-1.5);
  const scale = span / n;
  const origin = centre.map((v) => v - span / 2);
  const index = (v, i) => (v - origin[i]) / scale;
  function oval(x, y, z, rx, ry, rz, angle = 0, blend = 0.084, cut = false) {
    const dy = abs(ry * cos(angle)) + abs(rz * sin(angle));
    const dz = abs(rz * cos(angle)) + abs(ry * sin(angle));
    const domain = (v, d, i) => [
      max(1, Math.floor(index(v - d - blend * 1.7, i))),
      min(n - 2, Math.ceil(index(v + d + blend * 1.7, i))),
    ];
    const [l, r] = domain(x, rx, 0),
      [bottom, top] = domain(y, dy, 1),
      [rear, front] = domain(z, dz, 2);
    const ca = cos(angle),
      sa = sin(angle);
    const unit = min(rx, ry, rz);
    for (let k = rear; k <= front; k++) {
      const w = origin[2] + k * scale - z;
      for (let j = bottom; j <= top; j++) {
        const v = origin[1] + j * scale - y;
        const radius = ((ca * v + sa * w) / ry) ** 2 + ((ca * w - sa * v) / rz) ** 2;
        if (radius > 3.2) continue;
        for (let i = l; i <= r; i++) {
          const offset = i + n * (j + n * k);
          const u = (origin[0] + i * scale - x) / rx;
          const b = (1 - sqrt(u * u + radius)) * unit;
          const a = cut ? -field[offset] : field[offset];
          const overlap = max(0, blend - abs(a - b));
          const d = max(a, b) + (overlap * overlap) / (4 * blend);
          field[offset] = cut ? -d : d;
        }
      }
    }
  }
  build(oval);
  volume.update();
  const position = volume.geometry.attributes.position.array;
  const src = volume.geometry.index.array.slice(0, volume.geometry.drawRange.count);
  const [indices] = opt.simplify(new Uint32Array(src), position, 3, limit * 3, 0.0013, [
    'RegularizeLight',
  ]);
  const [remap, count] = opt.compactMesh(indices);
  const xyz = new Int16Array(count * 3);
  for (let i = 0; i < remap.length; i++)
    if (remap[i] < count) {
      for (let k = 0; k < 3; k++)
        xyz[remap[i] * 3 + k] = Math.round(((position[3 * i + k] * span) / 2 + centre[k]) * 5200);
    }
  console.log(count, indices.length / 3);
  if (count >= 65535 || !count) throw Error('Mesh size');
  return [
    Buffer.from(new Uint32Array([count, indices.length]).buffer),
    Buffer.from(xyz.buffer),
    Buffer.from(new Uint16Array(indices).buffer),
  ];
}
const sides = [-1, 1];
function steed(o) {
  // The mount brakes, gathers both hocks and braces the two forelegs.
  o(0, 2.03, 0.19, 0.747, 0.846, 1.652, 0, 0.26);
  o(0, 2.29, 1.32, 0.734, 0.866, 0.862, -0.11, 0.22);
  o(0, 2.57, 0.25, 0.578, 0.441, 1.48, 0.09, 0.23);
  o(0, 2.32, -1, 0.786, 0.988, 0.846, 0.16, 0.32);
  o(0, 3.14, -1.238, 0.508, 1.32, 0.687, -0.39, 0.27);
  o(0, 3.83, -1.52, 0.376, 0.751, 0.594, -0.34, 0.19);
  o(0, 4.194, -1.965, 0.401, 0.493, 0.526, -0.24, 0.16);
  o(0, 3.996, -2.396, 0.254, 0.329, 0.676, -0.558, 0.13);
  o(0, 3.708, -2.794, 0.285, 0.221, 0.299, -0.3, 0.08);
  o(0, 3.603, -2.655, 0.227, 0.157, 0.319, -0.47, 0.05);
  for (const s of sides) {
    o(0.31 * s, 3.997, -2.083, 0.153, 0.324, 0.279, -0.43, 0.065);
    o(0.252 * s, 4.266, -2.266, 0.147, 0.099, 0.234, -0.48, 0.04);
    o(0.206 * s, 4.601, -1.912, 0.101, 0.362, 0.121, -0.45, 0.048);
    o(0.29 * s, 3.766, -2.838, 0.128, 0.118, 0.118, -0.5, 0.049, true);
    o(0.34 * s, 4.201, -2.348, 0.122, 0.099, 0.114, 0, 0.029, true);
    o(0.408 * s, 3.33, -1.478, 0.137, 0.815, 0.401, -0.38, 0.09);
    o(0.513 * s, 2.392, -0.917, 0.319, 0.932, 0.522, 0.275, 0.153);
    o(0.402 * s, 2.284, -1.434, 0.302, 0.659, 0.466, -0.28, 0.166);
    const d = s > 0 ? 0.24 : -0.035;
    o(s * 0.433, 1.534, -1.377 + d * 0.3, 0.245, 0.77, 0.258, 0.408, 0.101);
    o(s * 0.434, 1.362, -1.473 + d * 0.4, 0.156, 0.568, 0.185, 0.49, 0.105);
    o(s * 0.451, 0.918, -1.669 + d * 0.55, 0.178, 0.218, 0.202, -0.354, 0.035);
    o(s * 0.448, 0.583, -1.819 + d * 0.77, 0.121, 0.472, 0.134, 0.414 - d * 0.4, 0.066);
    o(s * 0.448, 0.257, -1.961 + d, 0.152, 0.196, 0.164, -0.365, 0.044);
    o(s * 0.451, 0.098, -2.032 + d, 0.187, 0.163, 0.221, -0.24, 0.027);
    // Thigh, stifle, hock, pastern and hoof. The two hind limbs are staggered.
    o(s * 0.482, 2.125, 1.237, 0.373, 0.852, 0.676, 0.41, 0.219);
    o(s * 0.522, 1.793, 1.125, 0.256, 0.726, 0.426, 0.441, 0.138);
    o(s * 0.405, 1.832, 1.737, 0.214, 0.581, 0.282, -0.31, 0.108);
    if (s === 1) {
      o(0.44, 1.25, 1.147, 0.236, 0.686, 0.277, 0.115, 0.154);
      o(0.433, 0.679, 1.231, 0.177, 0.24, 0.207, -0.071, 0.069);
      o(0.428, 0.442, 0.756, 0.12, 0.134, 0.57, -0.386, 0.078);
      o(0.428, 0.264, 0.307, 0.142, 0.142, 0.214, -0.349, 0.046);
      o(0.437, 0.094, 0.179, 0.184, 0.178, 0.245, -0.464, 0.033);
    } else {
      o(-0.452, 1.28, 1.638, 0.254, 0.701, 0.235, -0.63, 0.18);
      o(-0.452, 0.858, 1.978, 0.153, 0.224, 0.179, -0.11, 0.07);
      o(-0.452, 0.51, 1.902, 0.106, 0.478, 0.128, 0.21, 0.047);
      o(-0.452, 0.198, 1.802, 0.151, 0.157, 0.168, 0.145, 0.049);
      o(-0.452, 0.086, 1.722, 0.19, 0.14, 0.204, 0, 0.037);
    }
  }
  o(0, 2.496, 2.131, 0.165, 0.152, 0.436, 0.19, 0.084);
  o(0.02, 2.654, 2.759, 0.257, 0.349, 0.683, 0.22, 0.086);
  o(0.08, 2.587, 3.213, 0.264, 0.282, 0.794, -0.217, 0.13);
  for (let i = 0; i < 10; i++)
    o(
      0.155 * cos(i * 2.52),
      2.44 + 0.167 * sin(i * 2.52),
      3.556 + 0.167 * sin(i * 6.8),
      0.089,
      0.082,
      0.66,
      -0.19 + 0.081 * sin(i),
      0.046,
    );
}
function lion(o) {
  o(0, 1.076, 0.416, 0.78, 0.846, 1.553, -0.158, 0.206);
  o(0, 1.46, -0.602, 0.835, 1.173, 0.977, -0.317, 0.25);
  o(0, 2.119, -1.112, 0.767, 0.91, 0.759, -0.14, 0.143);
  o(0, 2.493, -1.515, 0.572, 0.616, 0.59, 0, 0.11);
  o(0, 2.401, -1.946, 0.241, 0.257, 0.451, 0.203, 0.088);
  o(0, 2.076, -2.062, 0.348, 0.193, 0.366, 0.15, 0.039);
  o(0, 1.912, -1.949, 0.225, 0.271, 0.268, 0, 0.055);
  o(0, 2.476, -2.297, 0.237, 0.113, 0.157, 0.066, 0.037);
  for (const s of sides) {
    o(s * 0.489, 1.061, 1.438, 0.489, 0.783, 0.864, -0.247, 0.146);
    o(s * 0.59, 0.73, 0.891, 0.362, 0.292, 0.857, -0.243, 0.07);
    o(s * 0.555, 1.319, -0.797, 0.343, 0.794, 0.537, -0.38, 0.104);
    o(s * 0.578, 0.864, -1.516, 0.223, 0.281, 0.96, -0.29, 0.073);
    o(s * 0.58, 0.536, -2.341, 0.306, 0.19, 0.387, -0.03, 0.055);
    for (let j = -1.5; j <= 1.5; j++)
      o(s * 0.58 + j * 0.136, 0.491, -2.611 + 0.018 * (j * j), 0.095, 0.141, 0.182, 0, 0.021);
    o(s * 0.482, 2.926, -1.453, 0.181, 0.196, 0.154, 0.27, 0.051);
    o(s * 0.371, 2.401, -1.835, 0.214, 0.247, 0.264, 0.421, 0.055);
    o(s * 0.19, 2.295, -2.222, 0.206, 0.173, 0.211, 0.122, 0.032);
    o(s * 0.254, 2.689, -1.964, 0.221, 0.106, 0.166, -0.352, 0.038);
    o(s * 0.232, 2.578, -2.002, 0.138, 0.102, 0.136, 0, 0.038, true);
    o(s * 0.146, 2.514, -2.397, 0.069, 0.044, 0.067, 0, 0.009, true);
    o(s * 0.171, 2.152, -2.345, 0.207, 0.049, 0.216, 0.209, 0.014, true);
    for (let j = 0; j < 11; j++) {
      const a = j * 0.27;
      o(
        s * (0.263 + 0.481 * sin(a)),
        2.252 + 0.753 * cos(a),
        -1.367 - 0.223 * sin(a),
        0.159,
        0.397,
        0.149,
        0.66 + 0.42 * sin(j),
        0.039,
      );
      o(
        s * (0.252 + 0.549 * sin(a)),
        2.17 + 0.803 * cos(a),
        -0.907,
        0.185,
        0.445,
        0.157,
        0.81 + 0.39 * cos(j),
        0.038,
      );
    }
  }
}
const horse = model([0, 2.42, 0.68], 7.78, 212, steed, 45800);
const guardian = model([0, 1.81, -0.26], 5.67, 203, lion, 36500);
await writeFile(
  'public/assets/rosa.bin',
  gzipSync(Buffer.concat([...horse, ...guardian]), { level: 9 }),
);
