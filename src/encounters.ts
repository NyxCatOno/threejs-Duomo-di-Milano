import type { route } from './itinerary.ts';

type Path = ReturnType<typeof route>;
const { cos, floor, max, min, sin, sqrt } = Math;

function ease(t: number) {
  const x = max(0, min(t, 1));
  return x * x * (3 - 2 * x);
}

export function encounter(id: number, path: Path, paths: Path[], count: number) {
  let yaw = 0;
  let nod = 0;
  let smile = 0;
  let wave = 0;
  // Use the visitor's usual gesture hand even as a turn changes the line of sight.
  const side = cos(id * 2.39996) < 0 ? -1 : 1;
  const lane = floor(id / 24);
  // The two families of circuits alternate. The next lane on the same
  // circuit walks the other way, with four visitors spaced six IDs apart.
  for (let row = lane - 2; row <= lane + 2; row += 4) {
    if (row < 0) continue;
    const end = min(count, (row + 1) * 24);
    for (let j = row * 24 + (id % 6); j < end; j += 6) {
      const other = paths[j];
      if (!other || !path.stride || !other.stride) continue;
      const dx = other.x - path.x;
      const dz = other.z - path.z;
      const squared = dx * dx + dz * dz;
      if (squared >= 4.6 ** 2) continue;

      // Both walkers make the same choice. The lap changes only at zero stride.
      const seed =
        min(id, j) * 0.236068 + max(id, j) * 0.414214 + (path.lap + other.lap) * 0.131966 + 0.14;
      const choice = seed - floor(seed);
      if (choice >= 0.36) continue;
      const leads = choice < 0.18 ? id < j : id > j;
      const warmth = 1 - (choice % 0.18) / 0.18;
      const front = sin(path.heading);
      const right = cos(path.heading);
      const otherFront = sin(other.heading);
      const otherRight = cos(other.heading);
      const ahead = dx * front + dz * right;
      const facing = -dx * otherFront - dz * otherRight;
      const gap = min(ahead, facing);
      if (gap <= 0) continue;

      const range = sqrt(squared);
      const lateral = dx * right - dz * front;
      const opposite = ease((-front * otherFront - right * otherRight - 0.2) / 0.75);
      const moving = ease(path.stride) * ease(other.stride) * opposite;
      const glance = moving * ease(((leads ? 4.6 : 4.18) - range) / 1.45) * ease(gap / 1.4);
      yaw += 0.85 * glance * (lateral / range);
      smile = max(smile, glance * (0.28 + 0.72 * warmth));

      // A single hand lifts. The other walker answers with a short dip.
      if (!leads) {
        const until = gap / (path.pace + other.pace);
        const dip = ease((1.08 - until) / 0.25) * ease((until - 0.44) / 0.39);
        nod = max(nod, 0.11 * warmth * glance * dip);
      } else if (warmth > 0.72) {
        const lift = moving * ease((4.25 - range) / 1.4) * ease((gap - 0.25) / 1.5);
        // A second greeting blends through the first wrist movement.
        wave += (1 - wave) * lift;
      }
    }
  }
  return { yaw, nod, smile, wave, side } as const;
}
