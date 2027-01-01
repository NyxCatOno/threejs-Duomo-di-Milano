import * as T from 'three/webgpu';
import { sunRay, flux } from './materials.ts';

// Project the current joints onto the apron. Use a soft coverage mask, so
// overlapping limbs do not make darker patches or rebuild the cathedral shadow map.
export function piazzaShadow(person: T.SkinnedMesh) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const map = new T.CanvasTexture(canvas);
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const material = new T.MeshBasicMaterial({
    color: 0x170f0d,
    transparent: true,
    map,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const patch = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material);
  person.add(patch);
  const rel = new T.Matrix4();

  const vertex = new T.Vector3();
  const limb = new T.Matrix4();
  let previous = '';
  return (active: boolean, seconds: number) => {
    const ray = sunRay.value;
    const opacity = Math.min(0.42, flux.value * 0.49) * T.MathUtils.smoothstep(ray.y, 0.13, 0.31);
    patch.visible = active && opacity > 0;
    if (!patch.visible) return;
    const key = [seconds, ray.x, ray.y, ray.z, opacity, person.rotation.y].join(',');
    if (key === previous) return;
    previous = key;
    const angle = Math.atan2(-ray.x, -ray.z) - person.rotation.y;
    const ratio = Math.hypot(ray.x, ray.z) / Math.max(ray.y, 0.13);
    const span = 2.1 * ratio + 1.65;
    const length = span / 2 - 0.79;
    patch.rotation.y = angle;
    patch.position.set(Math.sin(angle) * length, 0.018, Math.cos(angle) * length);
    patch.scale.set(2.4, 1, span);
    material.opacity = opacity;
    person.updateWorldMatrix(true, true);

    rel.makeRotationY(-angle).multiply(limb.copy(person.matrixWorld).invert());
    const joint = (i: number, y = 0, z = 0) => {
      vertex.set(0, y, z).applyMatrix4(person.skeleton.bones[i].matrixWorld).applyMatrix4(rel);
      return [vertex.x, vertex.z + ratio * vertex.y];
    };
    const stroke = (a: number[], b: number[], thickness: number) => {
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 128, 192);
    ctx.scale(128 / 2.4, 192 / span);
    ctx.translate(1.2, 0.79);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#fff';
    stroke(joint(0), joint(1, 0.215), 0.331);
    stroke(joint(6), joint(11), 0.149);
    stroke(joint(2), joint(2, 0.191), 0.17);
    for (const k of [3, 8]) {
      stroke(joint(k), joint(k + 1), 0.165);
      stroke(joint(k + 1), joint(k + 2), 0.116);
      stroke(joint(k + 2), joint(k + 2, -0.026, 0.137), 0.124);
      stroke(joint(k + 3), joint(k + 4), 0.131);
      stroke(joint(k + 4), joint(k + 4, -0.356), 0.089);
    }
    map.needsUpdate = true;
  };
}
