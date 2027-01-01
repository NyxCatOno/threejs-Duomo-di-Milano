import * as T from 'three/webgpu';
import type { portrait } from './portrait/portrait.js';

const { sin, cos } = Math;
const { smoothstep } = T.MathUtils;
const scarf = 28;
const fringe = 29;
const pack = 30;
const knotHeight = 1.325;
const shoulder = 0.295;

export function addDrape(bones: T.Bone[]) {
  function attach(y: number, z: number) {
    const joint = new T.Bone();
    joint.position.set(0, y, z);
    bones[1].add(joint);
    bones.push(joint);
  }
  // Both controls swing about the knot. The chest starts at 1.105 m.
  attach(knotHeight - 1.105, 0.175);
  attach(knotHeight - 1.105, 0.175);
  attach(shoulder, -0.12);
}

// Only visit the range appended by visitorScarf and visitorPack.
export function bindDrape(model: ReturnType<typeof portrait>, first: number) {
  const { fabric, positions, joints, weights } = model;
  for (let i = first; i < fabric.length; i += 1) {
    const y = positions[3 * i + 1];
    let parent = 1;
    let child = pack;
    let blend: number;
    if (fabric[i] === 17) {
      // Give the two overlapping ends identical motion at the same height.
      if (y >= knotHeight) continue;
      if (y > 1.265) {
        child = scarf;
        blend = 1 - smoothstep(y, 1.265, knotHeight);
      } else {
        parent = scarf;
        child = fringe;
        blend = 1 - smoothstep(y, 1.125, 1.265);
      }
    } else {
      // Pin the front straps and fade into the load around the sides.
      // The rear buckles, seams and pocket move together with the panels.
      blend = smoothstep(-positions[3 * i + 2], 0.025, 0.102);
      if (blend === 0) continue;
    }
    const at = 4 * i;
    joints[at] = parent;
    joints[at + 1] = child;
    weights[at] = 1 - blend;
    weights[at + 1] = blend;
  }
}

export function drape(
  bones: T.Bone[],
  id: number,
  breath: number,
  phase: number,
  stride: number,
  turn: number,
) {
  // Absolute phases preserve the trailing motion across culling and LOD swaps.
  const lag = phase - 0.4 - 0.09 * sin(id * 2.3);
  const lean = 0.006 * breath - 0.011 * sin(turn);
  const bounce = stride * cos(2 * lag);
  // Let each step lift the ends away from the coat and settle back onto it.
  bones[scarf].rotation.set(-0.012 * (stride - bounce), 0, 0.038 * stride * sin(lag) + lean);
  bones[fringe].rotation.set(
    -0.023 * stride * (1 - cos(2 * lag - 0.72)),
    0,
    0.065 * stride * sin(lag - 0.57) + 1.7 * lean,
  );
  bones[pack].position.y = shoulder - 0.0035 * bounce;
  bones[pack].rotation.set(0.009 * (stride - bounce), 0, 0.013 * stride * sin(lag + 0.16) - 0.4 * lean);
}
