import { locate, type route } from './itinerary.ts';

const { atan2, cos, floor, max, min, sin } = Math;

function ease(t: number) {
  const x = max(0, min(t, 1));
  return x * x * (3 - 2 * x);
}

// All lap-dependent motion settles before the route clock wraps back to walking.
export function attention(id: number, seconds: number, path: ReturnType<typeof route>, look: boolean) {
  const { distance, heading, pace, stride, elapsedStop: t, pause, lap, x, z } = path;
  const phase = id * 2.39996;
  const clock = phase + seconds * (0.91 + 0.13 * cos(phase));
  const hand = cos(phase) < 0 ? -1 : 1;

  // Look half a second ahead, using the sine across the route's heading seam.
  const ahead = { x: 0, z: 0, heading: 0 };
  locate(id, distance + 0.54 * pace * stride, ahead);
  const bend = sin(ahead.heading - heading);
  const scan = (0.179 + 0.053 * sin(phase)) * sin(clock + 0.62 * sin(1.71 * clock)) * cos(0.47 * clock);
  const walking = scan + 0.42 * bend;
  const eyes = 0.043 * cos(1.29 * clock + phase) + 0.12 * bend;

  // The eyes arrive first and turn back towards the route before the shoulders.
  const beat = phase + lap * 1.83;
  const start = -0.43 + 0.17 * sin(beat);
  const release = 1.03 + 0.16 * cos(beat * 1.37);
  const focus = (time: number) => ease((time - start) / 1.08) * ease((pause - time) / release);
  const interest = look ? focus(t) : 0;
  const lead = look ? focus(t + 0.15) - interest : 0;
  const delta = atan2(-x, -z) - heading;
  const front = cos(delta);
  // Let the target pass behind the back without changing sides abruptly.
  const turn = (1.19 - 0.17 * front) * sin(delta);
  const yaw = walking + interest * (turn + 0.24 * scan - walking);
  const glance = eyes * (1 - 0.7 * interest) + 0.76 * lead * (turn - walking);
  const pitch = interest * (0.379 + 0.041 * sin(beat * 1.71) + 0.015 * sin(1.54 * clock));

  // Choose one short gesture per stop, with occasional hands-down pauses.
  const choice = id * 0.236068 + lap * 0.414214 + 0.027;
  const kind = floor(5 * (choice - floor(choice)));
  const middle = pause * (0.5 + 0.105 * sin(beat * 1.21));
  const span = pause * (0.276 + 0.043 * cos(beat * 0.87));
  const local = t - middle;
  const lift = ease((local + span) / 0.61) * ease((span - local) / 0.69);
  const visible = ease((front + 0.48) / 0.6);
  const reach = lift * interest * visible;
  const dip = 0.03 + 0.022 * cos(beat * 1.59);
  const nod = dip * ease((local + 0.19) / 0.22) * ease((0.41 - local) / 0.38);
  return {
    yaw,
    pitch,
    glance,
    interest,
    // Use the nearer arm when looking across the body. Latch the side to
    // the stopped bearing, not to the animated head, to prevent hand swaps.
    hand: (kind === 3 || kind === 0) && Math.abs(turn) > 0.2 ? Math.sign(turn) : hand,
    point: kind === 0 ? reach : 0,
    palm: kind === 1 ? lift : 0,
    hip: kind === 2 ? lift : 0,
    shade: kind === 3 ? reach : 0,
    nod,
  };
}
