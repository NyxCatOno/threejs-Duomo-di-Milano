import * as T from 'three/webgpu';

// Intersect the cone from the camera to a box with the vertical plane through
// the centre of an opaque pier. Its shaft encloses a 16-gon (r=0.83*1.275)
// and its crown an octagon. Tangent contacts always keep the whole figure.
export function screened(box: T.Box3, centre: T.Vector3, eye: T.Vector3) {
  const a = centre.x - eye.x;
  const b = centre.z - eye.z;
  const squared = a * a + b * b;
  if (squared < 4 || eye.y > 24 || eye.y < -24) return false;
  const length = Math.sqrt(squared);
  for (let i = 0; i < 4; i += 1) {
    const x = (i & 1 ? box.max.x : box.min.x) - centre.x;
    const z = (i & 2 ? box.max.z : box.min.z) - centre.z;
    const depth = x * a + z * b;
    if (depth < 0.005 * length) return false;
    const t = squared / (squared + depth);
    const width = (Math.abs(x * b - z * a) * t) / length;
    const low = eye.y + (box.min.y - eye.y) * t;
    const high = eye.y + (box.max.y - eye.y) * t;
    if (low < 0.01 || high > 23.54) return false;
    // Leave room for the crown recesses and the mirrored camera.
    if (width > (low > 18.44 ? 1.07 : 0.87)) return false;
  }
  return true;
}

// Keep the original draw order for coplanar details. Trim only consecutive
// occluded fields at the end. A nonzero first index can affect the
// rasterization of the retained surface on Metal.
export function pierRanges(geo: T.BufferGeometry, parts: T.BufferGeometry[]) {
  const index = geo.getIndex()!;
  const size = index.count;
  geo.setDrawRange(0, size);
  const offsets = [0];
  const centre = new T.Vector3();
  const boxes = parts.map((part) => {
    offsets.push(offsets.at(-1)! + part.index!.count);
    part.computeBoundingBox();
    centre.add(part.userData.origin);
    return part.boundingBox!.clone().expandByScalar(0.011);
  });
  centre.multiplyScalar(1 / parts.length);
  geo.userData.range = { boxes, centre, size, offsets };
}
export function wirePiers(mesh: T.InstancedMesh, inside: () => boolean) {
  const { geometry } = mesh;
  const { boxes, centre, size, offsets } = geometry.userData.range as {
    boxes: T.Box3[];
    centre: T.Vector3;
    size: number;
    offsets: number[];
  };
  const frustum = new T.Frustum();
  const projection = new T.Matrix4();
  const eye = new T.Vector3();
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    geometry.setDrawRange(0, size);
    if (mesh.geometry !== geometry || !inside()) return;
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      camera.coordinateSystem,
    );
    eye.setFromMatrixPosition(camera.matrixWorld);
    const skip = (i: number) => !frustum.intersectsBox(boxes[i]) || screened(boxes[i], centre, eye);
    let last = boxes.length;
    while (last > 0 && skip(last - 1)) last -= 1;
    geometry.setDrawRange(0, offsets[last]);
  };
  mesh.onAfterRender = () => geometry.setDrawRange(0, size);
}

// All main shafts contain a solid cylinder of radius 1.03 up to y=24.
// Retain a 16 cm margin at the sides plus space above and below. Use a
// separating plane through each shaft, perpendicular to its sightline.
// Test all eight corners using the support function of the bounding box:
// max(n · corner) = n · midpoint + abs(n) · halfExtent.
export function aisleScreens(piers: T.Vector3[]) {
  const planes = piers.map((p) => ({ p, a: 0, b: 0, d: 0 }));
  let ox = NaN,
    oz = NaN;
  return (box: T.Box3, eye: T.Vector3, mirror: boolean) => {
    if (eye.y < 0.1 || eye.y > 6) return false;
    if (ox !== eye.x || oz !== eye.z) {
      ox = eye.x;
      oz = eye.z;
      for (const q of planes) {
        const x = q.p.x - ox,
          z = q.p.z - oz;
        q.d = Math.hypot(x, z);
        if (q.d < 2.1) continue;
        q.a = x / q.d;
        q.b = z / q.d;
      }
    }
    const halfX = (box.max.x - box.min.x) * 0.5,
      halfZ = (box.max.z - box.min.z) * 0.5;
    const x = box.min.x + halfX - ox,
      z = box.min.z + halfZ - oz;
    const y = mirror ? -eye.y : eye.y;
    for (const { a, b, d } of planes) {
      if (d < 2.1) continue;
      const depth = x * a + z * b;
      if (depth <= d || Math.abs(x * b - z * a) * d >= 0.87 * depth) continue;
      const reach = Math.abs(a) * halfX + Math.abs(b) * halfZ;
      const near = depth - reach;
      if (near <= d + 0.12) continue;
      const spread = Math.abs(x * b - z * a) + Math.abs(b) * halfX + Math.abs(a) * halfZ;
      if (spread * d >= 0.87 * near) continue;
      const low = y + ((box.min.y - y) * d) / (box.min.y < y ? near : depth + reach);
      const high = y + ((box.max.y - y) * d) / (box.max.y > y ? near : depth + reach);
      if (low > 0.19 && high < 23.67) return true;
    }
    return false;
  };
}
