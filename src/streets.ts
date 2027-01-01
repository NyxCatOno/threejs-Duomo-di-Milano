export type Plan = [number, number][];
export type Block = {
  id: number;
  p: Plan;
  holes?: Plan[];
  height?: number;
  levels?: number;
  name?: string;
};
export const tailored = [1329872350, 416169906, 139242416, 416169903];
export const metro = { x: 41.25, z: 106.3, w: 3.34, l: 4.1 };
export const terrace = { x: -59.82, start: 6.5, count: 7, pitch: 3.816 };
export const portici: [number, number, number, number, number][] = [
  [-65, -15, 32, 8, 29],
  [-65, 66, 157, 16, 29],
  [62, 81, 158, 13, 23],
];

function contains(p: Plan, x: number, z: number) {
  let yes = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i, i += 1) {
    const [a, b] = p[i],
      [c, d] = p[j];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) yes = !yes;
  }
  return yes;
}

const occupied = new Map<number, Block[]>();
const cell = (x: number, z: number) => Math.floor(x / 16) * 256 + Math.floor(z / 16);
export function prepare(blocks: Block[]) {
  occupied.clear();
  const buildings = blocks.filter((b) => !tailored.includes(b.id));
  buildings.forEach((b) => {
    // Recess shops beneath the open colonnades. Keep the mapped street corners.
    const north = b.id === 1329872358 || b.id === 1329872356;
    if (north || b.id === 104245934)
      b.p = b.p.map(([x, z]) => [north ? Math.min(x, -72) : Math.max(x, 69), z]);
    if ([1329872356, 1329872358, 166623700, 166623707].includes(b.id)) {
      b.p = b.p.map(([x, z]) => {
        const d = Math.abs(z - 49);
        if (d < 8 && d > 4.6 && x > -245) z = 49 + Math.sign(z - 49) * 8.14;
        if (Math.abs(x + 157) < 8.25 && d >= 17.5) x = -157 + Math.sign(x + 157) * 8.25;
        return [x, z];
      });
    }
    const xx = b.p.map((p) => p[0]),
      zz = b.p.map((p) => p[1]);
    for (let x = Math.floor(Math.min(...xx) / 16); x <= Math.floor(Math.max(...xx) / 16); x += 1)
      for (let z = Math.floor(Math.min(...zz) / 16); z <= Math.floor(Math.max(...zz) / 16); z += 1) {
        const k = x * 256 + z;
        if (!occupied.has(k)) occupied.set(k, []);
        occupied.get(k)!.push(b);
      }
  });
  return buildings;
}
export function cityBlocked(x: number, z: number) {
  if (Math.abs(Math.abs(x) - metro.x) < metro.w + 0.43 && Math.abs(z - metro.z) < metro.l + 0.73)
    return true;
  if (
    Math.abs(x - terrace.x) < 2.13 &&
    z > terrace.start - terrace.pitch / 2 - 0.24 &&
    z < terrace.start + (terrace.count - 0.5) * terrace.pitch + 0.24
  )
    return true;
  if (Math.abs(x) < 9.4 && Math.abs(z - 107.5) < 9) return true;
  if (Math.abs(x) < 47 && z < 98 && z > -174) return false;
  if (
    Math.abs(Math.abs(x) - 50) < 0.73 &&
    z >= 8 &&
    z <= 106 &&
    Math.abs((z - 9) / 24 - Math.round((z - 9) / 24)) < 0.031
  )
    return true;
  if (x > 69 && x < 97 && ((z > 17.7 && z < 40.3) || (z > 56.7 && z < 81.3))) return true;
  if (x < -61.4 && x > -74.8 && Math.abs(z - 49) > 6.62 && Math.abs(z - 49) < 17.32) return true;
  if (x < -243.72 && x > -246.4 && Math.abs(z - 49) > 4.24 && Math.abs(z - 49) < 7.81) return true;
  if (x <= -74 && x >= -246 && Math.abs(z - 49) < 7.7 && Math.abs(x + 157) > 17.8)
    return Math.abs(z - 49) > 6.35;
  if (x < -139 && x > -175 && Math.abs(z - 49) < 18) return Math.abs(z - 49) + Math.abs(x + 157) > 23.9;
  if (Math.abs(x + 157) < 7.9 && z > -2 && z < 102) return Math.abs(x + 157) > 6.43;
  for (const [line, left, right, n] of portici) {
    if (z < left - 0.5 || z > right + 0.5) continue;
    const u = ((z - left) * n) / (right - left);
    if (Math.abs(x - line) < 1.17 && Math.abs(u - Math.round(u)) < 0.17) return true;
    const d = (x - line) * Math.sign(line);
    if (d > 5.6 && d < 9) return true;
  }
  return (
    occupied
      .get(cell(x, z))
      ?.some((b) => contains(b.p, x, z) && !b.holes?.some((h) => contains(h, x, z))) ?? false
  );
}
