import { MaterialLoader } from './textureDelivery.ts';
import * as T from 'three/webgpu';
import { attribute, float, mix, smoothstep, texture, uv, vec2, vec3 } from 'three/tsl';
import { piazzaShadow } from './piazzaShadow.ts';
import { route, stepAt } from './itinerary.ts';
import { streetWardrobe } from './streetCrowd.ts';
import { articulate, loadForms, visitorBody } from './visitorMesh.ts';

const { sin, cos, PI } = Math;
export function pose(
  mesh: T.SkinnedMesh,
  id: number,
  seconds: number,
  path: ReturnType<typeof route>,
  look: boolean,
) {
  const { x, z, heading, stride, observe, distance } = path;
  const scale = 0.931 + ((id * 13 + 7) % 17) * 0.008;
  const length = 1.208 + (id % 5) * 0.045;
  const cycle = distance / (length * scale) + id * 0.347;
  const swing = sin(2 * PI * cycle) * stride;
  const idle = seconds * 1.83 + id * 0.782;
  const breathe = sin(idle);
  const gaze = look ? observe : 0;
  const delta = Math.atan2(-x, -z) - heading;
  const turn = Math.atan2(sin(delta), cos(delta)) * gaze;
  const { bones } = mesh.skeleton;
  mesh.position.set(x, -0.908, z);
  mesh.rotation.y = heading + turn * 0.62;
  mesh.scale.setScalar(scale);
  const height = 0.924 - stride * (0.035 + 0.038 * cos(4 * PI * cycle));
  bones[0].position.set(swing * 0.021 + (1 - stride) * 0.009 * breathe, height, 0);
  bones[1].rotation.set(0.044 * stride + 0.007 * breathe, 0.092 * swing + turn * 0.135, 0.027 * swing);
  bones[2].rotation.set(
    -0.25 * gaze + 0.024 * breathe + 0.011 * sin(4 * PI * cycle),
    0.11 * sin(idle * 0.64) + turn * 0.245 - 0.07 * swing,
    0.021 * cos(idle),
  );
  const blink = (seconds + id * 1.176) % (3.83 + (id % 5) * 0.15);
  const patches = mesh.geometry.userData.eyes as [number, number, number][];
  if (patches?.length) {
    const coords = mesh.geometry.getAttribute('uv') as T.BufferAttribute;
    const glance = 0.026 * Math.tanh(8 * sin(idle * 0.84)) + 0.014 * sin(idle * 0.34) + 0.018 * turn;
    const watch = 0.039 * gaze + 0.009 * Math.tanh(6 * cos(idle * 0.82));
    for (const [index, u, v] of patches) coords.setXY(index, u - glance, v - watch);
    const first = patches[0][0];
    coords.clearUpdateRanges();
    coords.addUpdateRange(first * 2, 2 * (patches.at(-1)![0] + 1 - first));
    coords.needsUpdate = true;
  }
  bones[13].rotation.x = blink < 0.16 ? 0.49 * sin((PI * blink) / 0.16) : 0;
  bones[14].rotation.x = 0.009 + 0.007 * sin(idle * 0.67) + gaze * 0.03;
  bones[0].rotation.y = -0.065 * swing;
  bones[0].rotation.z = -0.024 * stride * cos(2 * PI * cycle);
  for (const side of [-1, 1]) {
    const leg = side < 0 ? 3 : 8;
    const foot = stepAt(
      cycle + (side < 0 ? 0 : 0.5),
      stride,
      length,
      height + side * 0.093 * sin(bones[0].rotation.z),
    );
    bones[leg].rotation.x = foot.hip;
    bones[leg + 1].rotation.x = foot.bend;
    bones[leg + 2].rotation.x = foot.ankle;
    const point = side === 1 && id % 3 === 0 ? gaze : 0;
    bones[leg + 3].rotation.set(
      0.048 + foot.forward * 0.97 - 1.42 * point + 0.029 * breathe,
      -point * 0.22,
      side * (0.071 + 0.026 * sin(idle * 0.51) + 0.028 * point),
    );
    bones[leg + 4].rotation.set(
      -0.18 - 0.04 * (id % 4) - Math.max(0, -foot.forward) * 0.63 - point * 0.42,
      side * 0.06,
      side * 0.028,
    );
    bones[leg + 2].rotation.y = 0.078 * side;
  }
}

function footShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#160d08a6');
  g.addColorStop(0.44, '#2117104f');
  g.addColorStop(1, '#21171000');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
}

export default async function visitors(scene: T.Scene) {
  const [forms, wardrobe, atlas] = await Promise.all([
    loadForms(),
    streetWardrobe(),
    new MaterialLoader().loadAsync('/visitors/complexions.webp'),
  ]);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  const material = new T.MeshStandardNodeMaterial({ side: T.DoubleSide });
  const response = attribute('response', 'vec4');
  const tint = attribute('color', 'vec3');
  const chart = uv().div(response.x.max(0.001));
  const scan = texture(atlas, chart).rgb;
  const detail = smoothstep(0.04, 0.96, response.x);
  const dermis = tint.mul(mix(vec3(1), scan.mul(vec3(0.975, 0.947, 0.903)), detail));
  const eye = uv().sub(vec2(0.5, 0.512)).mul(6.37);
  const radius = eye.length();
  const fibres = eye.x.mul(197).add(eye.y.mul(62)).sin().mul(0.16).add(0.83);
  const iris = vec3(0.098, 0.055, 0.034)
    .mul(fibres)
    .mul(smoothstep(0.3, 0.43, radius))
    .add(0.008);
  const tear = mix(iris, tint.mul(0.79), smoothstep(0.95, 1.055, radius))
    .mul(float(1).sub(smoothstep(0.09, 0.61, eye.y).mul(0.69)))
    .add(
      float(1)
        .sub(smoothstep(0.05, 0.147, eye.sub(vec2(-0.27, 0.26)).length()))
        .mul(0.85),
    );
  // Smooth out the weave when a thread becomes smaller than a pixel.
  const weave = uv().mul(vec2(1200, 1830));
  const cloth = weave.x
    .sin()
    .mul(weave.y.sin())
    .mul(0.115)
    .mul(float(1).sub(smoothstep(0.8, 3.1, weave.fwidth().length())))
    .mul(response.z)
    .add(1);
  material.colorNode = mix(dermis.mul(cloth), tear, response.y);
  material.roughnessNode = response.w;
  const contact = footShadow();
  const patch = new T.PlaneGeometry(0.88, 1.27).rotateX(-PI / 2);
  const distant = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.77,
    side: T.DoubleSide,
  });
  const portraits = new Map<number, T.BufferGeometry>();
  class Crowd extends T.Group {
    override updateMatrixWorld(force?: boolean) {
      if (this.visible) super.updateMatrixWorld(force);
    }
  }
  const crowd = new Crowd();
  const entrance = new T.Box3(new T.Vector3(-3.5, -1, -2), new T.Vector3(3.5, 9, 2));
  scene.add(crowd);
  const people: T.SkinnedMesh[] = [];
  const projections: (ReturnType<typeof piazzaShadow> | undefined)[] = [];
  let total = 0;
  const variant = (id: number) => (id + Math.floor(id / 48) * 17) % 48;
  const volume = new T.Frustum();
  const test = new T.Sphere(new T.Vector3(), 1.35);
  const projection = new T.Matrix4();
  let time = 0;
  let previous = false;
  function count(next: number) {
    total = next;
    while (people.length < total) {
      const id = people.length;
      const person = articulate(id, wardrobe[variant(id)], distant);

      person.visible = false;
      const shadow = new T.Mesh(patch, contact);
      shadow.position.y = 0.02;
      person.add(shadow);

      people.push(person);
      crowd.add(person);
    }
    people.forEach((person, id) => {
      if (id >= total) person.visible = false;
    });
    crowd.visible = total > 0;
  }
  // Solar time and pedestrian motion use independent clocks. Step once per
  // displayed frame, never during a tile of a still photograph.
  function advance(
    camera: T.PerspectiveCamera,
    dt: number,
    speed: number,
    look: boolean,
    wet: boolean,
    closeRange = 24,
  ) {
    if (total === 0) {
      previous = false;
      return false;
    }
    time += dt * speed;
    camera.updateMatrixWorld();
    volume.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      camera.coordinateSystem,
    );
    const eye = camera.position;
    const inNave = eye.z < -2 && eye.z > -126 && Math.abs(eye.x) < 17 && eye.y < 9;
    if (inNave && !volume.intersectsBox(entrance)) {
      const changed = crowd.visible;
      crowd.visible = false;
      previous = false;
      return changed;
    }
    crowd.visible = true;
    let any = false;
    people.forEach((person, id) => {
      if (id >= total) return;
      const path = route(id, time);
      test.center.set(path.x, 0, path.z);
      // The west door is the only opening onto the square at this height.
      if (inNave) {
        const t = eye.z / (eye.z - path.z);
        if (Math.abs(eye.x * (1 - t) + path.x * t) > 3.2 + 1.35 * t) {
          person.visible = false;
          return;
        }
      }
      const visible = volume.intersectsSphere(test);
      person.visible = visible || (wet && camera.position.z > 0);
      if (!person.visible) return;
      const distance = eye.distanceToSquared(test.center);
      const key = variant(id);
      const close = distance < (closeRange + (person.material === material ? 3 : 0)) ** 2;
      if (close && person.material !== material) {
        let portrait = portraits.get(key);
        if (!portrait) {
          portrait = visitorBody(key, forms[key % forms.length], material).geometry;
          portraits.set(key, portrait);
        }
        // Only the eyes move in UV space. Keep a private UV buffer per visitor.
        if (!person.userData.detail) {
          const unique = new T.BufferGeometry();
          unique.setIndex(portrait.index);
          for (const [name, attr] of Object.entries(portrait.attributes))
            unique.setAttribute(name, name === 'uv' ? attr.clone() : attr);
          unique.userData.eyes = portrait.userData.eyes;
          person.userData.detail = unique;
        }
        person.geometry = person.userData.detail;
        person.material = material;
      } else if (!close && person.material === material) {
        person.geometry = wardrobe[key];
        person.material = distant;
      }
      pose(person, id, time, path, look);
      const casts = visible && !wet && distance < 45 ** 2;
      if (casts) projections[id] ??= piazzaShadow(person);
      projections[id]?.(casts, time);
      any ||= visible;
    });
    const moving = (any || previous || wet) && speed > 0;
    previous = any;
    return moving;
  }
  return {
    count,
    advance,
    get seconds() {
      return time;
    },
  };
}
