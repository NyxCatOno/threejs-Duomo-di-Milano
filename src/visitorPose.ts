// Six eyelid fits adapted from the local Atlantis portraits. See public/visitors/LICENSE.txt.
import * as T from 'three/webgpu';
import { locate, type route } from './itinerary.ts';

const { sin, cos, PI, atan2, acos, sqrt, floor, min, max } = Math;
const { smoothstep, lerp } = T.MathUtils;
const head = new T.Quaternion();
const closed = [0.498, 0.482, 0.544, 0.485, 0.523, 0.474];
const resting = [0.027, 0.052, 0.009, 0.044, 0.025, 0.034];

// Absolute time keeps the same blink and fixation after a portrait leaves the frustum.
function eyes(mesh: T.SkinnedMesh, id: number, seconds: number, turn: number, gaze: number) {
  const type = (id + floor(id / 48) * 17) % 6;
  const clock = seconds + id * 1.176;
  const window = 3.48 + 0.51 * cos(id * 2.53);
  const index = floor(clock / window);
  const start = window * (0.41 + 0.31 * sin(id * 6.37 + index * 2.41));
  const t = (clock - index * window - start) / (1 + 0.13 * cos(index * 1.58 + id));
  let blink = smoothstep(t, 0, 0.061) * (1 - smoothstep(t, 0.094, 0.228));
  if (t > 0.27 && t < 0.5 && sin(index * 5.39 + id) > 0.87) {
    blink = 0.86 * smoothstep(t, 0.28, 0.34) * (1 - smoothstep(t, 0.36, 0.49));
  }
  const open = max(0, resting[type] - 0.019 * gaze);
  mesh.skeleton.bones[13].rotation.x = lerp(open, closed[type], blink);

  if (!mesh.geometry.userData.eyes) return;
  const beat = floor(clock);
  const a = beat * 2.48 + id;
  const b = beat * 1.93 + id;
  const cue = 0.46 + 0.36 * sin(0.731 * a);
  const sweep = smoothstep(clock - beat, cue, cue + 0.082);
  const glance = 0.033 * lerp(sin(a), sin(a + 2.48), sweep) + 0.021 * turn;
  const watch = 0.012 * lerp(cos(b), cos(b + 1.93), sweep) + 0.039 * gaze;
  mesh.userData.gaze.set(glance, watch);
  const { bones } = mesh.skeleton;
  head.copy(bones[0].quaternion).multiply(bones[1].quaternion).multiply(bones[2].quaternion);
  mesh.userData.orientation.set(head.x, head.y, head.z, head.w);
  const pause = seconds * 0.87 + id * 3.71;
  const smile = smoothstep(cos(pause + 0.19 * sin(pause * 3.5)), 0.28, 0.96);
  const lift = smoothstep(sin(1.34 * pause), 0.51, 1);
  mesh.userData.expression.set(
    0.13 + 0.24 * smile + gaze * (0.21 + 0.12 * smile),
    0.062 * sin(pause * 0.71),
    0.22 * lift + 0.41 * gaze - 0.16 * blink,
    0.13 * sin(pause * 0.58),
  );
}

// Scratch targets are consumed synchronously before posing the next visitor.
const shoe = { x: 0, z: 0, heading: 0 };
const inversePelvis = new T.Quaternion();
const legs = [-1, 1].map((side) => ({
  side,
  joint: side < 0 ? 3 : 8,
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
}));

// A stop falls between arbitrary strides. End the approach and begin the
// departure in double support, with both feet on the same two marks. Between
// marks, sample the route at mid-stance using the inverse of the velocity ramp.
function contact(
  distance: number,
  stop: number,
  direction: number,
  extra: number,
  ramp: number,
  span: number,
  side: number,
) {
  const offset = (distance - stop) * direction;
  if (offset + extra < span * 0.5) return stop - side * 0.038;
  if (offset >= ramp) return distance;
  const fraction = (offset + extra) / (extra + sqrt(extra * extra + (ramp - extra) * (offset + extra)));
  return stop + direction * ramp * fraction * fraction;
}

function walk(
  bones: T.Bone[],
  id: number,
  path: ReturnType<typeof route>,
  scale: number,
  length: number,
  cycle: number,
  extra: number,
) {
  const { x, z, heading, stride, stop, departing, pace } = path;
  const direction = departing ? 1 : -1;
  const span = length * scale;
  const ramp = 0.4 * pace;
  const [pelvis] = bones;
  const { y: twist, z: roll } = pelvis.rotation;
  inversePelvis.copy(pelvis.quaternion).invert();
  const right = cos(heading);
  const front = sin(heading);
  for (const leg of legs) {
    const { side } = leg;
    const step = cycle + (side > 0 ? 0.5 : 0);
    const phase = step - floor(step);
    const swing = max(0, 2 * phase - 1);
    const arc = sin(PI * swing) ** 2 * stride;
    const first = (floor(step) + 0.25 - id * 0.347 - (side > 0 ? 0.5 : 0)) * span;
    const from = contact(first, stop, direction, extra, ramp, span, side);
    const to = contact(first + span, stop, direction, extra, ramp, span, side);
    // Hold the tangent as well as the centre of the shoe around bends.
    locate(id, lerp(from, to, smoothstep(swing, 0, 1)), shoe);
    const width = side * 0.085;
    const dx = (shoe.x - x) / scale + width * cos(shoe.heading);
    const dz = (shoe.z - z) / scale - width * sin(shoe.heading);
    const hip = side * 0.093;
    leg.x = right * dx - front * dz - pelvis.position.x - hip * cos(roll) * cos(twist);
    leg.z = front * dx + right * dz + hip * cos(roll) * sin(twist);
    leg.yaw = shoe.heading - heading + side * 0.078;
    leg.pitch = arc * (0.56 - swing) * 1.74;
    // Add clearance for the toe at push-off and the heel on approach.
    const clearance = max(0.19 * leg.pitch, -0.094 * leg.pitch);
    leg.y = 0.09 + clearance + arc * (0.083 + 0.017 * cos(PI * swing)) - hip * sin(roll);
    // Lower the pelvis before either knee locks. Keep the original link lengths.
    const limit = leg.y + sqrt(max(0, 0.843 ** 2 - leg.x ** 2 - leg.z ** 2));
    // Ease into the reach limit without ever extending through it.
    const overlap = max(0, 0.025 - Math.abs(pelvis.position.y - limit));
    pelvis.position.y = min(pelvis.position.y, limit) - (overlap * overlap) / 0.1;
  }
  for (const { joint, x: lateral, y, z: forward, yaw, pitch } of legs) {
    const down = pelvis.position.y - y;
    const cant = atan2(lateral, down);
    const vertical = sqrt(down * down + lateral * lateral);
    const reach = sqrt(vertical * vertical + forward * forward);
    const thigh = 0.425;
    const shin = 0.42;
    const bend = acos((reach ** 2 - thigh ** 2 - shin ** 2) / (2 * thigh * shin));
    const flex = atan2(shin * sin(bend), thigh + shin * cos(bend));
    const hip = -atan2(forward, vertical) - flex;
    // Tilt the knee plane toward the ankle, then undo pelvis and leg rotations
    // at opposite ends of the chain to keep a level sole during stance.
    bones[joint].rotation.set(hip, 0, cant, 'ZXY');
    bones[joint].quaternion.premultiply(inversePelvis);
    bones[joint + 1].rotation.x = bend;
    bones[joint + 2].rotation.set(-hip - bend, yaw, -cant, 'XZY');
    if (pitch) bones[joint + 2].rotateX(pitch);
  }
}

export function pose(
  mesh: T.SkinnedMesh,
  id: number,
  seconds: number,
  path: ReturnType<typeof route>,
  look: boolean,
) {
  const { x, z, heading, stride, observe, distance } = path;
  const scale = 0.931 + ((id * 13 + 7) % 17) * 0.008;
  const length = 1.208 + (id % 5) * 0.045;
  const span = length * scale;
  const direction = path.departing ? 1 : -1;
  const halt = path.stop / span + id * 0.347;
  // Reserve at least a quarter cycle to bring the trailing shoe alongside.
  // The phase correction and its derivative both vanish at cruising speed.
  const extra = (direction * halt - 0.5 * floor(2 * (direction * halt - 0.25))) * span;
  const cycle = (distance - direction * extra * (1 - stride) ** 2) / span + id * 0.347;
  const phase = 2 * PI * cycle;
  const sway = sin(phase) * stride;
  const swing = cos(phase - 0.12) * stride;
  const idle = seconds * (1.76 + (id % 4) * 0.064) + id * 0.782;
  const breathe = sin(idle);
  const rest = sin(idle * 0.58 + 0.41 * breathe) * (1 - stride);
  const gaze = look ? observe : 0;
  // Let a target behind the shoulders leave peripheral vision continuously.
  const delta = atan2(-x, -z) - heading;
  const turn = 1.24 * sin(delta) * gaze;
  const { bones } = mesh.skeleton;
  mesh.position.set(x, -0.9 - 0.008 * scale, z);
  mesh.rotation.y = heading;
  mesh.scale.setScalar(scale);
  const height = 0.891 - 0.07 * (length - 1.208) - 0.034 * cos(2 * phase);
  bones[0].position.set(-0.024 * sway + 0.021 * rest, lerp(0.922 + 0.002 * breathe, height, stride), 0);
  bones[0].rotation.set(0, 0.065 * swing + 0.034 * rest + 0.1 * turn, -0.023 * sway);
  walk(bones, id, path, scale, length, cycle, extra);
  bones[1].rotation.set(
    0.043 * stride + 0.01 * breathe,
    -0.154 * swing + 0.28 * turn - 0.065 * rest,
    0.035 * sway + 0.019 * rest,
  );
  bones[2].rotation.set(
    -0.26 * gaze + 0.021 * breathe + 0.011 * stride * sin(2 * phase),
    0.135 * sin(idle * 0.64 + 0.45 * breathe) + 0.62 * turn + 0.072 * swing,
    0.024 * cos(idle * 0.72) - 0.017 * rest,
  );
  eyes(mesh, id, seconds, turn, gaze);
  bones[14].rotation.x = 0.009 + 0.007 * sin(idle * 0.67) + gaze * 0.023;
  for (const { side, joint } of legs) {
    const active = side === (id % 2 ? -1 : 1);
    const point = active && id % 3 === 0 ? gaze * (0.93 + 0.07 * breathe) : 0;
    const gesture = active && id % 3 === 1 ? gaze * (0.74 + 0.26 * sin(idle * 1.42)) : 0;
    bones[joint + 3].rotation.set(
      0.083 -
        side * swing * (0.26 + (id % 4) * 0.021) -
        1.56 * point -
        0.31 * gesture +
        0.026 * breathe,
      -side * (0.064 + 0.13 * gesture) + 0.27 * turn * point,
      side * (0.124 + 0.022 * sin(idle * 0.51) + 0.16 * gesture),
    );
    bones[joint + 4].rotation.set(
      -0.23 - 0.036 * (id % 4) - 0.095 * side * swing - 0.12 * point - 1.1 * gesture,
      -side * (0.08 + 0.19 * gesture),
      -side * 0.054,
      'YXZ',
    );
  }
}
