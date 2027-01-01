import * as T from 'three/webgpu';
import { poseHand } from './handRig.ts';
import type { attention } from './visitorAttention.ts';
import type { encounter } from './encounters.ts';

type Bearing = { pack: boolean; bias: number; energy: number; stance: number };
const { sin, cos, sqrt, acos } = Math;
const { lerp, clamp } = T.MathUtils;
const direction = new T.Vector3();
const pole = new T.Vector3();
const upper = new T.Vector3();
const lower = new T.Vector3();
const axis = new T.Vector3();
const forward = new T.Vector3();
const frame = new T.Matrix4();
const head = new T.Quaternion();
const shoulder = new T.Quaternion();
const reach = new T.Quaternion();
const wrist = new T.Quaternion();
const alongArm = new T.Vector3(0, 1, 0);

// Solve for the brow in chest space. A fixed elbow angle misses the forehead
// when a visitor turns to one side or tips their chin up.
function visor(bones: T.Bone[], i: number, side: number, amount: number) {
  const collar = bones[25 + i],
    arm = bones[6 + 5 * i],
    elbow = bones[7 + 5 * i],
    palm = bones[15 + i];
  head.copy(bones[27].quaternion).multiply(bones[2].quaternion);
  direction
    .set(side * 0.098, 0.138, 0.202)
    .applyQuaternion(head)
    .add(pole.copy(bones[2].position).applyQuaternion(bones[27].quaternion))
    .add(bones[27].position)
    .sub(collar.position)
    .sub(pole.copy(arm.position).applyQuaternion(collar.quaternion));
  const distance = clamp(direction.length(), 0.12, 0.545);
  direction.normalize();
  pole.set(side * 1.09, -1.4, 0.99);
  pole.addScaledVector(direction, -pole.dot(direction)).normalize();
  const a = 0.286,
    b = 0.262;
  const along = (a * a - b * b + distance * distance) / (2 * distance);
  upper
    .copy(direction)
    .multiplyScalar(along)
    .addScaledVector(pole, sqrt(a * a - along * along));
  lower.copy(direction).multiplyScalar(distance).sub(upper).normalize();
  upper.normalize().negate();
  axis.crossVectors(upper, lower).normalize();
  forward.crossVectors(axis, upper);
  shoulder.setFromRotationMatrix(frame.makeBasis(axis, upper, forward));
  reach.copy(collar.quaternion).invert().multiply(shoulder);
  arm.quaternion.slerp(reach, amount);
  const bend = -acos((distance * distance - a * a - b * b) / (2 * a * b));
  reach.setFromAxisAngle(axis.set(1, 0, 0), bend);
  elbow.quaternion.slerp(reach, amount);
  // Extend the fingers across the brow with the thumb towards the face.
  wrist.setFromRotationMatrix(
    frame.makeBasis(axis.set(0, side, 0), upper.set(side, 0, 0), forward.set(0, 0, -1)),
  );
  wrist.premultiply(head).premultiply(shoulder.multiply(reach).invert());
  palm.quaternion.slerp(wrist, amount);
}

export function arms(
  bones: T.Bone[],
  style: Bearing,
  clock: number,
  phase: number,
  stride: number,
  breathe: number,
  rest: number,
  cue: ReturnType<typeof attention>,
  other?: ReturnType<typeof encounter>,
) {
  const { pack, stance, energy, bias } = style;
  const swing = (0.245 + 0.1 * energy) * stride * (pack ? 0.83 : 1);
  for (let i = 0; i < 2; i += 1) {
    const side = i * 2 - 1;
    const lead = side === cue.hand;
    const point = lead ? cue.point : 0;
    const palm = lead ? cue.palm : 0;
    const hip = lead ? cue.hip : 0;
    const shade = lead ? cue.shade : 0;
    const wave = other?.side === side ? other.wave * (1 - cue.interest) : 0;
    const lift = point + shade + wave;
    const beat = sin(clock * 4.3 + side);
    const rotation = sin(clock * 0.91 + i + 0.39 * breathe);
    const raising = lift * (1.32 - 0.32 * lift);
    const free = 1 - 0.92 * wave;
    const lag = side * stride * cos(phase - 0.72) * free;
    const arm = bones[6 + 5 * i],
      elbow = bones[7 + 5 * i],
      hand = bones[15 + i];
    bones[25 + i].rotation.set(
      0,
      -side * (0.042 * lag + 0.068 * raising + 0.02 * palm),
      side * (0.017 * breathe + 0.151 * raising + 0.034 * palm - 0.021 * hip + 0.013 * rest),
    );
    const ready = 0.097 + 0.055 * side * bias + 0.018 * breathe + 0.023 * rotation;
    const arc = ready - side * free * swing * cos(phase - 0.226) * (1 + side * bias * 0.08);
    const flex =
      0.232 + 0.136 * stance - 0.101 * side * free * stride * cos(phase + 0.54) + 0.024 * rotation;
    const open = 0.158 + 0.042 * stance + 0.014 * rotation + 0.01 * rest;
    const present = palm * (1 + 0.065 * beat);
    arm.rotation.set(
      lerp(arc, 0.377 + 0.016 * rest, hip) -
        0.305 * present -
        (1.71 + 0.05 * beat) * point -
        0.93 * wave,
      -side * (0.065 + 0.036 * stance + 0.156 * palm) +
        0.55 * cue.yaw * point +
        side * (0.2 * wave + 0.14 * hip),
      side * (lerp(open, 0.737, hip) + 0.124 * palm + 0.116 * wave - 0.077 * point),
      'YXZ',
    );
    elbow.rotation.set(
      -lerp(flex, 1.467, hip) - 1.242 * present - 0.072 * point - 1.54 * wave,
      -side * (0.085 + 0.115 * palm + 0.48 * hip + 0.103 * point + 0.05 * wave),
      -side * (0.064 + 0.073 * palm + 0.241 * hip + 0.053 * wave),
      'YXZ',
    );
    hand.rotation.set(
      0.032 * rotation - 0.054 * lag + 0.058 * present + 0.069 * hip + wave * (0.22 + 0.105 * beat),
      side * (0.052 * breathe + 0.09 * lag + 1.17 * palm + 0.41 * hip - 1.56 * wave),
      side *
        (-0.062 +
          0.039 * rotation +
          0.065 * lag +
          0.18 * palm +
          0.321 * hip +
          0.093 * point +
          wave * (0.19 * sin(11.4 * clock) + 0.47)),
      'YXZ',
    );
    if (shade > 0) visor(bones, i, side, shade);
    // Pronation comes from the forearm. Share the twist along the sleeve,
    // then undo it at the hand to keep the gesture and fingertip targets.
    const q = hand.quaternion;
    const roll = 1.12 * Math.atan2(q.y, q.w);
    elbow.rotateY(roll);
    q.premultiply(reach.setFromAxisAngle(alongArm, -roll));
    const curl = 0.13 + 0.13 * stance + 0.054 * lag + 0.053 * sin(1.5 * clock + i) + 0.082 * hip;
    poseHand(bones, side, curl, point * point, 0.59 * palm + 0.95 * wave + shade);
  }
}
