import type { readPeople } from '../visitorMesh.ts';

type Form = ReturnType<typeof readPeople>[number];
export function portrait(
  form: Form,
  seed: number,
  hair: number,
  tone: number,
): {
  beard: number;
  positions: number[];
  colors: number[];
  indices: number[];
  joints: number[];
  weights: number[];
  fabric: number[];
  uv: number[];
  cord(
    path: number[][],
    tint: import('three/webgpu').Color,
    joint: number | number[],
    sides: number,
  ): void;
};
