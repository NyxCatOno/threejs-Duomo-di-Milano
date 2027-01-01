import { leafScale } from './carvings.ts';
import * as T from 'three/webgpu';
import type { Palette } from './masonry.ts';

// Hysteresis keeps the high-resolution stone out of distant views.
export function portalTile(scene: T.Scene, materials: Palette, coarse: T.Object3D) {
  const center = new T.Vector3(0, 10.59 * leafScale[1], 1.46);
  let task: Worker | undefined;
  let fine: T.Mesh | undefined;
  let failed = false;
  function release() {
    task?.terminate();
    task = undefined;
    if (fine) {
      fine.removeFromParent();
      fine.geometry.dispose();
      fine = undefined;
    }
    coarse.visible = true;
  }
  return (pos: T.Vector3, range: number) => {
    const d = pos.distanceTo(center);
    const radius = Math.min(35, range * 0.42);
    if (d > radius + 10) {
      if (fine || task) release();
      return;
    }
    if (fine || task || d > radius || failed || !globalThis.Worker) return;
    task = new Worker(new URL('./relief.worker.ts', import.meta.url), { type: 'module' });
    task.onmessage = ({ data }) => {
      task?.terminate();
      task = undefined;
      if (!data) {
        failed = true;
        return;
      }
      const { width, height, vertices } = data;
      const g = new T.PlaneGeometry(1, 1, width - 1, height - 1);
      g.setAttribute('position', new T.BufferAttribute(vertices, 3));
      g.computeVertexNormals();
      fine = new T.Mesh(g, materials.lunette);
      fine.position.set(0, 9.54 * leafScale[1], 1.46);
      fine.scale.set(...leafScale, 1);
      fine.receiveShadow = true;
      scene.add(fine);
      coarse.visible = false;
    };
    task.onerror = () => {
      failed = true;
      release();
    };
    task.postMessage('/assets/lunette.png');
  };
}
