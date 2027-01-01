import { prepareTextures, loadImage } from './textureDelivery.ts';
import { loadRosa, castRosa } from './rosa.ts';
import { bartolomeo } from './bartolomeo.ts';
import { medeghino } from './medeghino.ts';
import { sacristies } from './vestry.ts';
import { sundial } from './meridian.ts';
import { capitalHeads } from './stonePortrait.ts';
import { loadForms } from './visitorMesh.ts';
import { effigies } from './effigies.ts';
import { visibility } from './visibility.ts';
import * as T from 'three/webgpu';
import {
  pass,
  uniform,
  vec4,
  screenUV,
  depthToViewZ,
  vec2,
  float,
  mix,
  reflector,
  positionWorld,
  smoothstep,
  normalWorld,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { rooftop } from './rooftop.ts';
import { carvedFields } from './carvings.ts';
import { portal } from './portal.ts';
import { portalTile } from './stream.ts';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { lights } from './light.ts';
import { Yard } from './masonry.ts';
import { materials, flux, sunRay } from './materials.ts';
import { west } from './west.ts';
import { exterior } from './exterior.ts';
import { focusCapitals } from './niches.ts';
import { interior, pierLights } from './interior.ts';
import sculpture from './sculpture.ts';
import { piazza, factoryClock } from './piazza.ts';
import { levels } from './levels.ts';

export async function createEngine(
  canvas: HTMLCanvasElement,
  progress: (stage: number) => void = () => {},
) {
  const renderer = new T.WebGPURenderer({
    canvas,
    antialias: true,
    forceWebGL: location.search.includes('gl=1'),
    powerPreference: 'high-performance',
  });
  await renderer.init();
  progress(1);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, innerWidth / innerHeight, 0.12, 2000);
  prepareTextures();
  const lighting = lights(scene);
  const [palette, img, map, sun, forms, indices, rosa, plaque] = await Promise.all([
    materials(),
    loadImage('/assets/lunette-low.png'),
    fetch('/milano.json').then((r) => r.json()),
    lighting,
    loadForms(),
    fetch('/visitors/capital-indices.json').then((r) => r.json() as Promise<number[][]>),
    loadRosa(),
    loadImage('/assets/meridian.webp'),
  ]);
  const temp = document.createElement('canvas');
  temp.width = img.width;
  temp.height = img.height;
  const ctx = temp.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  progress(2);
  const b = new Yard(palette, scene);
  west(b, ctx.getImageData(0, 0, img.width, img.height).data);
  exterior(b);
  b.heads = capitalHeads(forms, indices);
  interior(b);
  levels(b);
  sculpture(b);
  piazza(b, map.buildings, castRosa(rosa, forms));
  effigies(b, forms);
  sacristies(b);
  medeghino(b);
  bartolomeo(b);
  pierLights(b);
  b.flush();
  progress(3);
  const facadeClock = factoryClock(scene);
  const dial = sundial(scene, plaque);
  let revision = 0;
  const invalidate = () => {
    revision += 1;
  };
  scene.addEventListener('childadded', invalidate);
  scene.addEventListener('childremoved', invalidate);
  const [swing, statues] = await Promise.all([
    portal(scene, palette),
    rooftop(scene, palette, invalidate),
    carvedFields(scene),
  ]);
  progress(4);
  const pipe = new T.RenderPipeline(renderer);
  const main = pass(scene, camera);
  const rgb = main.getTextureNode();
  const depth = main.getTextureNode('depth');
  const ambient = ao(depth, null as unknown as T.Node, camera);
  ambient.resolutionScale = 0.6;
  ambient.radius.value = 1.33;
  ambient.thickness.value = 1.36;
  ambient.samples.value = 12;
  const ambientResult = ambient.getTextureNode().sample(screenUV).r;
  const balance = uniform(new T.Vector3(1, 1, 1));
  const halo = bloom(rgb, 0.063, 0.32, 1.2);
  const occlusion = uniform(1.7);
  const bloomGain = uniform(1);
  // Close portraits carry baked soft shadows. Metre-scale GTAO would
  // otherwise turn each subpixel hair or eyelash into a black speck.
  const baked = rgb.a.sub(1).clamp();
  const output = vec4(
    rgb.rgb
      .mul(mix(ambientResult.pow(occlusion), float(1), baked))
      .add(halo.rgb.mul(bloomGain))
      .mul(balance),
    1,
  );
  let reflected = true;
  function finish(aoStrength: number, glow: number, mirror: boolean) {
    occlusion.value = (1.7 * aoStrength) / 100;
    bloomGain.value = glow / 100;
    reflected = mirror;
    invalidate();
  }
  const focus = uniform(25),
    range = uniform(5),
    bokeh = uniform(0.5);
  const automatic = uniform(0);
  const central = depthToViewZ(
    depth.sample(vec2(0.5, 0.5)).r,
    float(camera.near),
    float(camera.far),
    camera,
  )
    .negate()
    .clamp(0.18, 800);
  const lens = dof(output, main.getViewZNode(), mix(focus, central, automatic), range, bokeh);
  pipe.outputNode = output;
  const objects = scene.children.filter((o) => o instanceof T.InstancedMesh) as T.InstancedMesh[];
  // Reuse the floor texture only for identical static passes. Moving the
  // camera, tiled capture, weather, changing lights or adding detail refresh it.
  let reflectingFloor = false;
  let floorKey = '';
  const reflections = (kind: 'paving' | 'floor', height: number) => {
    const original = palette[kind] as T.MeshStandardNodeMaterial;
    const mirror = reflector({ resolutionScale: 0.42, bounces: false, generateMipmaps: true });
    if (kind === 'floor') {
      const floor = mirror.reflector;
      const update = floor.updateBefore.bind(floor);
      const view = new T.Matrix4(),
        projection = new T.Matrix4();
      let previous = '';
      floor.updateBefore = (frame) => {
        const key = floorKey;
        const primary = frame.camera === camera;
        if (!primary) return update(frame);
        if (
          key &&
          key === previous &&
          floor.hasOutput &&
          !floor.forceUpdate &&
          view.equals(camera.matrixWorld) &&
          projection.equals(camera.projectionMatrix)
        )
          return;
        // Keep the full streetscape during the reflected pass, including
        // grazing rays through the threshold and beneath the west doors.
        reflectingFloor = true;
        let result;
        try {
          result = update(frame);
        } finally {
          reflectingFloor = false;
        }
        if (floor.hasOutput) {
          previous = key;
          view.copy(camera.matrixWorld);
          projection.copy(camera.projectionMatrix);
        } else previous = '';
        return result;
      };
    }
    mirror.target.position.y = height;
    mirror.target.rotation.x = -Math.PI / 2;
    scene.add(mirror.target);
    const composite = original.clone();
    const pools = positionWorld.x
      .mul(0.39)
      .sin()
      .add(positionWorld.z.mul(0.57).cos())
      .add(positionWorld.x.mul(2.4).sin().mul(0.25));
    const intensity =
      kind === 'paving' ? smoothstep(-0.82, 0.87, pools).mul(0.32).add(0.052) : float(0.118);
    const glaze = mirror
      .level(float(kind === 'paving' ? 1.8 : 2.55))
      .rgb.mul(intensity)
      .mul(normalWorld.y.max(0));
    composite.emissiveNode = original.emissiveNode
      ? (original.emissiveNode as T.Node<'vec3'>).add(glaze)
      : glaze;
    const receivers = objects.filter((o) => o.material === original);
    return (enabled: boolean) => {
      receivers.forEach((o) => {
        o.material = enabled ? composite : original;
      });
    };
  };
  const plazaMirror = reflections('paving', -0.9);
  const naveMirror = reflections('floor', 0);
  const stream = portalTile(
    scene,
    palette,
    objects.find((o) => o.userData.zone === 'relief')!,
  );
  const logicalSize = new T.Vector2();
  function resize(w = innerWidth, h = innerHeight, ratio = 1) {
    invalidate();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.getSize(logicalSize);
    if (logicalSize.x !== w || logicalSize.y !== h || renderer.getPixelRatio() !== ratio) {
      renderer.setDrawingBufferSize(w, h, ratio);
    }
  }
  resize();
  const focusCarvings = focusCapitals(objects, forms);
  const options = new URLSearchParams(location.search);
  const cull = options.get('culling') !== '0';
  const diagnosing = options.has('qa');
  const sectionCulling = options.get('allDetails') !== '1';
  // Controlled visual comparisons can alternate both paths within the
  // same GPU context at the same camera and simulation instant.
  let allowPartial = true;
  const compareSun = diagnosing && options.has('pair') && options.has('compareSun');
  if (diagnosing && options.has('pair')) {
    canvas.addEventListener('compare-ranges', (event) => {
      allowPartial = (event as CustomEvent<boolean>).detail;
      invalidate();
    });
  }
  const gate = cull
    ? visibility(
        objects,
        camera.position,
        options.get('streetPass') !== '1',
        () => reflectingFloor,
        sectionCulling,
      )
    : undefined;
  // Keep the city, doorway, structural masonry and stained glass in the
  // interior passes. Ornamental roof geometry remains in the shadow pass.
  sun.shadow.camera.layers.enable(1);
  const exteriorDetail = scene.children.filter((o) => {
    const zone = o.userData.zone || '';
    // The roof stair opening gives a sightline to the north pinnacles.
    if (zone === 'spire-north' || zone === 'flyer-north' || zone === 'parapet-north') return false;
    return (
      zone === 'portrait' ||
      zone.startsWith('spire-') ||
      zone.startsWith('parapet-') ||
      zone.startsWith('flyer-') ||
      o.name.includes(' · G')
    );
  });
  // Only dynamic range and room filters can change these static batches.
  // Keep the sculpture stream in charge of its own visibility.
  const upstairs = new Set(['city', 'tiburio', 'transept', 'portrait']);
  const ranges = objects
    .filter(
      ({ userData: { zone, detail } }) =>
        zone !== 'relief' && (detail || zone === 'basement' || upstairs.has(zone)),
    )
    .map((mesh) => ({
      mesh,
      bounds: mesh.userData.detail ? mesh.boundingSphere! : undefined,
      above: upstairs.has(mesh.userData.zone),
      below: mesh.userData.zone === 'basement',
    }));
  let hidden = false;
  function draw(day: string, time: number, weather: number, exposure = 0, limit = 150) {
    const inside = sun.illuminate(camera.position, day, time, weather);
    dial(sunRay.value, flux.value);
    facadeClock(time);
    renderer.toneMappingExposure = (inside ? 1.13 : 0.905) * 2 ** exposure;
    plazaMirror(reflected && !inside && camera.position.y > -0.8 && (weather === 4 || weather === 5));
    naveMirror(reflected && inside && camera.position.y > 0.05 && camera.position.y < 25);
    if (swing(camera.position)) sun.shadow.needsUpdate = true;
    stream(camera.position, limit);
    statues(camera.position, limit);
    focusCarvings(camera.position);
    const { x, y, z } = camera.position;
    // Hold the light fixed for pixel comparisons, but exercise the shadow draw.
    if (compareSun) sun.shadow.needsUpdate = true;
    const interiorView = cull && inside && y > 0 && y < 24 && z < -3 && z > -141 && Math.abs(x) < 25;
    const refresh = interiorView && sun.shadow.needsUpdate;
    const enclosed = interiorView && !refresh;
    floorKey =
      enclosed && limit !== 500 && weather !== 4 && weather !== 6
        ? [revision, day, time, weather, exposure, limit, canvas.width, canvas.height].join('|')
        : '';
    gate?.(enclosed, allowPartial, refresh);
    if (hidden !== enclosed) {
      hidden = enclosed;
      for (const mesh of exteriorDetail) mesh.layers.set(enclosed ? 1 : 0);
    }
    const sealed = y < -0.34 && Math.abs(x) < 9.7 && ((z > -12.3 && z < 22) || (z < -100 && z > -136));
    for (const { mesh, bounds, above, below } of ranges) {
      const far =
        bounds && bounds.center.distanceToSquared(camera.position) > (limit + bounds.radius) ** 2;
      mesh.visible = !(sealed && above) && !far && !(below && y > 10);
    }
    const triangles = renderer.info.render.triangles;
    const calls = renderer.info.render.drawCalls;
    pipe.render();
    if (diagnosing) {
      canvas.dataset.triangles = String(renderer.info.render.triangles - triangles);
      canvas.dataset.calls = String(renderer.info.render.drawCalls - calls);
    }
  }
  function optics(
    active: boolean,
    distance: number,
    fstop: number,
    mm: number,
    kelvin: number,
    auto = false,
  ) {
    automatic.value = Number(auto);
    focus.value = distance;
    range.value = Math.max(0.2, (distance * fstop * 3) / mm);
    bokeh.value = ((mm / 85) * 2) / fstop;
    balance.value.set(1 + (kelvin - 5500) / 13000, 1, 1 - (kelvin - 5500) / 11300);
    const node = active ? lens : output;
    if (pipe.outputNode !== node) {
      pipe.outputNode = node;
      pipe.needsUpdate = true;
    }
  }
  return {
    scene,
    camera,
    renderer,
    draw,
    resize,
    optics,
    finish,
    sun,
    objects,
    invalidate,
    get revision() {
      return revision;
    },
  };
}
