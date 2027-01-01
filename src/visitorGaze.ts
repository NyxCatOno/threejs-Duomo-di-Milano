// Six eyelid fits adapted from the local Atlantis portraits. See public/visitors/LICENSE.txt.
import * as T from 'three/webgpu';
import type { attention } from './visitorAttention.ts';

const { sin, cos, floor, max } = Math;
const { clamp, smoothstep, lerp } = T.MathUtils;
const head = new T.Quaternion();
const sight = new T.Vector3();
const closed = [0.498, 0.482, 0.544, 0.485, 0.523, 0.474];
const resting = [0.027, 0.052, 0.009, 0.044, 0.025, 0.034];

// Absolute time keeps the same blink and fixation after a portrait leaves the frustum.
function closure(clock: number, id: number) {
  const window = 3.48 + 0.51 * cos(id * 2.53);
  const index = floor(clock / window);
  const start = window * (0.41 + 0.31 * sin(id * 6.37 + index * 2.41));
  const t = (clock - index * window - start) / (1 + 0.13 * cos(index * 1.58 + id));
  if (t > 0.27 && t < 0.5 && sin(index * 5.39 + id) > 0.87) {
    return 0.86 * smoothstep(t, 0.28, 0.34) * (1 - smoothstep(t, 0.36, 0.49));
  }
  return smoothstep(t, 0, 0.061) * (1 - smoothstep(t, 0.094, 0.228));
}

function fixate(
  mesh: T.SkinnedMesh,
  id: number,
  clock: number,
  cue: ReturnType<typeof attention>,
  smile: number,
) {
  const { yaw, pitch, glance, interest, point, shade, palm, hand } = cue;
  const { bones } = mesh.skeleton;
  const { gaze, orientation } = mesh.userData;
  head
    .copy(bones[0].quaternion)
    .multiply(bones[1].quaternion)
    .multiply(bones[27].quaternion)
    .multiply(bones[2].quaternion);
  orientation.set(head.x, head.y, head.z, head.w);

  // Each saccade ends at the next interval's starting point. Settle on a
  // smaller patch of the facade when pointing or shielding the eyes.
  const beat = clock * (1.12 + 0.19 * sin(id * 1.37));
  const index = floor(beat);
  const a = index * 2.48 + id;
  const b = index * 1.93 + id;
  const start = 0.46 + 0.34 * sin(0.731 * a);
  const sweep = smoothstep(beat - index, start, start + 0.082 + 0.018 * cos(a - b));
  const extent = (1 - 0.31 * interest - 0.43 * (point + shade)) * (1 - 0.84 * smile);
  const x = extent * lerp(sin(a), sin(a + 2.48), sweep);
  const y = extent * lerp(cos(b), cos(b + 1.93), sweep);
  // Look up from the pavement to meet an approaching visitor's gaze.
  const azimuth = yaw + lerp(glance, 0.27 * yaw, smile) + 0.084 * x + 0.051 * palm * hand;
  const elevation = pitch + 0.031 * y + lerp(-0.072, 0.073, interest) + 0.034 * point + 0.078 * smile;

  // Transform a direction in the walker's frame into the sockets so that
  // a nod or shoulder roll doesn't drag the fixation along with the skull.
  const forward = cos(elevation);
  sight.set(sin(azimuth) * forward, sin(elevation), cos(azimuth) * forward);
  sight.applyQuaternion(head.conjugate());
  // The corneal chart uses 25 UV units per metre with radii of 15.8 and 15.5 mm.
  gaze.set(clamp(0.395 * sight.x, -0.122, 0.122), clamp(0.3875 * sight.y, -0.079, 0.067));
  return gaze.y;
}

export function eyes(
  mesh: T.SkinnedMesh,
  id: number,
  seconds: number,
  cue: ReturnType<typeof attention>,
  smile: number,
  breathe: number,
) {
  const { bones } = mesh.skeleton;
  const { interest, shade, point, palm, hand, glance } = cue;
  const type = (id + floor(id / 48) * 17) % 6;
  const clock = seconds + id * 1.176;
  const blink = closure(clock, id);
  const detail = mesh.geometry.userData.eyes;
  const vertical = detail ? fixate(mesh, id, clock, cue, smile) : lerp(-0.015, 0.032, interest);

  const bias = sin(id * 2.41 + 0.72);
  const pause = seconds * (0.86 + 0.11 * bias) + id * 3.71;
  // A small lift at one corner follows the brows, even when walking alone.
  const phase = pause + 0.23 * sin(1.47 * pause);
  const notice = smoothstep(cos(phase), 0.58, 0.99);
  const reaction = smoothstep(cos(phase - 0.29), 0.58, 0.99);
  const warmth = lerp(0.29 * reaction, 1, smile);
  const lift = 0.076 + 0.065 * bias + (0.48 + 0.12 * bias) * warmth + 0.14 * interest + 0.09 * palm;
  const brow = 0.16 * notice + 0.26 * interest + 0.22 * point - 0.25 * shade + 0.12 * smile;
  const tension = 0.043 * lift + 0.062 * shade - 0.45 * vertical - 0.027 * brow;
  bones[13].rotation.x = lerp(max(0, resting[type] + tension), closed[type], blink);

  // A quiet breath and a slight opening at a stop, with no speech cycle.
  const inhale = 0.5 + 0.5 * breathe;
  bones[14].rotation.x = 0.004 + 0.009 * inhale + interest * (0.017 + 0.006 * bias) + 0.009 * point;
  if (!detail) return;
  mesh.userData.expression.set(
    lift,
    bias * (0.032 + 0.058 * warmth) + 0.043 * palm * hand,
    brow - 0.12 * blink,
    0.058 * sin(pause * 0.68) + 0.11 * point * hand + 0.43 * glance,
  );
}
