// A depth-only sun pass needs just the nearest opaque surface on each ray.
// Derive the blockers from the actual opaque slabs so the north stair cut,
// the west slot and the changing roof levels remain open automatically.
import * as T from 'three/webgpu';

export function roofPlanes(objects: T.InstancedMesh[]) {
  const planes: T.Box3[] = [];
  const matrix = new T.Matrix4();
  for (const mesh of objects) {
    if (
      mesh.userData.zone !== 'levels' ||
      mesh.userData.detail ||
      !mesh.name.endsWith('/stone') ||
      !mesh.castShadow ||
      mesh.matrixWorldAutoUpdate ||
      !(mesh.geometry instanceof T.BoxGeometry)
    )
      continue;
    const geo = mesh.geometry;
    geo.computeBoundingBox();
    for (let i = 0; i < mesh.count; i += 1) {
      mesh.getMatrixAt(i, matrix);
      const a = matrix.elements;
      // Only flat, unrotated spans. Never use a rotated moulding's AABB.
      if (a[1] || a[2] || a[4] || a[6] || a[8] || a[9]) continue;
      const block = geo.boundingBox!.clone().applyMatrix4(matrix);
      if (
        block.min.y < 29 ||
        block.max.y - block.min.y < 0.2 ||
        block.max.x - block.min.x < 1 ||
        block.max.z - block.min.z < 1
      )
        continue;
      planes.push(block);
    }
  }
  return planes;
}

export function inRoofShadow(box: T.Box3, frustum: T.Frustum, planes: T.Box3[]) {
  // Perspective cameras and the oblique reflection have converging
  // side planes. Never use a light-space test for either of them.
  const sides = frustum.planes;
  if (
    sides[0].normal.dot(sides[1].normal) > -0.9999999999 ||
    sides[2].normal.dot(sides[3].normal) > -0.9999999999
  )
    return false;
  const direction = sides[4].normal;
  if (direction.y < 0.065) return false;
  const dx = direction.x / direction.y,
    dz = direction.z / direction.y;
  for (const blocker of planes) {
    const near = blocker.min.y - box.max.y,
      far = blocker.max.y - box.min.y;
    if (near < 0.12) continue;
    const lx = box.min.x + dx * (dx < 0 ? far : near);
    const rx = box.max.x + dx * (dx < 0 ? near : far);
    if (lx <= blocker.min.x + 0.085 || rx >= blocker.max.x - 0.085) continue;
    const lz = box.min.z + dz * (dz < 0 ? far : near);
    const rz = box.max.z + dz * (dz < 0 ? near : far);
    if (lz > blocker.min.z + 0.085 && rz < blocker.max.z - 0.085) return true;
  }
  return false;
}
