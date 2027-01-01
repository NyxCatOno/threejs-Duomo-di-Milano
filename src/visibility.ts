import { roofPlanes, inRoofShadow } from './roofShadow.ts';
import { renderFrustum, trimInstances } from './instanceVisibility.ts';
import { tower } from './scala.ts';
import { aisleScreens, wirePiers } from './pierVisibility.ts';
import * as T from 'three/webgpu';

// Original instance order and sphere are kept for LOD and sorting. The
// additional world-space test runs separately in each renderer pass.
// Yard.flush bakes every instance in world space. Never apply to moving meshes.

// The entrance is the only street-facing opening at pedestrian height.
// Include the reveal and threshold, even when the bronze leaves are closed.
// The check runs per pass, so the reflected eye can retain its own view.
// Keep the full skyline and every building shell. They contribute to the
// floor texture even when only a very narrow reflection is visible.
const cityShell = new Set(['paving', 'slate', 'district', 'stucco', 'plaster', 'clay', 'shade']);
const westOpening = new T.Box3(new T.Vector3(-2.96, -1.08, -1.71), new T.Vector3(2.96, 8.83, 2.67));
const roofExit = new T.Box3(
  new T.Vector3(-28.16, 30.49, -tower.d - 1.72),
  new T.Vector3(-24.69, 31.36, -tower.d + 1.74),
);
const stairNorth = new T.Box3(
  new T.Vector3(-14.26, -0.51, -109.3),
  new T.Vector3(-11.69, 0.31, -98.73),
);
const stairWest = new T.Box3(new T.Vector3(7.75, -0.51, -12.83), new T.Vector3(10.3, 0.31, -2.75));
// A box can be seen through a horizontal opening only if its X and Z
// intervals overlap the rays continued through both edges. Check a superset
// at the nearest and farthest heights, keeping objects that touch the opening.
// The floor mirror uses the same XZ but its eye is reflected across Y=0.
export function throughOpening(box: T.Box3, gap: T.Box3, eye: T.Vector3, up: boolean) {
  const plane = up ? gap.min.y : 0;
  if (eye.y < 0.03 || (up && eye.y >= plane)) return true;
  const near = up ? box.min.y - plane : plane - box.max.y;
  const far = up ? box.max.y - plane : plane - box.min.y;
  if (far < 0) return false;
  const t0 = Math.max(0, near) / (up ? plane + eye.y : eye.y);
  const t1 = far / (up ? plane - eye.y : eye.y);
  const overlaps = (lo: number, hi: number, from: number, to: number, origin: number) => {
    const left = from - origin,
      right = to - origin;
    return hi >= from + Math.min(left * t0, left * t1) && lo <= to + Math.max(right * t0, right * t1);
  };
  return (
    overlaps(box.min.x, box.max.x, gap.min.x, gap.max.x, eye.x) &&
    overlaps(box.min.z, box.max.z, gap.min.z, gap.max.z, eye.z)
  );
}
export function visibility(
  objects: T.InstancedMesh[],
  eye?: T.Vector3,
  skipHiddenStreets = true,
  reflectingFloor = () => false,
  cropPiers = true,
) {
  let interior = false;
  let partial = false;
  let refresh = false;
  const frustumFor = renderFrustum();
  const roof = roofPlanes(objects);
  const screenedByShaft = aisleScreens(
    objects
      .filter((m) => m.geometry.userData.range && m.userData.zone !== 'basement')
      .map((m) => m.geometry.userData.range.centre as T.Vector3),
  );
  for (const mesh of objects) {
    if (!mesh.userData.zone || mesh.matrixWorldAutoUpdate) continue;
    const local = mesh.geometry;
    // From the side aisles several carved rings line up in reflection.
    // Keep their complete index ranges when looking past the inner pier row.
    if (cropPiers && local.userData.range)
      wirePiers(mesh, () => partial && (!eye || Math.abs(eye.x) < 9.6));
    if (!local.boundingBox) local.computeBoundingBox();
    const matrix = new T.Matrix4();
    const boxes: T.Box3[] = [];
    const full = new T.Box3();
    const item = new T.Box3();
    const triangles = (local.index?.count ?? local.attributes.position.count) / 3;
    const step = Math.max(1, Math.ceil(680 / triangles));
    for (let i = 0; i < mesh.count; i += 1) {
      if (i % step === 0) boxes.push(new T.Box3());
      mesh.getMatrixAt(i, matrix);
      item.copy(local.boundingBox!).applyMatrix4(matrix).expandByScalar(0.02);
      boxes[boxes.length - 1].union(item);
      full.union(item);
    }
    if (cropPiers && boxes.length > 2 && !local.userData.range && mesh.instanceColor) {
      trimInstances(
        mesh,
        boxes,
        step,
        () => partial,
        frustumFor,
        () => refresh,
      );
    }
    const beneath =
      full.max.y < 47.1 && full.max.x - full.min.x < 19.32 && full.max.z - full.min.z < 86.4;
    const sphere = mesh.intersectsFrustum.bind(mesh);
    const zone = mesh.userData.zone;
    const street = skipHiddenStreets && zone === 'city' && !cityShell.has(mesh.name.split('/').at(-1)!);
    const north = zone === 'spire-north' || zone === 'flyer-north' || zone === 'parapet-north';
    const checkShafts =
      triangles * mesh.count > 1900 &&
      full.max.y < 65 &&
      full.min.y >= -0.15 &&
      full.max.x - full.min.x < 9.6 &&
      full.max.z - full.min.z < 10;
    mesh.intersectsFrustum = (frustum) => {
      if (mesh.geometry !== local) return true;
      if (!sphere(frustum)) return false;
      if (!(frustum instanceof T.Frustum)) return true;
      if (!frustum.intersectsBox(full)) return false;
      if (refresh && beneath && inRoofShadow(full, frustum, roof)) return false;
      if (
        interior &&
        street &&
        !reflectingFloor() &&
        eye &&
        eye.y < 6 &&
        Math.abs(eye.x) < 17 &&
        !frustum.intersectsBox(westOpening) &&
        !frustum.intersectsBox(roofExit)
      )
        return false;
      if (interior && north) {
        if (!frustum.intersectsBox(roofExit)) return false;
        if (eye) {
          for (const box of boxes) {
            if (frustum.intersectsBox(box) && throughOpening(box, roofExit, eye, true)) return true;
          }
          return false;
        }
      }
      if (interior && zone === 'basement') {
        const first = frustum.intersectsBox(stairNorth);
        const second = frustum.intersectsBox(stairWest);
        if (!first && !second) return false;
        if (eye) {
          for (const box of boxes) {
            if (!frustum.intersectsBox(box)) continue;
            if (first && throughOpening(box, stairNorth, eye, false)) return true;
            if (second && throughOpening(box, stairWest, eye, false)) return true;
          }
          return false;
        }
      }
      if (partial && eye && checkShafts && screenedByShaft(full, eye, reflectingFloor())) return false;
      if (boxes.length === 1) return true;
      for (const box of boxes) if (frustum.intersectsBox(box)) return true;
      return false;
    };
  }
  return (active: boolean, allowPartial = true, shadowUpdate = false) => {
    refresh = allowPartial && shadowUpdate;
    interior = active;
    // Past the crossing the close choir, rails and canopy overlap. At
    // those angles the small saving is outweighed by visible changes in
    // the recorded paired comparison. Keep the entire batch there.
    partial = active && allowPartial && (!eye || eye.z > -88);
  };
}
