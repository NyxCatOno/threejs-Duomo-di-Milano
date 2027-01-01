// Adapted from Atlantis textile, NyxCatOno (2026). See public/visitors/LICENSE.txt.
import type { Texture } from 'three/webgpu';
import {
  attribute,
  normalView,
  positionViewDirection,
  smoothstep,
  texture,
  uv,
  vec2,
  vec3,
  mix,
} from 'three/tsl';

// The garment panels store distances in metres. Filter each thread family
// before mixing them, so moving legs do not introduce high-frequency moiré.
export default function visitorTextile(grain: Texture) {
  const kind = attribute('features', 'vec4').x;
  const mask = (n: number) => kind.sub(n).abs().lessThan(0.25).select(1, 0);
  const scarf = mask(17),
    denim = mask(18),
    rib = mask(19),
    hide = mask(20),
    welt = mask(21),
    zip = mask(22);
  const { z: cloth, w: base } = attribute('response', 'vec4');
  const tint = attribute('color', 'vec3');
  const st = uv();
  const macro = texture(grain, st.mul(0.37)).rgb.sub(0.5);
  const yarn = texture(grain, st.mul(4.7)).rg.sub(0.5);
  const kink = st.mul(vec2(31, 52)).sin().mul(0.0016).add(macro.xy.mul(0.00053));
  const coord = st.add(kink.yx);
  const frequency = mix(vec2(357, 421), vec2(162, 196), scarf.max(rib));
  const phase = coord.mul(frequency);
  const coverage = smoothstep(vec2(0.15), vec2(0.6), phase.fwidth()).oneMinus();
  const wave = phase.mul(2 * Math.PI);
  const thread = wave.sin().mul(coverage);
  const bias = wave.mul(0.5).sin();
  const warp = mix(thread.x, thread.y, bias.x.mul(bias.y).mul(0.46).add(0.5));
  const twill = wave.x.sub(wave.y.mul(0.62)).cos().mul(coverage.x.min(coverage.y));
  const broad = coord.x.mul(867).add(wave.y.sin().mul(0.43));
  const knit = broad.cos().mul(smoothstep(0.001, 0.0047, st.x.fwidth()).oneMinus());
  const wear = macro.x.mul(0.12).add(macro.z.mul(0.08));
  const stitch = st.y.mul(1320).cos().mul(0.5).add(0.5);
  const filter = smoothstep(0.0012, 0.0039, st.y.fwidth()).oneMinus();
  const piping = smoothstep(0.00038, 0.00145, st.x.abs().sub(0.0078).abs()).oneMinus().mul(welt);
  const seam = piping.mul(stitch.mul(0.46).sub(0.11)).mul(filter);
  const weave = warp
    .mul(0.18)
    .add(twill.mul(denim.mul(0.17).add(0.075)))
    .add(knit.mul(scarf.mul(0.155).add(rib.mul(0.226))))
    .add(seam);
  const fibre = yarn.x.mul(0.31).add(yarn.y.mul(0.19));
  const abrasion = wear.add(fibre).add(weave.mul(hide.oneMinus()));
  const rim = normalView.dot(positionViewDirection).abs().oneMinus().pow2();
  const wool = tint
    .mul(abrasion.add(1))
    .add(vec3(1, 0.91, 0.82).mul(rim).mul(scarf.mul(0.037).add(0.012)));
  const leather = tint.mul(fibre.mul(0.8).add(wear).add(1.15)).add(vec3(0.029, 0.022, 0.016).mul(rim));
  const teeth = st.y.mul(1963).add(st.x.sign().mul(1.18)).sin();
  const brass = vec3(0.33, 0.204, 0.088).mul(teeth.mul(0.43).mul(filter).add(0.47));
  const color = mix(mix(tint, mix(wool, leather, hide), cloth), brass, zip);
  const roughness = mix(base.add(yarn.y.mul(0.076).mul(cloth)), 0.49, hide.max(zip));
  return {
    color,
    roughness,
    zip,
    relief: texture(grain, st.mul(3.1)).r,
    scale: cloth.mul(scarf.mul(0.095).add(0.18)),
  };
}
