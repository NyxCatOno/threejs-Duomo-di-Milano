// Cadence and counter-rotation adapted from the local Atlantis gait controller.
// See public/visitors/LICENSE.txt and public/credits.txt.
import * as T from 'three/webgpu';
import { capacity, type route } from './itinerary.ts';
import { walk } from './visitorStride.ts';
import { attention } from './visitorAttention.ts';
import { eyes } from './visitorGaze.ts';
import { arms } from './visitorArms.ts';
import { drape } from './visitorDrape.ts';
import type { encounter } from './encounters.ts';

const { sin, cos, PI, floor, abs } = Math;
const { lerp } = T.MathUtils;

// A different stride and bearing for each wearer, including people sharing
// clothes. The backpack travels with the outfit, not the route.
const traits = Array.from({ length: capacity }, (_, id) => {
  const variant = (id + floor(id / 48) * 17) % 48;
  const pack = variant % 3 === 0 || variant % 5 === 3;
  const bias = sin(id * 4.272 + 0.53);
  return {
    pack,
    bias,
    length: 1.222 + 0.073 * bias - (pack ? 0.022 : 0),
    scale: 0.931 + ((id * 13 + 7) % 17) * 0.008,
    energy: 0.5 + 0.5 * cos(id * 2.721 + 1.37),
    stance: 0.5 + 0.5 * sin(id * 1.493 + 0.6),
  };
});

export function strideLength(id: number, pace: number) {
  return traits[id].length + 0.159 * (pace - 1.18);
}

export function pose(
  mesh: T.SkinnedMesh,
  id: number,
  seconds: number,
  path: ReturnType<typeof route>,
  look: boolean,
  other?: ReturnType<typeof encounter>,
  daylight = 1,
) {
  const { x, z, heading, stride, distance } = path;
  const style = traits[id];
  const { scale, bias, energy, stance, pack } = style;
  const length = strideLength(id, path.pace);
  const span = length * scale;
  const direction = path.departing ? 1 : -1;
  const halt = path.stop / span + id * 0.347;
  // Reserve over a third of a cycle to settle both feet at a stop.
  // The phase correction and its derivative both vanish at cruising speed.
  const extra = (direction * halt - 0.5 * floor(2 * (direction * halt - 0.36))) * span;
  const cycle = (distance - direction * extra * (1 - stride) ** 2) / span + id * 0.347;
  const phase = 2 * PI * cycle;
  const sway = sin(phase) * stride;
  const swing = cos(phase - 0.12) * stride;
  const clock = seconds * (0.92 + energy * 0.19) + id * 2.346;
  const breathe = sin(clock * (1.66 + 0.4 * stance) + 0.16 * sin(0.67 * clock));
  const rest = (0.72 * sin(1.12 * clock + 0.47 * sin(clock * 0.76)) + 0.28 * bias) * (1 - stride);
  const cue = attention(id, seconds, path, look);
  cue.shade *= daylight;
  const greeting = 1 - cue.interest;
  const turn = cue.yaw + (other?.yaw ?? 0) * greeting;
  const casual = stride * (1 - (other?.smile ?? 0)) * (0.015 + 0.009 * energy);
  const nod =
    cue.nod + (other?.nod ?? 0) * greeting + casual * sin(clock * 1.43 + 0.51 * sin(3.1 * clock));
  const { bones } = mesh.skeleton;
  mesh.position.set(x, -0.9 - 0.008 * scale, z);
  mesh.rotation.y = heading;
  mesh.scale.setScalar(scale);

  const height = 0.909 - 0.061 * (length - 1.16) - (0.019 + 0.005 * energy) * cos(2 * (phase - 0.14));
  bones[0].position.set(
    -(0.0225 + 0.004 * stance) * sway + 0.027 * rest,
    lerp(0.929 + 0.001 * breathe - 0.002 * abs(rest), height, stride),
    0.006 * rest,
  );
  bones[0].rotation.set(
    0.007 * stride * sin(2 * phase),
    0.06 * swing + 0.045 * rest + 0.085 * turn,
    -0.025 * sway + 0.021 * rest,
  );
  walk(bones, id, path, scale, length, cycle, extra, mesh.userData.feet);

  const drive = (0.14 + energy * 0.031) * (pack ? 0.85 : 1) * swing;
  const lean = lerp(0.003 + 0.021 * bias, 0.045 + 0.028 * energy, stride) + (pack ? 0.014 : 0);
  bones[1].rotation.set(
    lean + 0.011 * breathe - 0.11 * cue.pitch + 0.014 * cue.palm,
    -drive + 0.26 * turn - 0.072 * rest,
    0.036 * sway - 0.027 * rest - 0.017 * cue.hand * (cue.point + cue.shade),
    'YXZ',
  );
  // The neck takes part of the turn. Let the eyes stay level while the
  // shoulders swing and the chest rises on the inhale.
  const yaw = 0.655 * turn + drive - 0.067 * swing + 0.026 * rest;
  const pitch =
    -cue.pitch + nod - 0.66 * lean + 0.012 * breathe + stride * 0.011 * sin(2 * phase - 0.67);
  const tilt = 0.026 * cos(0.87 * clock) - 0.015 * sway + 0.01 * rest;
  bones[27].rotation.set(0.21 * pitch, 0.23 * yaw, 0.26 * tilt, 'YXZ');
  bones[2].rotation.set(0.79 * pitch, 0.77 * yaw, 0.74 * tilt, 'YXZ');
  cue.yaw = turn;
  eyes(mesh, id, seconds, cue, (other?.smile ?? 0) * greeting, breathe);
  arms(bones, style, clock, phase, stride, breathe, rest, cue, other);
  drape(bones, id, breathe, phase, stride, turn);
}
