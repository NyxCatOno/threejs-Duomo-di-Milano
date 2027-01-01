import * as T from 'three/webgpu';
import type { portrait } from './portrait/portrait.js';

const { clamp, lerp, smoothstep } = T.MathUtils;

// Positions are relative to the parent in the relaxed, already curled portrait.
// Append pairs so the two forearms and the facial controls keep their original IDs.
export function addHands(bones: T.Bone[]) {
  function pair(left: number, right: number, x: number, y: number, z: number) {
    [left, right].forEach((parent, i) => {
      const joint = new T.Bone();
      joint.position.set(i ? x : -x, y, z);
      bones[parent].add(joint);
      bones.push(joint);
    });
  }
  pair(7, 12, 0, -0.262, 0); // 15/16 wrist
  pair(15, 16, 0.025, -0.114, -0.013); // 17/18 middle, ring and little fingers
  pair(15, 16, 0.022, -0.116, 0.036); // 19/20 index
  pair(15, 16, 0.005, -0.07, 0.045); // 21/22 thumb
  pair(17, 18, -0.013, -0.031, -0.002); // 23/24 second knuckles
}

export function bindHands(model: ReturnType<typeof portrait>) {
  const { fabric, positions, weights, joints } = model;
  for (let i = 0; i < fabric.length; i += 1) {
    const y = positions[i * 3 + 1];
    if (fabric[i] !== 4 || y >= 0.871) continue;
    const x = positions[i * 3];
    const z = positions[i * 3 + 2];
    const wrist = x < 0 ? 15 : 16;
    const at = i * 4;
    // The thumb crosses the index in side view. Split along the inclined web
    // between them, using its offset towards the torso as well as its depth.
    const thumb = z + 0.4 * (y - 0.75) + 0.45 * (0.204 - Math.abs(x));
    // The arm scans have two weights. Keep that limit at both flexion creases.
    let parent = wrist;
    let child = wrist + 2;
    let blend = 1 - smoothstep(y, 0.722, 0.756);
    if (y > 0.833) {
      parent = x < 0 ? 7 : 12;
      child = wrist;
      blend = 1 - smoothstep(y, 0.833, 0.871);
    } else if (thumb > 0.046) {
      child = wrist + 6;
      blend = smoothstep(thumb, 0.046, 0.057) * (1 - smoothstep(y, 0.761, 0.8));
    } else if (z > 0.022) {
      child = wrist + 4;
    } else if (y < 0.722) {
      parent = wrist + 2;
      child = wrist + 8;
      blend = 1 - smoothstep(y, 0.69, 0.722);
    }
    // Ease back to the palm at the web shared by the index and middle finger.
    if (child === wrist + 2 || child === wrist + 4) {
      blend *= 1 - smoothstep(y, 0.722, 0.733) * (1 - smoothstep(Math.abs(z - 0.022), 0, 0.009));
    }
    joints[at] = parent;
    joints[at + 1] = child;
    weights[at] = 1 - blend;
    weights[at + 1] = blend;
  }
}

// Side is the sign of X. The wrist is posed separately by the arm controller.
export function poseHand(bones: T.Bone[], side: number, curl: number, point: number, spread: number) {
  const i = side < 0 ? 0 : 1;
  const reach = clamp(point, 0, 1);
  const fan = clamp(spread, 0, 1) * (1 - reach);
  const flex = lerp(clamp(curl, -1, 1), -0.8, fan);
  const fold = lerp(flex, 0.85, reach);
  // Extension only removes the bend baked into the scan. Flexion rolls the
  // fingertips further than the proximal joint and brings the thumb across.
  const root = fold * (fold < 0 ? 0.21 : 0.56);
  const tip = fold * (fold < 0 ? 0.35 : 0.72);
  const index = lerp(flex * (flex < 0 ? 0.41 : 0.67), -0.42, reach);
  bones[17 + i].rotation.set(0.05 * fan, 0, -side * root);
  bones[23 + i].rotation.set(0, 0, -side * tip);
  bones[19 + i].rotation.set(-0.11 * fan, 0, -side * index);
  bones[21 + i].rotation.set(0.41 * fold - 0.08 * fan, 0, -side * 0.24 * fold);
}
