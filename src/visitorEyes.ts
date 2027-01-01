// Adapted from Atlantis src/cornea.js, NyxCatOno (2026). See public/visitors/LICENSE.txt.
import {
  Fn,
  If,
  attribute,
  cameraPosition,
  mix,
  normalWorldGeometry,
  positionGeometry,
  positionWorld,
  smoothstep,
  uv,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { Vector2 } from 'three/webgpu';
import { night } from './materials.ts';

export function visitorEyes() {
  const { x: fabric, y: seed, w: age } = attribute('features', 'vec4');
  const tint = attribute('color', 'vec3');
  const gaze = uniform(new Vector2()).onObjectUpdate(({ object }) => object!.userData.gaze);
  const side = positionGeometry.x.sign();
  const cornea = uv().sub(0.5).mul(6.37);
  const irisUV = cornea.sub(gaze.mul(6.37));
  const dome = smoothstep(0.73, 1.31, cornea.dot(cornea)).oneMinus();

  const surface = Fn(() => {
    // Derivatives must be uniform even though only the eye patches need the optics.
    const pixel = irisUV.fwidth().length().mul(0.7).toVar();
    const result = vec4(0).toVar();
    If(fabric.sub(7).abs().lessThan(0.25), () => {
      const aa = pixel.clamp(0.012, 0.44);
      const detail = smoothstep(0.038, 0.19, pixel).oneMinus();
      const view = cameraPosition.sub(positionWorld).normalize();
      const normal = normalWorldGeometry;
      const right = vec3(normal.z, 0, normal.x.negate()).normalize();
      const up = normal.cross(right);
      const sight = vec2(view.dot(right), view.dot(up));

      // The pigment sits behind the curved tear film. Only the iris and pupil
      // show parallax. Both eyes share pigmentation but have distinct fibres.
      const q = irisUV.sub(vec2(side.mul(-0.026), 0.066)).sub(sight.mul(0.095));
      const radius = q.length();
      const tone = seed.round().mul(0.618034).add(0.27).fract();
      const phase = q.y.atan(q.x.add(0.000001)).add(side.mul(1.7)).add(seed);
      const wave = phase.mul(23).add(radius.mul(4.6)).sin();
      const spokes = phase.mul(47).sub(radius.mul(7)).add(wave.mul(1.9)).sin();
      const fibres = wave.mul(0.18).add(spokes.mul(0.25)).mul(detail).add(1);
      const band = radius.sub(0.56).add(wave.mul(0.037)).abs();
      const gold = smoothstep(0.018, 0.105, band).oneMinus().mul(detail);
      const brown = mix(vec3(0.044, 0.021, 0.012), vec3(0.152, 0.095, 0.041), tone);
      const pigment = mix(brown, vec3(0.047, 0.081, 0.085), smoothstep(0.71, 0.98, tone))
        .mul(fibres)
        .add(vec3(0.047, 0.021, 0.006).mul(gold))
        .mul(mix(1, 0.34, smoothstep(0.74, 0.968, radius)))
        .mul(q.y.clamp(-0.72, 0.72).mul(-0.48).add(1));
      const pupil = night.mul(0.115).add(0.387).add(tone.mul(0.043));
      const fringe = aa.mul(0.6);
      const iris = mix(
        vec3(0.002, 0.0016, 0.0014),
        pigment,
        smoothstep(pupil.sub(fringe), pupil.add(fringe), radius),
      );

      const nasal = cornea.x.mul(side).negate();
      const corners = smoothstep(0.97, 2.13, cornea.x.abs());
      const sclera = mix(
        tint.mul(vec3(0.442, 0.488, 0.535)),
        vec3(0.322, 0.114, 0.083),
        smoothstep(1.17, 1.95, nasal),
      );
      const lid = cornea.x
        .mul(cornea.x)
        .mul(-0.134)
        .add(0.622)
        .sub(age.mul(0.092))
        .sub(nasal.mul(0.037))
        .sub(cornea.y);
      const shade = smoothstep(-0.066, 0.67, lid)
        .mul(0.73)
        .add(0.27)
        .mul(corners.mul(-0.57).add(1))
        .mul(smoothstep(-0.73, -0.32, cornea.y).mul(0.45).add(0.55));
      const limbus = smoothstep(fringe.negate().add(0.887), fringe.add(1.041), radius);
      const color = mix(iris, sclera, limbus).mul(shade);

      // A soft patch of open sky above the piazza. Reflect the view vector
      // about the stationary dome, independently of the moving pigment.
      const bulge = right.mul(cornea.x).add(up.mul(cornea.y));
      const opticalNormal = normal.add(bulge.mul(dome.mul(0.24))).normalize();
      const reflected = view.negate().reflect(opticalNormal);
      const opening = vec2(reflected.dot(right).add(0.172), reflected.y.sub(0.235).mul(1.34)).length();
      const glint = smoothstep(0.011, aa.mul(0.56).add(0.159), opening).oneMinus().mul(0.62);
      const halo = smoothstep(0.035, 0.31, opening).oneMinus().mul(0.031);
      const film = smoothstep(0.02, 0.65, reflected.y).mul(0.009);
      const light = glint
        .add(halo)
        .add(film)
        .mul(dome)
        .mul(smoothstep(-0.035, 0.29, lid))
        .mul(smoothstep(0.135, 0.425, pixel).oneMinus())
        .mul(night.mul(-0.91).add(1));
      result.assign(vec4(color, light));
    });
    return result;
  })().toVar();

  return {
    color: surface.rgb,
    roughness: mix(0.35, 0.203, dome),
    emissive: vec3(0.84, 0.935, 1).mul(surface.a),
  };
}
