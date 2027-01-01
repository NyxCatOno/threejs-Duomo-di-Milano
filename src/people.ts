import { MaterialLoader } from './textureDelivery.ts';
import * as T from 'three/webgpu';
import { visitorSurface } from './visitorSurface.ts';
import portraitCache from './portraitCache.ts';
import { pose } from './visitorPose.ts';
import { piazzaShadow } from './piazzaShadow.ts';
import { route } from './itinerary.ts';
import { streetWardrobe } from './streetCrowd.ts';
import { articulate, loadForms } from './visitorMesh.ts';

export { pose };
const { PI } = Math;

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
  const material = visitorSurface(atlas);
  const contact = footShadow();
  const patch = new T.PlaneGeometry(0.88, 1.27).rotateX(-PI / 2);
  const distant = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.77,
    side: T.DoubleSide,
  });
  const portraits = portraitCache(forms);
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
    portraits.begin();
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
    // A long lens can fill the frame with a visitor beyond the walking range.
    const zoom = Math.min(2.4, Math.max(1, camera.projectionMatrix.elements[5] / 4.8));
    let changed = false;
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
      const close = distance < (closeRange * zoom + (person.material === material ? 3 : 0)) ** 2;
      const warm = distance < (closeRange * zoom + 7) ** 2;
      const detail = warm ? portraits.get(key, distance, close) : undefined;
      const next = close && detail ? detail : wardrobe[key];
      if (person.geometry !== next) {
        person.geometry = next;
        person.material = next === detail ? material : distant;
        changed = true;
      }
      pose(person, id, time, path, look);
      const casts = visible && !wet && distance < 45 ** 2;
      if (casts) projections[id] ??= piazzaShadow(person);
      projections[id]?.(casts, time);
      any ||= visible;
    });
    portraits.end();
    const moving = (any || previous || wet) && speed > 0;
    previous = any;
    return changed || moving;
  }
  return {
    count,
    advance,
    get seconds() {
      return time;
    },
  };
}
