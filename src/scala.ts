import { type Yard, grid, repeat, sides, tau, sin, cos, PI } from './masonry.ts';

// The NW corner enclosure and upper flight are inferred. The continuous
// walking surface and the individual wedge treads share the same pitch.
export const tower = { x: -26.43, d: 5.1, r: 1.53, rise: 31, turns: 8, steps: 24 };
export const flight = 6.4;
const pitch = tower.rise / tower.turns;

export function spiralHeight(x: number, d: number, previous: number) {
  const dx = x - tower.x;
  const dy = d - tower.d;
  const r = Math.hypot(dx, dy);
  if (r > tower.r || r < 0.36 || previous < -0.6 || previous > 31.6) return undefined;
  const base = (pitch * Math.atan2(dy, dx)) / tau;
  return Math.min(31, Math.max(0, base + Math.round((previous - base) / pitch) * pitch));
}
export function stairWall(x: number, d: number, y: number) {
  if (y < -0.1 || y > 32.1) return false;
  const dx = x - tower.x;
  const dy = d - tower.d;
  const r = Math.hypot(dx, dy);
  if (r > 1.85) return false;
  if (r < 0.51) return true;
  if (r < 1.34) return false;
  return !(dx > 0 && Math.abs(dy) < 0.57 && (y < 0.46 || y > 30.54));
}

export function spiral(b: Yard) {
  const { x, d, steps, rise, turns } = tower;
  const da = tau / steps;
  const dh = pitch / steps;
  const tread = grid(4, 1, (u, v) => {
    const r = 0.298 + v * 1.28;
    return [cos(da * u) * r, 0, -sin(da * u) * r];
  });
  b.at([x, 0, -d], 0, () => {
    b.rod('stone', 0, rise / 2, 0, 0.334, rise + 1.1, 1, 24);
    repeat(steps, (i) => {
      const opening = i < 2 || i >= steps - 2;
      b.at([0, 0, 0], da * (i + 0.5) - PI / 2, () => {
        b.box('inside', 0, opening ? 16.79 : 15.99, 1.65, 0.488, opening ? 27.97 : 32.14, 0.276);
        b.box('trim', 0, 32.13, 1.65, 0.49, 0.163, 0.355);
      });
    });
    repeat(turns * steps, (i) => {
      b.at([0, (i + 1) * dh, 0], da * i, () => {
        b.put(tread, 'stone', [0, 0, 0]);
        b.box('inside', 0.936, -dh / 2, 0, 1.244, dh, 0.019);
        b.bar('lead', [1.421, 0.93, 0], [cos(da) * 1.421, 0.93 + dh, -sin(da) * 1.421], 0.035);
        if (i % 3 === 0) b.rod('lead', 1.421, 0.456, 0, 0.024, 0.953);
        if (i % 12 === 5) {
          b.box('bronze', 1.471, 1.84, 0, 0.144, 0.4, 0.18);
          b.box('lamp', 1.392, 1.84, 0, 0.038, 0.331, 0.126);
        }
      });
    });
    sides((s) => b.rod('trim', 1.576, 1.4, s * 0.796, 0.099, 2.8));
    b.at([1.61, 0, 0], PI / 2, () => b.arch('trim', 0, 2.67, 0, 1.56, 1.093, 0.131, 0.341));
    for (const y of [0.26, 2.45, 5, 9, 13, 17, 21, 25, 29, 31.87]) {
      repeat(20, (i) =>
        b.at([0, y, 0], (i + 2.5) * da - PI / 2, () => b.box('trim', 0, 0, 1.811, 0.51, 0.126, 0.147)),
      );
    }
  });
}
