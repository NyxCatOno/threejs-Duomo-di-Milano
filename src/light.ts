import { MaterialLoader } from './textureDelivery.ts';
import { asHeight } from './heightmap.ts';
import * as T from 'three/webgpu';
import {
  vec2,
  vec3,
  vec4,
  uniform,
  texture,
  smoothstep as ease,
  mix,
  positionWorld,
  cameraPosition,
} from 'three/tsl';
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';
import { getPosition } from 'suncalc';
import { sunRay, flux, night, wet, uniformIndoor } from './materials.ts';
import { inPlan, under } from './levels.ts';
const tz = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
});
export function instant(day: string, hour: number) {
  const noon = Date.parse(day + 'T12:00Z');
  function offset(t: number) {
    return Number(tz.format(noon + t).slice(0, 2)) - 12 - Math.floor(t / 3600000);
  }
  const ms = (hour - 12) * 3600000;
  return new Date(noon + ms - offset(ms - offset(0) * 3600000) * 3600000);
}
export async function lights(scene: T.Scene) {
  const vapour = asHeight(await new MaterialLoader().loadAsync('/assets/vapour.png'));
  vapour.wrapS = vapour.wrapT = T.RepeatWrapping;
  vapour.anisotropy = 4;
  const sky = new SkyMesh();
  const dir = positionWorld.sub(cameraPosition).normalize();
  const height = dir.y.max(0);
  const base = sky.skyNode.rgb.max(0).toVar();
  // Roll off broad Mie glare independently of the narrow solar disc.
  const peak = base.r.max(base.g).max(base.b);
  const tint = mix(vec3(0.72, 0.87, 1.06), vec3(0.59, 0.79, 1.1), ease(0, 0.6, height));
  const air = base.div(peak.mul(0.65).add(1)).mul(tint);
  const dusk = ease(0, 0.33, sunRay.y).oneMinus();
  const alignment = dir.dot(sunRay);
  const glow = alignment
    .max(0)
    .pow(18)
    .mul(0.14)
    .add(ease(0.99989, 0.999985, alignment).mul(4.8));
  const horizon = mix(vec3(0.28, 0.43, 0.56), vec3(0.48, 0.27, 0.16), dusk).mul(height.mul(-4).exp());
  const veil = uniform(0.1);
  const coverage = uniform(0.4);
  const layer = dir.xz.div(height.mul(height).add(0.014).sqrt()).mul(0.16);
  const cloudUV = layer.add(vec2(0.234, 0.78));
  const broad = texture(vapour, cloudUV).r;
  const fine = texture(vapour, layer.mul(2.86).add(vec2(0.4, 0.1))).r;
  const density = broad.mul(0.794).add(fine.mul(0.206)).add(coverage.mul(0.36));
  const opaque = ease(0.572, 0.783, density);
  const thin = ease(0.597, 0.772, fine.add(coverage.mul(0.212))).mul(0.34);
  const sheen = texture(vapour, cloudUV.add(sunRay.xz.mul(0.013)))
    .r.sub(broad)
    .mul(1.37);
  const scattering = alignment.max(0).pow(5).mul(0.68).add(1);
  const ice = vec3(1.37, 1.49, 1.65).mul(sheen.add(0.94).clamp(0.51, 1.53)).mul(scattering);
  const water = mix(ice, vec3(0.89, 0.58, 0.327), dusk.mul(0.71));
  const clearAir = air.add(horizon.mul(0.77)).add(vec3(1.17, 1.36, 1.58).mul(veil));
  const day = mix(clearAir, water, opaque.add(thin).min(1)).add(
    vec3(1, 0.72, 0.41).mul(glow).mul(opaque.mul(-0.944).add(1)),
  );
  const stars = vec3(0.015, 0.032, 0.071).mul(height.mul(-0.86).add(1));
  sky.material.colorNode = vec4(mix(day, stars, night), 1);
  sky.scale.setScalar(1450);
  sky.cloudSpeed.value = 0;
  sky.cloudScale.value = 0.00017;
  const hem = new T.HemisphereLight(0xe1efff, 0xd2b8a5, 1.52);
  const sun = new T.DirectionalLight(0xffedcf, 3);
  sun.castShadow = true;
  const shadow = sun.shadow;
  Object.assign(shadow.camera, { left: -109, right: 109, top: 109, bottom: -109, near: 1, far: 488 });
  shadow.camera.updateProjectionMatrix();
  shadow.mapSize.setScalar(3072);
  shadow.bias = -0.00021;
  shadow.normalBias = 0.075;
  shadow.radius = 1.55;
  shadow.autoUpdate = false;
  const nave = new T.PointLight(0xffdfb2, 76, 49, 1.92);
  nave.position.set(0, 12, -108);
  const front = new T.PointLight(0xffddae, 0, 88, 1.75);
  front.position.set(-7, 15, 30);
  const sanctuary = new T.PointLight(0xffebcd, 0, 7, 2);
  sanctuary.position.set(0, -1.68, -122.31);
  const ruins = new T.PointLight(0xffe7c6, 0, 10, 1.9);
  ruins.position.set(-1, -1.64, 12.78);
  scene.add(sky, hem, sun, sun.target, nave, front, sanctuary, ruins);
  const fog = new T.FogExp2(0xe7d9c5, 0.0028);
  scene.fog = fog;
  const { degToRad, smoothstep, lerp } = T.MathUtils;
  let haze = 1;
  let previous = '';
  const beam = new T.Vector3();
  let lastDay = '',
    lastTime = NaN,
    lastWeather = -1,
    lastInterior = false,
    lastBuried = false,
    shadowCentre = -70;
  function illuminate(p: T.Vector3, day: string, hour: number, weather: number) {
    const { x, y, z } = p;
    const inside =
      (inPlan(x, -z) &&
        y <
          (Math.hypot(x, z + 97.6) < 10
            ? 61
            : Math.abs(x) < 10 || -z > 77
              ? 46
              : Math.abs(x) < 19
                ? 36
                : 29)) ||
      (under(x, -z) && y < 0);
    const buried = under(x, -z) && y < -0.32;
    sky.position.copy(p);
    // A single 218 m shadow frustum cannot cover both the apse and the
    // far end of the piazza. Hysteresis keeps it fixed across the steps.
    const centre = z > 32 ? 80 : z < 10 ? -70 : shadowCentre;
    if (centre !== shadowCentre) {
      shadowCentre = centre;
      shadow.needsUpdate = true;
      lastTime = NaN;
    }
    if (
      day === lastDay &&
      hour === lastTime &&
      weather === lastWeather &&
      inside === lastInterior &&
      buried === lastBuried
    )
      return inside;
    lastDay = day;
    lastTime = hour;
    lastWeather = weather;
    lastInterior = inside;
    lastBuried = buried;
    const pos = getPosition(instant(day, hour), 45.4642, 9.1919);
    const alt = degToRad(pos.altitude),
      az = degToRad(pos.azimuth);
    beam.set(-Math.cos(az) * Math.cos(alt), Math.sin(alt), -Math.sin(az) * Math.cos(alt));
    const t = smoothstep(beam.y, -0.13, 0.158);
    const gold = 1 - smoothstep(beam.y, 0, 0.66);
    const cloud = [0.325, 0.614, 0.81, 0.67, 0.97, 0.31, 0.93][weather];
    const clear = [1, 0.8, 0.17, 0.38, 0.12, 0.84, 0.3][weather];
    sky.sunPosition.value.copy(beam);
    sky.rayleigh.value = 1.46;
    sky.mieCoefficient.value = 0.0034 + cloud * 0.005;
    sky.cloudCoverage.value = 0;
    coverage.value = cloud;
    veil.value = cloud * cloud * 0.64 + 0.038;
    sky.cloudDensity.value = 0;
    sun.target.position.set(0, 26, shadowCentre);
    sun.position.copy(sun.target.position).addScaledVector(beam, 228);
    sun.color.set(0xfff5e6).lerp(new T.Color(0xffa05d), gold ** 2);
    sun.intensity = t * clear * (3.17 - gold * 0.49);
    front.intensity = (1 - t) * 1150;
    hem.color.set(0xd7e6ff).lerp(new T.Color(0x869acd), 1 - t);
    sanctuary.intensity = buried ? 23 : 0;
    ruins.intensity = buried ? 48 : 0;
    sun.intensity *= buried ? 0 : 1;
    hem.intensity = inside
      ? (0.35 + t * 0.86) * (buried ? 0.237 : 0.209)
      : 0.35 + t * (1.35 + 1.29 * cloud);
    hem.groundColor.set(inside ? 0xd2b8a5 : 0xe8dcd4);
    fog.color
      .set(0xb5cada)
      .lerp(new T.Color(0xffdfbd), gold * 0.55)
      .lerp(new T.Color(0x19243d), 1 - t);
    fog.density = haze * (inside ? 0.0007 : weather === 3 ? 0.013 : weather === 4 ? 0.0075 : 0.00168);
    sunRay.value.copy(beam);
    flux.value = sun.intensity * 0.34;
    night.value = 1 - t;
    uniformIndoor.value = Number(inside);
    wet.value = Number(weather === 4 || weather === 5);
    const key = day + Math.floor(hour * 120) + '/' + weather;
    if (key !== previous) {
      shadow.needsUpdate = true;
      previous = key;
    }
    return inside;
  }
  return {
    illuminate,
    shadow,
    sun,
    setHaze(value: number) {
      if (haze !== value) {
        haze = value;
        lastWeather = -1;
      }
    },
  };
}
