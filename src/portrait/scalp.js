// Adapted from the local Atlantis project, NyxCatOno (2026). See public/visitors/LICENSE.txt.
// 在無因次橢球上取頭顱的凸包支撐距離，讓同一種梳髮服貼不同額骨。
// 只在建構人物時取樣，髮束和髮帶讀取同一張距離表。
const { cos, sin, PI, floor, max, min } = Math;
const rows = 24;
const columns = 56;
const start = -0.86;
const arc = PI / 2 - start;

export default function hairSurface(g, height) {
  const vertices = [];
  const lift = height - 1.635;
  for (let i = 0; i < g.positions.length; i += 3) {
    const y = g.positions[i + 1];
    if (y < 1.545) continue;
    const x = g.positions[i];
    const z = g.positions[i + 2] + 0.003;
    // 排除耳輪、鼻梁及顴骨，以免髮線跟著凸出。
    // 耳輪最高點因頭型可達 1.640 m。整圈一起排除，避免鬢角凸成尖板。
    if ((y < 1.632 && z > 0.048) || (y < 1.643 && Math.abs(x) > 0.068 && z > -0.035)) continue;
    vertices.push(x / 0.081, (y - 1.635) / lift, z / 0.109);
  }
  const table = new Float32Array(columns * (rows + 1));
  for (let j = 0; j <= rows; j += 1) {
    const t = start + (arc * j) / rows;
    for (let i = 0; i < columns; i += 1) {
      const a = (i * 2 * PI) / columns;
      const x = sin(a) * cos(t);
      const y = sin(t);
      const z = cos(a) * cos(t);
      let r = 0.884;
      for (let k = 0; k < vertices.length; k += 3) {
        r = max(r, x * vertices[k] + y * vertices[k + 1] + z * vertices[k + 2]);
      }
      table[j * columns + i] = r;
    }
  }
  return (a, t, volume) => {
    const u = a / (PI * 2);
    const v = min(rows - 0.00001, max(0, ((t - start) * rows) / arc));
    const f = (u - floor(u)) * columns;
    const i = floor(f) % columns;
    const j = floor(v);
    const left = j * columns + i;
    const right = j * columns + ((i + 1) % columns);
    const k = f - floor(f);
    const lo = table[left] * (1 - k) + table[right] * k;
    const hi = table[left + columns] * (1 - k) + table[right + columns] * k;
    const radius = lo + (hi - lo) * (v - j);
    return [
      (0.081 * radius + volume) * sin(a) * cos(t),
      1.635 + (lift * radius + volume) * sin(t),
      -0.003 + (0.109 * radius + volume) * cos(a) * cos(t),
    ];
  };
}
