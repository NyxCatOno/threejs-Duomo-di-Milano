// Applied pieces are cut on the finished coat, including its wrinkles. All
// layers share the waist blend so the zip cannot detach as the wearer turns.
import { Color, MathUtils } from 'three/webgpu';
import type { portrait } from './portrait/portrait.js';

type Needlework = ReturnType<typeof portrait>;
type Cut = (t: number) => [number, number, number];
const { smoothstep, lerp } = MathUtils;
// The coat and its trim must follow exactly the same joints. The fly stays
// on the pelvis, each panel follows its thigh below the hip crease.
export function coatWeights(model: Needlework, x: number, y: number) {
  const i = model.weights.length - 4;
  if (y > 1.315 && Math.abs(x) > 0.103) {
    const lift = smoothstep(y, 1.315, 1.437) * smoothstep(Math.abs(x), 0.103, 0.193);
    model.joints[i] = 1;
    model.joints[i + 1] = x < 0 ? 25 : 26;
    model.weights[i] = 1 - lift;
    model.weights[i + 1] = lift;
    return;
  }
  const lower = y < 0.948;
  const blend = lower
    ? (1 - smoothstep(y, 0.817, 0.948)) * smoothstep(Math.abs(x), 0.002, 0.052)
    : smoothstep(y, 1.025, 1.175);
  model.joints[i] = 0;
  model.joints[i + 1] = lower ? (x < 0 ? 3 : 8) : 1;
  model.weights[i] = 1 - blend;
  model.weights[i + 1] = blend;
}

export default function tailoring(
  model: Needlework,
  rows: number[],
  coat: number,
  hem: number,
  jacket: boolean,
  trim: number,
) {
  const { positions, indices, fabric, uv, colors, joints, weights } = model;
  const wool = new Color(coat);
  const shadow = wool.clone().multiplyScalar(0.39);
  const button = new Color(trim).lerp(new Color(0xa68459), 0.33);
  const metal = new Color(0xb29670);
  const column = (row: number, x: number) => {
    let k = row + 16;
    while (k < row + 48 && positions[k * 3] < x) k += 1;
    const left = 3 * (k - 1),
      right = k * 3;
    const u = (x - positions[left]) / (positions[right] - positions[left]);
    return lerp(positions[left + 2], positions[right + 2], MathUtils.clamp(u, 0, 1));
  };
  const front = (x: number, y: number) => {
    let j = 2;
    while (j < rows.length - 2 && positions[rows[j] * 3 + 1] < y) j += 1;
    const lo = rows[j - 1],
      hi = rows[j];
    const y0 = positions[lo * 3 + 1],
      y1 = positions[hi * 3 + 1];
    return lerp(column(lo, x), column(hi, x), MathUtils.clamp((y - y0) / (y1 - y0), 0, 1));
  };
  function vertex(
    x: number,
    y: number,
    z: number,
    tone: Color,
    shade: number,
    kind: number,
    u: number,
    v: number,
  ) {
    positions.push(x, y, z);
    colors.push(tone.r * shade, tone.g * shade, tone.b * shade);
    fabric.push(kind);
    uv.push(u, v);
    joints.push(0, 0, 0, 0);
    weights.push(1, 0, 0, 0);
    coatWeights(model, x, y);
  }
  // Alternating highlights on the two folded edges and a shadow below the welt.
  function ribbon(
    cut: Cut,
    steps: number,
    height: number,
    rise: number,
    tone: Color,
    kind: number,
    slope = 0,
  ) {
    const width = [-1, -0.91, -0.76, -0.58, 0, 0.58, 0.76, 0.91, 1];
    const profile = [0, 0.73, 1, 0.89, 0.94, 0.89, 1, 0.73, 0];
    const shade = [0.43, 0.86, 1.1, 0.81, 0.94, 0.83, 1.09, 0.87, 0.41];
    for (let j = 0; j <= steps; j += 1) {
      const [x, y, radius] = cut(j / steps);
      const first = fabric.length;
      for (let k = 0; k < width.length; k += 1) {
        const dx = width[k] * radius;
        const h = y + slope * dx;
        const z = front(x + dx, h) + height + rise * profile[k];
        vertex(x + dx, h, z, tone, shade[k], kind, dx, h);
        if (j && k) {
          const p = first + k,
            q = p - width.length;
          indices.push(q - 1, q, p, p, p - 1, q - 1);
        }
      }
    }
  }
  function stud(x: number, y: number, r: number, depth: number, color: Color) {
    const centre = front(x, y) + depth;
    const width = [1, 1, 0.86, 0.62, 0.62, 0.01],
      heights = [0, 0.003, 0.004, 0.004, 0.0025, 0.0026];
    for (let j = 0; j < width.length; j += 1) {
      const start = fabric.length;
      for (let i = 0; i < 16; i += 1) {
        const a = (i * Math.PI) / 8;
        const size = r * width[j];
        vertex(
          x + size * Math.cos(a),
          y + size * Math.sin(a),
          centre + heights[j],
          color,
          j === 4 ? 0.46 : 0.94,
          9,
          0,
          0,
        );
        if (j) {
          const p = start + i,
            q = start + ((i + 1) % 16);
          indices.push(p - 16, q - 16, p, p, q - 16, q);
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    const pocket: Cut = (t) => [
      s * (0.089 + 0.043 * t + 0.005 * Math.sin(t * Math.PI)),
      0.982 + 0.137 * t,
      0.012,
    ];
    ribbon(pocket, 14, 0.002, 0.003, shadow, 1, -s * 0.28);
    ribbon(
      (t) => {
        const [x, y] = pocket(t);
        return [x + s * 0.004, y, 0.009];
      },
      14,
      0.004,
      0.004,
      wool,
      21,
      -s * 0.28,
    );
  }
  if (jacket) {
    // A ribbed inner layer, rounded lapels and metal teeth on a narrow tape.
    ribbon(
      (t) => [0, 1.286 + t * 0.181, 0.002 + 0.061 * Math.sin(t * 1.43)],
      22,
      0.001,
      0.002,
      shadow,
      19,
    );
    for (const side of [-1, 1]) {
      ribbon(
        (t) => [
          side * (0.006 + 0.064 * Math.sin(1.43 * t)),
          1.285 + t * 0.184,
          0.005 + 0.022 * Math.sin(t * 1.97),
        ],
        25,
        0.003,
        0.014,
        wool,
        21,
        -side * 0.22,
      );
      ribbon(
        (t) => [side * (0.005 + 0.046 * Math.sin(t * 1.16)), 1.286 + 0.18 * t, 0.0025],
        24,
        0.009,
        0.003,
        shadow,
        1,
      );
    }
    const line: Cut = (t) => [0.0016 * Math.sin(t * 8), lerp(hem + 0.012, 1.287, t), 0.012];
    ribbon(line, 38, 0.002, 0.004, wool, 21);
    ribbon(
      (t) => {
        const [x, y] = line(t);
        return [x, y, 0.0037];
      },
      38,
      0.007,
      0.002,
      shadow,
      22,
    );
    stud(0, 1.28, 0.0066, 0.011, metal);
    ribbon((t) => [0.002 * t, 1.251 + 0.029 * t, 0.0046 - 0.002 * t], 5, 0.012, 0.002, metal, 9);
  } else {
    ribbon((t) => [0.003, lerp(hem + 0.008, 1.465, t), 0.018], 40, 0.001, 0.004, wool, 21);
    for (let k = 0; k < 5; k += 1) stud(0.004, 1.388 - k * 0.089, 0.008, 0.006, button);
  }
}
