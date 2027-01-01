import * as T from 'three/webgpu';
import { sunRay, flux } from './materials.ts';

type Anchor = number | [bone: number, x: number, y: number, z: number];

// Group like widths into a single canvas stroke. Offsets are in the joint's
// bind frame, so a fingertip or heel follows even a rotation in place.
function contours(person: T.SkinnedMesh) {
  const paths = new Map<number, Anchor[][]>();
  function line(width: number, ...points: Anchor[]) {
    const group = paths.get(width);
    if (group) group.push(points);
    else paths.set(width, [points]);
  }

  line(0.326, 0, [1, 0, 0.215, 0]);
  line(0.146, 6, 25, 26, 11);
  line(0.116, 1, 27, 2, [2, 0, 0.08, 0]);
  line(0.18, [2, 0, 0.074, 0.014], [2, 0, 0.151, -0.024]);

  // Both levels of detail carry the same outfit throughout a visitor's walk.
  const joints = person.geometry.attributes.skinIndex?.array;
  if (joints?.includes(30)) line(0.25, [30, 0, -0.286, -0.071], [30, 0, -0.105, -0.049]);
  if (joints?.includes(29)) line(0.076, [28, 0, 0.06, -0.025], 28, [29, 0, -0.209, -0.015]);

  for (let i = 0; i < 2; i += 1) {
    const leg = 3 + 5 * i;
    const foot = leg + 2;
    const inward = i ? -1 : 1;
    line(0.18, leg, leg + 1);
    line(0.146, leg + 1, foot);
    // Round the upper separately so the sole stays broad through heel strike
    // and toe-off. Its 26 mm radius reaches the -93 / +190 mm contact limits.
    line(0.11, [foot, 0, -0.027, -0.038], [foot, inward * 0.01, -0.027, 0.135]);
    const heel: Anchor = [foot, 0, -0.056, -0.067];
    line(
      0.052,
      heel,
      [foot, -inward * 0.025, -0.056, -0.043],
      [foot, -inward * 0.022, -0.056, 0.134],
      [foot, inward * 0.013, -0.056, 0.164],
      [foot, inward * 0.03, -0.056, 0.134],
      [foot, inward * 0.025, -0.056, -0.043],
      heel,
    );

    const wrist = 15 + i;
    const palm: Anchor = [wrist, -inward * 0.017, -0.084, 0];
    line(0.146, leg + 3, leg + 4);
    line(0.11, leg + 4, wrist);
    line(0.076, wrist, palm);
    line(0.052, palm, 17 + i, 23 + i, [23 + i, inward * 0.011, -0.015, 0.004]);
    line(0.023, palm, 19 + i, [19 + i, inward * 0.026, -0.048, 0.006]);
    line(0.023, palm, 21 + i, [21 + i, inward * 0.017, -0.043, 0.024]);
  }
  return Array.from(paths);
}

// Project the current joints onto the apron. Use a soft coverage mask, so
// overlapping limbs do not make darker patches or rebuild the cathedral shadow map.
export function piazzaShadow(person: T.SkinnedMesh) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fff';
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
  const paths = contours(person);
  const { bones } = person.skeleton;
  const rel = new T.Matrix4();
  const inverse = new T.Matrix4();
  const vertex = new T.Vector3();
  function project(anchor: Anchor) {
    if (typeof anchor === 'number') vertex.setFromMatrixPosition(bones[anchor].matrixWorld);
    else {
      const [index, x, y, z] = anchor;
      vertex.set(x, y, z).applyMatrix4(bones[index].matrixWorld);
    }
    vertex.applyMatrix4(rel);
  }

  let lastTime = NaN;
  let lastLook = false;
  let lastCount = -1;
  let lastFlux = NaN;
  let lastHeading = NaN;
  const lastRay = new T.Vector3();
  return (active: boolean, seconds: number, look: boolean, count: number) => {
    const ray = sunRay.value;
    const opacity = Math.min(0.42, flux.value * 0.49) * T.MathUtils.smoothstep(ray.y, 0.13, 0.31);
    patch.visible = active && opacity > 0;
    if (!patch.visible) return;
    material.opacity = opacity;
    const heading = person.rotation.y;
    // At zero speed a setting can still change the pose or remove a passer-by.
    if (
      seconds === lastTime &&
      look === lastLook &&
      count === lastCount &&
      flux.value === lastFlux &&
      heading === lastHeading &&
      lastRay.equals(ray)
    )
      return;
    lastLook = look;
    lastCount = count;
    lastFlux = flux.value;
    lastTime = seconds;
    lastHeading = heading;
    lastRay.copy(ray);

    const angle = Math.atan2(-ray.x, -ray.z) - heading;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const ratio = Math.hypot(ray.x, ray.z) / ray.y;
    const span = 2.1 * ratio + 1.65;
    const length = span / 2 - 0.79;
    patch.rotation.y = angle;
    patch.position.set(s * length, 0.018, c * length);
    patch.scale.set(2.4, 1, span);
    person.updateWorldMatrix(true, true);

    // Stroke perpendicular to the sunlight, then stretch the whole silhouette
    // onto the pavement. At low sun this also lengthens the round end caps.
    const stretch = Math.hypot(1, ratio);
    const along = 1 / stretch;
    const up = ratio / stretch;
    // prettier-ignore
    rel.set(
      c, 0, -s, 0,
      s * along, up, c * along, -0.008 * up,
      0, 0, 0, 0,
      0, 0, 0, 1,
    );
    rel.multiply(inverse.copy(person.matrixWorld).invert());
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 128, 192);
    ctx.setTransform(128 / 2.4, 0, 0, (192 * stretch) / span, 64, (192 * 0.79) / span);
    for (const [width, lines] of paths) {
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const points of lines) {
        project(points[0]);
        ctx.moveTo(vertex.x, vertex.y);
        for (let i = 1; i < points.length; i += 1) {
          project(points[i]);
          ctx.lineTo(vertex.x, vertex.y);
        }
      }
      ctx.stroke();
    }
    map.needsUpdate = true;
  };
}
