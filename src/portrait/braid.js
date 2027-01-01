// Adapted from the local Atlantis project, NyxCatOno (2026). See public/visitors/LICENSE.txt.
import { MathUtils } from 'three/webgpu';
import { sequence, sides, tau } from './peopleMesh.js';

const { cos, sin, abs, PI } = Math;

// 三股髮束沿扁八字穿織。兩側的捻距、鬆緊和下垂方向各自固定，
// 遮擋帶沿著每次交叉移動，轉頭時仍黏在同一股頭髮上。
export default function braid(g, style, side, length, metal, filament) {
  const { seed, hair } = style;
  const random = sequence(seed * 11371 + side * 929);
  const phase = random() * tau;
  const reach = length * (0.988 + random() * 0.024);
  const knots = (reach > 0.2 ? 3.76 : 2.84) + 0.18 * random();
  const lean = side * (0.024 + 0.008 * random());
  const x = side * 0.055 + lean;
  const y = 1.666 - reach;
  const z = reach > 0.2 ? -0.144 : -0.098;
  const steps = reach > 0.2 ? 48 : 36;
  const count = 8;
  for (let h = 0; h < 3; h += 1) {
    const offset = (tau * h) / 3;
    const tint = 0.77 + 0.37 * random();
    const path = Array.from({ length: steps + 1 }, (_, j) => {
      const t = j / steps;
      const gather = MathUtils.smoothstep(t, 0.86, 1);
      const taper = 0.96 - 0.43 * t - 0.25 * gather;
      const bend = sin(PI * t);
      const turns = knots * (0.87 * t + 0.13 * t * t) + 0.063 * bend * sin(phase + 10 * t);
      const a = tau * turns + offset + phase;
      const curl = 0.49 * sin(phase + 5.5 * t) + 0.146 * cos(phase + 17 * t) * bend;
      const fullness = 1 + bend * (0.15 * sin(16 * t + offset) + 0.078 * cos(a + 0.24));
      const u = 0.0137 * sin(a) * fullness;
      const v = 0.0084 * sin(2 * a) * fullness;
      const centreX = x - lean * (1 - t) + side * (0.008 + 0.0033 * cos(11 * t + phase)) * bend;
      const centreZ = z - (0.073 + z) * (1 - t) - 0.011 * bend;
      const dx = side * (u * cos(curl) - v * sin(curl)) * taper;
      const dz = (u * sin(curl) + v * cos(curl)) * taper;
      const r = 0.009 * taper * (1 + 0.094 * cos(2 * a + 0.4) + 0.099 * sin(7 * t + offset));
      return [
        centreX + dx,
        y + (1 - t) * reach,
        centreZ + dz,
        r,
        tint * (1.02 + 0.16 * sin(2 * a) - 0.27 * gather),
        centreX,
        centreZ,
      ];
    });
    const first = g.positions.length / 3;
    g.cord(path, hair, 2, count);
    // 拉平互相擠壓的內側，讓向外蓬起的稜線接到相鄰的纖維。
    const lockPoint = (j, k) => first + j * count + (k % count);
    path.forEach(([px, , pz, , , cx, cz], j) => {
      for (let k = 0; k < count; k += 1) {
        const id = lockPoint(j, k);
        const i = id * 3;
        const dx = g.positions[i] - px;
        const dz = g.positions[i + 2] - pz;
        const indent = MathUtils.smoothstep(dx * (cx - px) + dz * (cz - pz), -0.00002, 0.00009);
        const ridge = sin(k * tau * 0.375 + j * 0.18 + h + phase);
        const swell = 0.137 * ridge + 0.087 * sin(k * PI * 0.5 + j * 0.11) - 0.16 * indent;
        g.positions[i] += dx * swell;
        g.positions[i + 2] += dz * (swell - 0.14);
        const shade = (1 - 0.68 * indent) * (1 + 0.33 * ridge + 0.17 * cos(k * 3 + 0.21 * j + phase));
        for (let c = 0; c < 3; c += 1) g.colors[i + c] *= shade;
        g.uv[id * 2] = abs(k - 4) * 0.23;
        g.uv[id * 2 + 1] = -1.1 - j * 0.086 - h * 0.13;
      }
    });
    // 從編織截面抽出少量鬆絲。兩端埋回髮束，避免辮子外側的懸空短線。
    for (let i = 0; i < 28; i += 1) {
      const start = Math.floor(((i + random()) * (steps - 4)) / 28);
      const mid = start + 2;
      const [cx, , cz, , , coreX, coreZ] = path[mid];
      let k = 0;
      let peak = -Infinity;
      for (let q = 0; q < count; q += 1) {
        const point = lockPoint(mid, q) * 3;
        const dx = g.positions[point] - cx;
        const dz = g.positions[point + 2] - cz;
        const out = dx * (cx - coreX) + dz * (cz - coreZ);
        if (out > peak) {
          peak = out;
          k = q;
        }
      }
      // 細絲離開辮緣，寬綹隨髮束起伏。用截面上的相鄰採樣點決定髮帶寬度，
      // 使每一綹都朝向當地髮面，不會垂到肩上就轉成側對鏡頭的薄線。
      k += count + (i % 3) - 1;
      const narrow = i % 3 === 0;
      const r = narrow ? 0.00012 + 0.00013 * random() : 0.00037 + 0.00044 * random();
      const lift = narrow ? 0.89 + 0.53 * random() : 0.35 + 0.33 * random();
      const tone = (0.38 + 2.89 * random()) * tint;
      const p = g.positions;
      const base = p.length;
      for (let j = 0; j <= 4; j += 1) {
        const index = start + j;
        const point = lockPoint(index, k) * 3;
        const a = lockPoint(index, k - 1) * 3;
        const b = lockPoint(index, k + 1) * 3;
        const [px, py, pz] = path[index];
        const arch = sin((j * PI) / 4);
        const scale = 0.89 + lift * arch;
        const dx = p[b] - p[a];
        const dy = p[b + 1] - p[a + 1];
        const dz = p[b + 2] - p[a + 2];
        const width = (r * (0.08 + 0.92 * arch)) / Math.hypot(dx, dy, dz);
        const firstPoint = p.length / 3;
        const drift = 0.19 * sin(0.83 * i + j * 0.91) * arch;
        for (const edge of sides) {
          const d = drift + edge * width;
          g.vertex(
            px + (p[point] - px) * scale + d * dx,
            py + (p[point + 1] - py) * scale + d * dy,
            pz + (p[point + 2] - pz) * scale + d * dz,
            hair,
            2,
            tone * (0.49 + 0.55 * arch),
            -arch,
          );
        }
        if (j) g.band(firstPoint - 2, 2, false);
      }
      // 跨過兩股交織處的散絲沿弧線收回，不跟著下面的髮束急折。
      for (let c = base; c < base + 6; c += 1) {
        const middle = p[c + 12];
        p[c + 12] = middle * 0.54 + 0.23 * (p[c + 6] + p[c + 18]);
        p[c + 6] = p[c + 6] * 0.5 + 0.25 * (p[c] + middle);
        p[c + 18] = p[c + 18] * 0.5 + 0.25 * (p[c + 24] + middle);
      }
    }
  }
  // 翻邊金箍箍住三束交叉點，底下留下參差的短穗。
  const cuff = [
    [-0.0048, 0.0067],
    [-0.0041, 0.0087],
    [-0.0026, 0.0086],
    [-0.002, 0.0079],
    [0.002, 0.0079],
    [0.0026, 0.0086],
    [0.0041, 0.0087],
    [0.0048, 0.0067],
  ];
  g.rings(
    cuff.map(([dy, r]) => [y + dy, r, r, x, z]),
    13,
    metal,
    2,
  );
  for (let i = 0; i < 13; i += 1) {
    const a = (tau * i) / 13;
    const span = 0.016 + 0.018 * random();
    const tint = 0.72 + 0.65 * random();
    const plume = Array.from({ length: 6 }, (_, j) => {
      const t = j / 5;
      const r = 0.0024 + 0.0032 * sin(PI * t) + 0.0018 * t;
      return [
        x + r * cos(a + 0.6 * t) + lean * t * 0.29,
        y - span * t,
        z + r * sin(a + 0.6 * t),
        0.0036 * (1.04 - t * t),
        tint * (0.41 + t),
      ];
    });
    filament(g, plume, hair, 2, true, i, y + 0.01, z);
  }
}
