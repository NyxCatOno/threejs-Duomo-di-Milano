// Adapted from Atlantis dermis and textile, NyxCatOno (2026).
// The source and derivatives are covered by public/visitors/LICENSE.txt.
import * as T from 'three/webgpu';
import {
  attribute,
  mix,
  normalWorldGeometry,
  positionGeometry,
  smoothstep,
  texture,
  uv,
  vec2,
  vec3,
  vec4,
  output,
  positionView,
  bumpMap,
} from 'three/tsl';
import { night, sunRay, flux } from './materials.ts';
import { facialMotion } from './visitorExpression.ts';
import visitorTextile from './visitorTextile.ts';
import { visitorEyes } from './visitorEyes.ts';
import { visitorHair } from './visitorHair.ts';

// The same, mip-filtered fibre noise can be read at several physical scales.
// No screen-space randomness, even for moving hands and faces.
function grainMap() {
  const side = 128;
  const data = new Uint8Array(side * side * 4);
  let k = 4832;
  for (let i = 0; i < data.length; i += 1) {
    k = (Math.imul(k, 1664525) + 1013904223) >>> 0;
    data[i] = k >>> 24;
  }
  const map = new T.DataTexture(data, side, side);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

function complexion(atlas: T.Texture, grain: T.Texture) {
  const { x: mask } = attribute('response', 'vec4');
  const { y: seed, w: age } = attribute('features', 'vec4');
  const tint = attribute('color', 'vec3');
  const p = positionGeometry;
  const x = p.x.abs();
  const y = p.y;
  const front = smoothstep(0.027, 0.08, p.z);
  const chart = uv().div(mask.max(0.001));
  const patch = chart.x.mul(4).floor().clamp(0, 3);
  const swatch = (hex: number) => {
    const { r, g, b } = new T.Color(hex);
    return vec3(r, g, b);
  };
  const white = mix(
    mix(swatch(0xe9b99c), swatch(0xefc3a5), patch.clamp()),
    mix(swatch(0xf0b994), swatch(0xdaaf91), patch.sub(2).clamp()),
    patch.sub(1).clamp(),
  );
  const edge = patch.mul(0.25);
  const scan = texture(atlas, vec2(chart.x.clamp(edge.add(0.0007), edge.add(0.2493)), chart.y)).rgb.div(
    white,
  );
  const base = tint.mul(mix(vec3(1), scan, smoothstep(0.04, 0.96, mask)));
  const st = vec2(p.x.add(p.z.mul(0.47)), y.sub(p.z.mul(0.32))).add(seed.mul(0.367));
  const islands = texture(grain, st.mul(0.63)).rg.sub(0.5);
  const pores = texture(grain, st.mul(13.7).add(islands.mul(0.009)));
  const textureWeight = smoothstep(0.00048, 0.0019, st.fwidth().length()).oneMinus();
  const fine = pores.r.sub(0.5).mul(textureWeight);
  const mottle = islands.x.mul(0.137).add(islands.y.mul(0.072));
  const p2 = vec2(x, y);
  const cheeks = smoothstep(0.006, 0.039, p2.sub(vec2(0.041, 1.59)).length()).oneMinus();
  const nose = smoothstep(0.004, 0.021, p2.sub(vec2(0, 1.588)).length()).oneMinus();
  const orbit = smoothstep(0.006, 0.024, p2.sub(vec2(0.0295, 1.627)).length()).oneMinus();
  const warm = cheeks.add(nose.mul(0.72)).mul(front);
  const freckles = smoothstep(0.77, 0.96, pores.g).mul(warm).mul(textureWeight).mul(0.29);
  const lower = seed.round().mod(2).oneMinus();
  const along = x.div(0.024).clamp();
  const seam = lower
    .mul(-0.01063)
    .add(1.56594)
    .add(along.mul(Math.PI).sin().mul(0.00141))
    .sub(along.mul(0.00038));
  const height = y.sub(seam).add(islands.x.mul(0.00063));
  const bow = smoothstep(0.001, 0.006, x)
    .oneMinus()
    .mul(smoothstep(0, 0.002, height));
  const span = along
    .pow2()
    .mul(-0.81)
    .add(1)
    .mul(lower.mul(-0.002).add(0.0102))
    .mul(bow.mul(-0.26).add(1));
  const lip = front
    .mul(smoothstep(0.016, 0.025, x).oneMinus())
    .mul(smoothstep(span.mul(0.48), span.add(0.001), height.abs()).oneMinus());
  const closure = lip.mul(smoothstep(0.0005, 0.0031, height.abs()).oneMinus());
  const lipWrinkles = p.x
    .mul(2210)
    .add(height.mul(135))
    .add(islands.y.mul(4))
    .sin()
    .mul(lip)
    .mul(textureWeight);
  const throat = smoothstep(1.456, 1.508, y)
    .mul(smoothstep(1.512, 1.56, y).oneMinus())
    .mul(smoothstep(-0.033, 0.049, p.z));
  const crease = y.add(x.pow2().mul(0.64)).add(islands.x.mul(0.001)).mul(1030).cos();
  const lines = smoothstep(0.56, 0.99, crease)
    .mul(smoothstep(1.65, 1.66, y))
    .mul(smoothstep(1.681, 1.696, y).oneMinus())
    .mul(front)
    .mul(age.pow2());
  const variation = mottle
    .add(fine.mul(0.143))
    .sub(freckles)
    .sub(orbit.mul(front).mul(0.18))
    .sub(lines.mul(0.14))
    .sub(closure.mul(0.35))
    .sub(throat.mul(0.31))
    .add(lipWrinkles.mul(0.044))
    .add(1);
  const color = base.mul(variation).mul(
    vec3(1, 0.956, 0.919)
      .add(vec3(0.116, -0.082, -0.076).mul(warm))
      .add(vec3(-0.042, -0.275, -0.184).mul(lip)),
  );
  const roughness = fine
    .mul(0.14)
    .add(0.605)
    .sub(nose.mul(0.09))
    .sub(lip.mul(0.165))
    .add(age.mul(0.022));
  // Warm transmission at the ears, soft reflected light under the cheekbones.
  const ears = smoothstep(0.063, 0.078, x)
    .mul(smoothstep(1.55, 1.595, y))
    .mul(smoothstep(1.625, 1.65, y).oneMinus());
  const back = sunRay.dot(normalWorldGeometry).negate().clamp().mul(flux.clamp());
  const fill = vec3(1, 0.62, 0.46)
    .mul(vec3(0.04).add(vec3(0.31, 0.07, 0.025).mul(ears).mul(back)))
    .mul(night.oneMinus());
  return { color, roughness, fill };
}

export function visitorSurface(atlas: T.Texture) {
  const grain = grainMap();
  const material = new T.MeshStandardNodeMaterial({ side: T.DoubleSide });
  material.positionNode = facialMotion();
  const response = attribute('response', 'vec4');
  const kind = attribute('features', 'vec4').x;
  const skin = smoothstep(0.05, 0.48, kind.sub(3.5).abs().sub(0.5)).oneMinus();
  const eyes = visitorEyes();
  const hair = visitorHair();
  const fibre = kind.sub(2).abs().min(kind.sub(15).abs()).lessThan(0.35).select(1, 0);
  const face = complexion(atlas, grain);
  const tissue = face.color.mul(hair.roots);
  const textiles = visitorTextile(grain);
  const color = mix(textiles.color, tissue, skin);
  material.colorNode = mix(mix(color, hair.color, fibre), eyes.color, response.y);
  const roughness = mix(textiles.roughness, face.roughness, skin);
  material.roughnessNode = mix(mix(roughness, hair.roughness, fibre), eyes.roughness, response.y);
  material.metalnessNode = smoothstep(0.01, 0.33, kind.sub(9).abs())
    .oneMinus()
    .max(textiles.zip)
    .mul(0.76);
  material.emissiveNode = tissue.mul(face.fill).mul(skin).add(eyes.emissive);
  material.normalNode = bumpMap(textiles.relief, textiles.scale);
  // The main pass is opaque HDR. Store the portrait's baked occlusion weight
  // above the ordinary alpha range so glass, fog and the sky keep their AO.
  const near = smoothstep(3.4, 16, positionView.length()).oneMinus();
  const covered = skin.max(fibre).max(response.y);
  material.outputNode = vec4(output.rgb, near.mul(mix(0.71, 0.964, covered)).add(1));
  return material;
}
