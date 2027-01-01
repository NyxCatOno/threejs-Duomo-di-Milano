import * as T from 'three/webgpu';
import { positionGeometry, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl';

// The same two marks that lock the ankles drive the contact shadows.
// A rolling sole shortens its imprint towards the contacting edge.
export function soleShadow() {
  const material = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    blending: T.CustomBlending,
    blendSrc: T.ZeroFactor,
    blendDst: T.OneMinusSrcColorFactor,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.OneFactor,
  });
  const ground = positionGeometry.xz;
  const footprint = (side: number) => {
    const mark = uniform(new T.Vector4()).onObjectUpdate(({ object }) => object!.userData.feet[side]);
    const offset = ground.sub(mark.xy);
    const core = vec2(offset.x.mul(6.7), offset.y.div(mark.z.max(0.1)));
    return smoothstep(0, 1, core.length()).oneMinus().mul(mark.w);
  };
  const body = smoothstep(0, 1, ground.mul(vec2(1.73, 1.26)).length()).oneMinus();
  const contact = footprint(0).max(footprint(1));
  // RGB attenuates the paving. Alpha carries the local coverage into the
  // existing AO pass so the shoes don't cast another grainy shadow.
  const shade = body.mul(0.23).add(contact.mul(0.49));
  material.outputNode = vec4(vec3(0.94, 0.975, 1).mul(shade), body.mul(0.92).add(contact).min(1));
  return material;
}
