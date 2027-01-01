// Adapted from the local Atlantis project, NyxCatOno (2026). See public/visitors/LICENSE.txt.
import { Color, MathUtils } from 'three/webgpu';

const { smoothstep } = MathUtils;
const enamel = new Color(0xab9378);
const mucosa = new Color(0x773527);
const tongue = new Color(0x652522);
const masks = new WeakMap();

// 六種頭型在頸部經過不同的裁切，右側頂點編號不相同。從 hm08 的
// 上、下唇中央出發，沿開口追蹤兩側嘴角，依網格距離辨識內外唇。
// 單看高度會將互相重疊的唇緣綁在一起。
const upper = 537;
const lower = 540;
function lipMask({ points, order }) {
  const neighbors = new Map();
  const boundary = new Set();
  const stride = points.length / 10;
  for (let i = 0; i < order.length; i += 3) {
    for (let j = 0; j < 3; j += 1) {
      const a = order[i + j];
      const offset = a * 10;
      const y = points[offset + 1] / 25000 - 0.5;
      if (y < 1.523 || y > 1.59 || Math.abs(points[offset] - 12500) > 900 || points[offset + 2] < 14250)
        continue;
      const b = order[i + ((j + 1) % 3)];
      if (!neighbors.has(a)) neighbors.set(a, []);
      neighbors.get(a).push(b);
      if (!boundary.delete(b * stride + a)) boundary.add(a * stride + b);
    }
  }
  const next = new Map();
  boundary.forEach((edge) => next.set(Math.floor(edge / stride), edge % stride));
  const ring = [];
  let id = upper;
  do {
    ring.push(id);
    id = next.get(id);
  } while (id !== upper && id !== undefined && ring.length < 38);
  if (id !== upper || ring.length !== 38 || ring[19] !== lower) {
    throw new Error('Unexpected inner lip contour');
  }
  // 內唇共 38 個點。上唇較密，嘴角在中央兩側各十二段的位置。
  const queue = ring.map((index, i) => ({ index, depth: 0, bottom: i > 12 && i < 26 }));
  const seen = new Set(ring);
  for (const { index, depth, bottom } of queue) {
    if (depth >= 6) continue;
    neighbors.get(index)?.forEach((n) => {
      if (seen.has(n) || !neighbors.has(n)) return;
      seen.add(n);
      queue.push({ index: n, depth: depth + 1, bottom });
    });
  }
  return { ring, queue };
}

// 口腔只在近景網格生成。唇後保留向內收的暗面和帶弧度的上門齒，
// 閉口時由唇遮蔽，張口時能從斜側看見不同深度的口腔。
function interior(g, ring) {
  const start = g.positions.length / 3;
  const y = g.positions[upper * 3 + 1];
  const z = g.positions[upper * 3 + 2];
  for (const i of ring) {
    const p = i * 3;
    const weight = g.weights[i * 4 + 1];
    g.vertex(g.positions[p], g.positions[p + 1], g.positions[p + 2], mucosa, [2, 14, weight], 0.79);
  }
  for (const i of ring) {
    const p = i * 3;
    const weight = g.weights[i * 4 + 1];
    g.vertex(
      g.positions[p] * 1.02,
      g.positions[p + 1] + (0.5 - weight) * 0.007,
      g.positions[p + 2] - 0.012,
      mucosa,
      [2, 14, weight],
      0.185,
    );
  }
  g.band(start, ring.length);
  const center = g.vertex(0, y, z - 0.021, mucosa, [2, 14, 0.5], 0.113);
  for (let j = 0; j < ring.length; j += 1) {
    const back = start + ring.length;
    g.indices.push(center, back + ((j + 1) % ring.length), back + j);
  }
  const bite = g.positions[520 * 3 + 1];
  for (const span of [-2, -1, 1, 2]) {
    const side = Math.abs(span) === 2;
    const sign = Math.sign(span);
    const x = (side ? 0.01134 : 0.00402) * sign;
    const w = side ? 0.00351 : 0.00413;
    const depth = z - (side ? 0.00686 : 0.00518);
    const wear = Math.sin(1561 * z + 621 * y + span * 2.24);
    const edge = bite - (side ? 0.00095 : 0.00192) + span * 0.000071 + wear * 0.000106;
    const tilt = 0.033 * wear - 0.017 * sign;
    // 切緣收圓，外側沿牙弓退向口內。齒縫留在側面，減少正面黑線。
    g.rings(
      [
        [edge, w * 0.48, 0.00053, x, depth, 0.43],
        [edge + 0.00032, w * 0.83, 0.00108, x, depth, 0.79],
        [edge + 0.00109, w * 0.963, 0.00142, x, depth, 0.88],
        [edge + 0.00277, w, 0.00161, x, depth, 0.62],
        [edge + 0.00568, w * 0.92, 0.00133, x, depth, 0.22],
      ],
      12,
      enamel,
      2,
      (u, v, t, a, i, light) => {
        const lateral = (u - x) / w;
        const outside = Math.max(sign * lateral, 0);
        const height = v - edge;
        const bevel = (0.00031 + (side ? 0.00091 : 0.00048) * outside) * lateral ** 2;
        const lipShade = 1 - 0.27 * lateral ** 2 - (side ? 0.23 + 0.28 * outside : 0);
        const curved = t - (u - x) * (x * 38 + tilt) - 0.00039 * lateral ** 2;
        const ripple = 0.00009 * Math.cos(lateral * 6.4 + wear);
        const level = v + (bevel + ripple) * (1 - smoothstep(height, 0.00052, 0.0034)) + tilt * (u - x);
        // 表面的局部座標只供釉質透光和切緣使用，口腔及上顎仍共用同一骨架。
        g.vertex(u, level, curved, enamel, 2, light * lipShade, 1.25 + 0.12 * lateral, height * 170);
      },
    );
  }
  g.oval([0, bite - 0.0045, z - 0.015], [0.013, 0.0036, 0.0076], tongue, [2, 14, 0.57], 16, 6);
}

export default function lips(g, face) {
  if (!masks.has(face)) masks.set(face, lipMask(face));
  const { ring, queue } = masks.get(face);
  // 每側交界以該頭形的口角為準。兩端原本相隔約三毫米，連同旁側皮膚
  // 收向接觸線，避免在微笑或斜視時出現兩個固定的小洞。
  const right = ring[12] * 3;
  const left = ring[26] * 3;
  const rightY = g.positions[right + 1];
  const leftY = g.positions[left + 1];
  for (const { index, depth, bottom } of queue) {
    const strength =
      (1 - smoothstep(depth, 3, bottom ? 7 : 10)) *
      (1 - smoothstep(Math.abs(g.positions[index * 3]), 0.0108, 0.022));
    const offset = index * 4;
    if (g.joints[offset] !== 2 || g.joints[offset + 1] !== 14) continue;
    const x = g.positions[index * 3];
    const height = x < 0 ? leftY : rightY;
    const extent = g.positions[x < 0 ? left : right];
    const outer = smoothstep(x / extent, 0.51, 0.936);
    const seam = outer * (1 - smoothstep(depth, 0, 3));
    const y = index * 3 + 1;
    g.positions[y] += 0.77 * seam * MathUtils.clamp(height - g.positions[y], -0.0019, 0.0019);
    const jaw = MathUtils.lerp(g.weights[offset + 1], bottom ? 0.91 : 0.018, strength);
    const follow = MathUtils.lerp(jaw, 0.365, seam * 0.68);
    g.weights[offset + 1] = follow;
    g.weights[offset] = 1 - follow;
    const corner = smoothstep(Math.abs(g.positions[index * 3]), 0.012, 0.021);
    const attenuation = 1 - (0.6 - 0.28 * corner) * (1 - smoothstep(depth, 0, 2));
    for (let i = 0; i < 3; i += 1) g.colors[index * 3 + i] *= attenuation;
  }
  interior(g, ring);
}
