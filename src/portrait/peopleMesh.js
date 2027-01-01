// Adapted from the local Atlantis project, NyxCatOno (2026). See public/visitors/LICENSE.txt.
import * as THREE from 'three/webgpu';

const { PI, sin, cos } = Math;
export const tau = PI * 2;
export const sides = [-1, 1];
const up = new THREE.Vector3(0, 1, 0);
const right = new THREE.Vector3(1, 0, 0);

export function sequence(seed) {
  let state = seed;
  return () => {
    state = Math.imul(state, 1664525) + 1013904223;
    return (state >>> 0) / 4294967296;
  };
}

// 一個人物只使用一張皮膚與布料圖集和一個有骨架的網格。
export class Figure {
  constructor(detail) {
    this.detail = detail;
    this.positions = [];
    this.colors = [];
    this.indices = [];
    this.joints = [];
    this.weights = [];
    this.uv = [];
    this.fabric = [];
  }

  vertex(x, y, z, color, bone, light = 1, u = 0, v = 0, fabric = 0) {
    const id = this.positions.length / 3;
    this.positions.push(x, y, z);
    this.colors.push(color.r * light, color.g * light, color.b * light);
    this.uv.push(u, v);
    this.fabric.push(color.surface ?? (fabric === 1 ? 8 : fabric));
    if (Array.isArray(bone)) {
      const [a, b, w, c = 0, k = 0] = bone;
      this.joints.push(a, b, c, 0);
      this.weights.push(1 - w - k, w, k, 0);
    } else {
      this.joints.push(bone, 0, 0, 0);
      this.weights.push(1, 0, 0, 0);
    }
    return id;
  }

  band(start, n, closed = true) {
    for (let j = 0; j < (closed ? n : n - 1); j += 1) {
      const a = start + j;
      const b = start + ((j + 1) % n);
      this.indices.push(a, b, a + n, b, b + n, a + n);
    }
  }

  // 由下往上的橢圓截面，切線沿 +X，前方為 +Z。
  rings(rows, n, color, bone, alter) {
    rows.forEach(([y, rx, rz, x = 0, z = 0, value = 1], i) => {
      const start = this.positions.length / 3;
      for (let j = 0; j < n; j += 1) {
        const a = (tau * j) / n;
        const k = x + sin(a) * rx;
        const m = z + cos(a) * rz;
        if (alter) alter(k, y, m, a, i, value);
        else this.vertex(k, y, m, color, bone, value);
      }
      if (i) this.band(start - n, n);
    });
  }

  oval(center, radius, color, bone, n = 8, levels = 5) {
    const [x, y, z] = center;
    const [rx, ry, rz] = radius;
    const rows = Array.from({ length: levels + 1 }, (_, i) => {
      const a = (i / levels - 0.5) * 3.136;
      return [y + sin(a) * ry, cos(a) * rx, cos(a) * rz, x, z, 0.87 + 0.13 * sin(a)];
    });
    this.rings(rows, n, color, bone);
  }

  cord(points, color, bone, n = 5) {
    let axis;
    const path = points.map((p) => new THREE.Vector3(...p));
    path.forEach((p, i) => {
      const t = new THREE.Vector3()
        .subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])
        .normalize();
      if (!axis) axis = Math.abs(t.y) < 0.87 ? up.clone() : right.clone();
      axis.addScaledVector(t, -axis.dot(t)).normalize();
      const side = new THREE.Vector3().crossVectors(axis, t);
      const start = this.positions.length / 3;
      const r = points[i][3];
      for (let j = 0; j < n; j += 1) {
        const a = (tau * j) / n;
        const q = p
          .clone()
          .addScaledVector(axis, r * cos(a))
          .addScaledVector(side, r * sin(a));
        this.vertex(q.x, q.y, q.z, color, bone, points[i][4] ?? 1);
      }
      if (i) this.band(start - n, n);
    });
  }
}
