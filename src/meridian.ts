import * as T from 'three/webgpu';

// ARASS-Brera, Caratteristiche dello strumento, slides 72–73. X is south,
// positive Z west. The gallery offset is estimated, not a survey point.
export const aperture = new T.Vector3(26.88, 23.82, -2.59);
export const diameter = 0.0252;
export const northX = -28.21;
export const registers = [
  24.18, 16.04, 11.25, 9.63, 11.25, 16.04, 24.18, 36.51, 52.43, 61.53, 52.43, 36.51,
];

// Intersect the ray through the pinhole with the floor, folding the winter
// end onto the north wall. Use the angular radius of the solar disc.
export function solarImage(ray: T.Vector3) {
  if (ray.y <= 0 || ray.x <= 0) return undefined;
  const floorDistance = aperture.y / ray.y;
  const wallDistance = (aperture.x - northX) / ray.x;
  const vertical = floorDistance > wallDistance;
  const travel = Math.min(floorDistance, wallDistance);
  const centre = aperture.clone().addScaledVector(ray, -travel);
  if (Math.abs(centre.z - aperture.z) > 1.12 || centre.y > 3.04) return undefined;
  const radius = Math.tan(T.MathUtils.degToRad(0.2666)) * travel + diameter / 2;
  const major = radius / (vertical ? ray.x : ray.y);
  return { centre, vertical, radius, major };
}

function plaqueStrip(wall: boolean, data: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = wall ? 3072 : 8192;
  canvas.height = wall ? 768 : 240;
  const c = canvas.getContext('2d')!;
  const span = aperture.x - northX;
  c.fillStyle = '#dccbbe';
  c.fillRect(0, 0, canvas.width, 240);
  // The two signs for the same declination are on opposite edges.
  registers.forEach((value, i) => {
    if (wall || i === 9) return;
    const x = canvas.width * (1 - value / span);
    const y = i > 3 && i < 9 ? 181 : 59;
    c.fillStyle = '#e8e3d9';
    c.fillRect(x - 13, y - 48, 26, 96);
    c.strokeStyle = '#534737';
    c.lineWidth = 1.3;
    c.strokeRect(x - 13, y - 48, 26, 96);
    if (i === 3 || i === 4) {
      c.drawImage(data, i === 3 ? 768 : 896, 512, 128, 128, x - 13, y - 48, 26, 96);
      return;
    }
    c.save();
    c.translate(x, y);
    c.scale(1, 3.7);
    c.font = '21px "Apple Symbols", "DejaVu Sans", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#27201b';
    c.fillText(String.fromCodePoint(0x2648 + i, 0xfe0e), 0, 0);
    c.restore();
  });
  for (let i = 0; i < canvas.width; i += 126) {
    c.fillStyle = '#867364';
    c.fillRect(i, 0, 0.65, 240);
  }
  if (wall) {
    // Rotating the plate onto +X puts the left edge of this texture on top.
    c.save();
    c.translate(0, 768);
    c.rotate(-Math.PI / 2);
    for (let i = 1; i < 4; i++) c.drawImage(data, 768, 0, 256, 512, 0, i * 768, 768, 768);
    c.drawImage(data, 0, 0, 768, 768, 0, 0, 768, 768);
    c.restore();
  } else {
    for (const y of [0, 232]) {
      c.fillStyle = '#262326';
      c.fillRect(0, y, canvas.width, 8);
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 16;
  return map;
}

export function sundial(scene: T.Scene, data: HTMLImageElement) {
  const brass = new T.MeshStandardMaterial({
    color: 0xeac573,
    metalness: 0.57,
    roughness: 0.35,
    emissive: 0x301c07,
  });
  for (const wall of [false, true]) {
    const w = wall ? 2.862 : aperture.x - northX;
    const x = wall ? northX : (aperture.x + northX) / 2;
    const y = wall ? w / 2 : 0;
    const artwork = plaqueStrip(wall, data);
    const surface = new T.MeshStandardMaterial({
      map: artwork,
      roughness: 0.31,
      emissiveMap: artwork,
      emissive: 0xffefde,
      emissiveIntensity: wall ? 0.34 : 0.18,
    });
    const plate = new T.Mesh(new T.PlaneGeometry(w, wall ? 0.716 : 0.44), surface);
    plate.rotateX(-Math.PI / 2);
    if (wall) plate.rotateY(Math.PI / 2);
    plate.position.set(x + (wall ? 0.004 : 0), y + (wall ? 0 : 0.004), aperture.z);
    plate.receiveShadow = true;
    const strip = new T.Mesh(new T.BoxGeometry(w, 0.014, 0.009), brass);
    strip.position.z = 0.006;
    plate.add(strip);
    scene.add(plate);
  }
  const rim = new T.Mesh(new T.RingGeometry(diameter / 2, 0.18, 32), brass);
  rim.position.copy(aperture);
  rim.rotation.x = Math.PI / 2;
  scene.add(rim);
  const sheet = document.createElement('canvas');
  sheet.width = 256;
  sheet.height = 256;
  const c = sheet.getContext('2d')!;
  const halo = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  halo.addColorStop(0, '#fffffe');
  halo.addColorStop(0.63, '#fffbe9');
  halo.addColorStop(0.73, '#ffe49b2a');
  halo.addColorStop(1, '#ffc57600');
  c.fillStyle = halo;
  c.fillRect(0, 0, 256, 256);
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(sheet),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const spot = new T.Mesh(new T.PlaneGeometry(1, 1), material);
  scene.add(spot);
  const last = new T.Vector3();
  let prior = -1;
  return (direction: T.Vector3, energy: number) => {
    if (last.equals(direction) && prior === energy) return;
    last.copy(direction);
    prior = energy;
    const sun = solarImage(direction);
    spot.visible = Boolean(sun) && energy > 0.2;
    if (!sun || !spot.visible) return;
    const { centre, vertical, radius, major } = sun;
    spot.position.copy(centre);
    spot.rotation.set(-Math.PI / 2, vertical ? Math.PI / 2 : 0, 0);
    if (vertical) spot.position.x += 0.018;
    else spot.position.y += 0.018;
    spot.scale.set(major * 2.94, radius * 2.94, 1);
    const edge = Math.abs(centre.z - aperture.z);
    material.color
      .setRGB(4.7, 4.45, 3.73)
      .multiplyScalar(energy * (1 - T.MathUtils.smoothstep(edge, 0.34, 1.12)));
  };
}
