// Adapted from Atlantis, src/hairFibre.js and src/dermis.js, © 2026 NyxCatOno.
// See public/visitors/LICENSE.txt. Bind coordinates match portrait/coiffure.js.
import { attribute, mix, positionGeometry, smoothstep, step, uv, vec3 } from 'three/tsl';

export function visitorHair() {
  const { x: kind, y: seed, z: mass, w: age } = attribute('features', 'vec4');
  const tint = attribute('color', 'vec3');
  const { x: u, y: v } = uv();

  // The cap wraps at the nape. Whole turns meet there, while the raised locks
  // and braids use their own transverse coordinates (negative V).
  const rise = v.abs();
  const scalp = step(0.001, v);
  const plait = step(1.05, v.negate());
  const angle = u.mul(2 * Math.PI);
  const part = seed.mul(3.7).sin().mul(0.19);
  const sweep = angle.sub(part).sin().mul(rise).mul(0.67).add(angle);
  const twist = rise.mul(7).add(seed).sin();
  const wave = sweep.mul(9).add(rise.mul(4)).add(seed).sin();
  const cap = sweep.mul(43).add(wave.mul(1.6)).add(sweep.mul(17).sub(twist).cos().mul(0.62));
  const lock = u.mul(plait.mul(22).add(9)).add(twist.mul(plait.mul(1.4).add(0.44)));
  const flow = mix(lock, cap, scalp);
  const footprint = flow.fwidth();
  const clump = flow.sin().mul(smoothstep(1.1, 3, footprint).oneMinus());
  const strand = flow
    .mul(4)
    .add(clump)
    .add(seed)
    .sin()
    .mul(smoothstep(0.28, 0.76, footprint).oneMinus());
  const silk = flow
    .mul(9)
    .add(twist)
    .add(strand)
    .sin()
    .mul(smoothstep(0.09, 0.32, footprint).oneMinus());
  const folds = wave.mul(scalp).mul(smoothstep(4, 10, footprint).oneMinus());
  const fibres = clump
    .mul(0.19)
    .add(strand.mul(0.21))
    .add(silk.mul(0.17))
    .add(folds.mul(0.17))
    .mul(step(0.001, rise));

  // Individual whiskers carry a stable index in -U and a root-to-tip fraction.
  // Keep the lighter tips opaque so hairlines and eyebrows retain coverage.
  const whisker = step(1.5, u.negate());
  const silver = smoothstep(0.53, 0.91, age).mul(whisker);
  const tip = u.negate().fract().mul(whisker);
  const brow = step(14.5, kind);
  const edge = smoothstep(0.035, 0.115, rise.add(fibres.mul(0.034)))
    .oneMinus()
    .mul(scalp);
  const lift = fibres.add(1).mul(0.011).add(edge.mul(0.031)).add(tip.mul(0.013)).add(silver.mul(0.074));
  const color = tint.mul(fibres.add(1.16).sub(brow.mul(0.21))).add(vec3(1, 0.69, 0.48).mul(lift));
  const roughness = fibres.mul(-0.17).add(0.745).add(brow.mul(0.04));

  // Use the same arch and asymmetric lift as the eyebrow ribbons. The soft
  // backing remains visible once individual hairs fall below a pixel.
  const { x, y, z } = positionGeometry;
  const a = x.abs();
  const t = a.sub(0.0118).div(0.0442).clamp();
  const arch = seed.mul(7.615).cos().mul(0.0016).add(seed.mul(3.87).sin().mul(x.sign()).mul(0.00039));
  const browY = t
    .mul(3.4)
    .sub(0.32)
    .sin()
    .mul(arch.add(0.0055))
    .add(arch.mul(0.63))
    .sub(t.mul(0.003))
    .add(1.6411);
  const browBase = smoothstep(0.009, 0.017, a)
    .mul(smoothstep(0.043, 0.058, a).oneMinus())
    .mul(smoothstep(0.0008, 0.0057, y.sub(browY).abs()).oneMinus())
    .mul(smoothstep(0.044, 0.068, z));

  const jaw = a
    .sub(0.014)
    .max(0)
    .mul(1.19)
    .add(1.54)
    .add(smoothstep(0.052, 0.067, a).mul(0.011))
    .add(a.mul(269).add(seed).sin().mul(0.0027));
  const chin = smoothstep(-0.012, 0.013, y.sub(jaw))
    .oneMinus()
    .mul(smoothstep(1.5, 1.524, y));
  const lipY = a.div(0.027).min(1).pow2().mul(-0.0055).add(1.5654);
  const moustache = smoothstep(0.0014, 0.0068, y.sub(lipY).abs())
    .oneMinus()
    .mul(smoothstep(0.021, 0.031, a).oneMinus())
    .mul(smoothstep(0, 0.006, a).mul(0.52).add(0.48));
  // Turn the grain around the jaw. The coarser bands survive at oblique angles
  // where individual whiskers no longer cover a full pixel.
  const lay = a
    .mul(1380)
    .sub(z.mul(740))
    .sub(y.sub(1.54).mul(370))
    .add(a.mul(314).add(y.mul(249)).add(seed).sin().mul(1.7));
  const width = lay.fwidth();
  const stubble = lay
    .sin()
    .mul(smoothstep(0.9, 3, width).oneMinus())
    .mul(0.083)
    .add(
      lay
        .mul(3.6)
        .add(y.mul(701).add(z.mul(435)).sin().mul(1.4))
        .sin()
        .mul(smoothstep(0.24, 0.84, width).oneMinus())
        .mul(0.108),
    );
  const beard = chin
    .max(moustache)
    .mul(smoothstep(0.009, 0.045, z))
    .mul(mass)
    .mul(stubble.add(0.84));
  // Scalp shadows are baked into the face vertices from each actual hairline.
  const density = browBase.mul(0.64).max(beard.mul(0.69));
  const roots = vec3(1).sub(vec3(1, 0.91, 0.79).mul(density));

  return { color, roughness, roots };
}
