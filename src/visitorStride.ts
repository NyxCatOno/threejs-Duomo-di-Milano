import * as T from 'three/webgpu';
import { locate, type route } from './itinerary.ts';

const { sin, cos, PI, atan2, acos, sqrt, floor, min, max } = Math;
const { smoothstep, lerp, clamp } = T.MathUtils;

// Scratch targets are consumed synchronously before posing the next visitor.
const shoe = { x: 0, z: 0, heading: 0 };
const hipOffset = new T.Vector3();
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
  stagger: number,
) {
  const offset = (distance - stop) * direction;
  if (offset + extra < span * 0.5) return stop + stagger;
  if (offset >= ramp) return distance;
  const fraction = (offset + extra) / (extra + sqrt(extra * extra + (ramp - extra) * (offset + extra)));
  return stop + direction * ramp * fraction * fraction;
}

export function walk(
  bones: T.Bone[],
  id: number,
  path: ReturnType<typeof route>,
  scale: number,
  length: number,
  cycle: number,
  extra: number,
  feet: T.Vector4[],
) {
  const { x, z, heading, stride, stop, departing, pace } = path;
  const direction = departing ? 1 : -1;
  const span = length * scale;
  const ramp = 0.4 * pace;
  const [pelvis] = bones;
  inversePelvis.copy(pelvis.quaternion).invert();
  const right = cos(heading);
  const front = sin(heading);
  const stance = 0.083 + 0.011 * sin(id * 2.37);
  const turnout = 0.079 + 0.032 * cos(id * 1.71);
  for (const leg of legs) {
    const { side, joint } = leg;
    const offset = side > 0 ? 0.5 : 0;
    const step = cycle + offset;
    const phase = step - floor(step);
    // Place the ankle just before mid-stance to allow for heel-first contact.
    const first = (floor(step) + 0.24 - id * 0.347 - offset) * span;
    const stagger = side * 0.044 * cos(id * 2.86 + 0.71);
    const from = contact(first, stop, direction, extra, ramp, span, stagger);
    const to = contact(first + span, stop, direction, extra, ramp, span, stagger);

    // Only travel between toe-off and heel strike. Keep each mark's position
    // and tangent fixed throughout the roll, including on the inner bends.
    const flight = clamp((phase - 0.55) / 0.41, 0, 1);
    locate(id, lerp(from, to, smoothstep(flight, 0, 1)), shoe);
    const width = side * stance;
    const dx = (shoe.x - x) / scale + width * cos(shoe.heading);
    const dz = (shoe.z - z) / scale - width * sin(shoe.heading);
    leg.yaw = shoe.heading - heading + side * turnout;

    const toe = smoothstep(phase, 0.5, 0.6) * (1 - smoothstep(phase, 0.6, 0.81));
    const heel = smoothstep(phase, 0.81, 0.935) * (1 - smoothstep(phase, 0.935, 1));
    leg.pitch = stride * (0.36 * toe - 0.15 * heel);
    const lift = stride * sin(PI * flight) ** 2 * (0.088 + 0.012 * cos(PI * flight));

    // The sole is 8 mm above the mesh origin, the ankle 90 mm. Rotate
    // about the contacting edge of the sole and undo its horizontal drift.
    const pivot = leg.pitch > 0 ? 0.19 : -0.093;
    const c = cos(leg.pitch);
    const s = sin(leg.pitch);
    const advance = 0.082 * s + pivot * (1 - c);
    const roll = clamp(leg.pitch / (leg.pitch > 0 ? 0.27 : 0.15), -1, 1);
    const centre = 0.048 + 0.104 * roll;
    feet[side < 0 ? 0 : 1].set(
      right * dx - front * dz + centre * sin(leg.yaw),
      front * dx + right * dz + centre * cos(leg.yaw),
      0.308 - 0.135 * Math.abs(roll),
      1 - 0.88 * smoothstep(lift, 0, 0.095),
    );
    hipOffset.copy(bones[joint].position).applyQuaternion(pelvis.quaternion);
    leg.x = right * dx - front * dz + advance * sin(leg.yaw) - pelvis.position.x - hipOffset.x;
    leg.z = front * dx + right * dz + advance * cos(leg.yaw) - pelvis.position.z - hipOffset.z;
    leg.y = 0.008 + 0.082 * c + pivot * s + lift - hipOffset.y;

    // Ease the pelvis down before either knee locks, keeping both links rigid.
    const limit = leg.y + sqrt(max(0, 0.843 ** 2 - leg.x ** 2 - leg.z ** 2));
    const margin = 0.011 + 0.024 * stride;
    const overlap = max(0, margin - Math.abs(pelvis.position.y - limit));
    pelvis.position.y = min(pelvis.position.y, limit) - overlap ** 2 / (4 * margin);
  }
  for (const { joint, x: lateral, y, z: forward, yaw, pitch } of legs) {
    const down = pelvis.position.y - y;
    const cant = atan2(lateral, down);
    const vertical = sqrt(down * down + lateral * lateral);
    const reachSq = vertical * vertical + forward * forward;
    const thigh = 0.425;
    const shin = 0.42;
    const bend = acos((reachSq - thigh ** 2 - shin ** 2) / (2 * thigh * shin));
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
