// Adapted from Atlantis identity and expression, NyxCatOno (2026).
// See public/visitors/LICENSE.txt. Millimetre offsets in the head's own frame.
import { Vector4 } from 'three/webgpu';
import { attribute, positionGeometry, positionLocal, smoothstep, uniform, vec3 } from 'three/tsl';

export function facialMotion() {
  const p = positionGeometry;
  const expression = uniform(new Vector4()).onObjectUpdate(({ object }) => object!.userData.expression);
  const orientation = uniform(new Vector4(0, 0, 0, 1)).onObjectUpdate(
    ({ object }) => object!.userData.orientation,
  );
  const seed = attribute('features', 'vec4').y;
  const x = p.x.abs();
  const front = smoothstep(0.048, 0.079, p.z);
  const centre = seed.mod(2).mul(0.01063).add(1.55531);
  const lip = smoothstep(0.004, 0.019, p.y.sub(centre).abs())
    .oneMinus()
    .mul(smoothstep(0.018, 0.033, x).oneMinus());
  const corner = smoothstep(0.003, 0.021, x).mul(lip);
  const brow = smoothstep(0.003, 0.016, p.y.sub(1.646).abs())
    .oneMinus()
    .mul(smoothstep(0.046, 0.061, x).oneMinus());
  const cheek = smoothstep(0.008, 0.026, p.y.sub(1.593).abs())
    .oneMinus()
    .mul(smoothstep(0.006, 0.031, x))
    .mul(smoothstep(0.048, 0.071, x).oneMinus());
  const side = smoothstep(-0.016, 0.016, p.x).mul(2).sub(1);
  const smile = expression.x.add(expression.y.mul(side));
  const dx = smile.mul(corner).mul(side).mul(0.0021);
  const dy = smile
    .mul(corner.mul(0.0043).add(cheek.mul(0.00167)))
    .add(brow.mul(expression.z.add(side.mul(expression.w))).mul(0.0025));
  const dz = smile.mul(cheek.mul(0.0019).sub(corner.mul(0.0013)));
  const d = vec3(dx, dy, dz).mul(front);
  const q = orientation.xyz;
  // Rotate the offset by the skinned head quaternion. The atlas, whiskers and
  // mouth corners use the same rest coordinates, so they move together.
  const offset = d.add(q.cross(q.cross(d).add(d.mul(orientation.w))).mul(2));
  return positionLocal.add(offset);
}
