import { MaterialLoader } from './textureDelivery.ts';
import { leafScale } from './carvings.ts';
import * as T from 'three/webgpu';
import { grid, type Palette, type Yard, repeat, sides, tau, cos, sin } from './masonry.ts';

export function openAngle(x: number, y: number, z: number) {
  // The doors follow the visitor's distance so exports, jump cuts and a walk agree.
  if (y > 6.45) return 0;
  return (1 - T.MathUtils.smoothstep(Math.hypot(x, z - 0.12), 2.87, 5.22)) * Math.PI * 0.481;
}
async function casting(name: string) {
  const loader = new MaterialLoader();
  const [color, height] = await Promise.all(
    ['webp', 'png'].map((ext) => loader.loadAsync('/assets/' + name + '.' + ext)),
  );
  color.colorSpace = T.SRGBColorSpace;
  color.anisotropy = 8;
  const canvas = document.createElement('canvas');
  const { width, height: h } = height.image;
  canvas.width = width;
  canvas.height = h;
  const context = canvas.getContext('2d')!;
  context.drawImage(height.image, 0, 0);
  const pixels = context.getImageData(0, 0, width, h).data;
  const surface = new T.MeshStandardMaterial({
    map: color,
    bumpMap: height,
    bumpScale: 0.019,
    metalness: 0.42,
    roughness: 0.56,
  });
  return (parent: T.Object3D, x: number, y: number, w: number, size: number, left = 0, right = 1) => {
    const lod = new T.LOD();
    lod.position.set(x, y, 0.117);
    for (const [resolution, range] of [
      [1, 0],
      [0.28, 19],
      [0.083, 46],
    ]) {
      const g = grid(
        Math.ceil((right - left) * width * resolution),
        Math.ceil(h * resolution),
        (u, v) => {
          const k =
            Math.round((left + u * (right - left)) * (width - 1)) +
            width * Math.round((1 - v) * (h - 1));
          return [(u - 0.5) * w, (v - 0.5) * size, (0.106 * pixels[4 * k]) / 255];
        },
      );
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i += 1) uv.setX(i, left + uv.getX(i) * (right - left));
      const mesh = new T.Mesh(g, surface);
      mesh.receiveShadow = true;
      lod.addLevel(mesh, range, 0.13);
    }
    parent.add(lod);
  };
}
export async function portal(scene: T.Scene, materials: Palette) {
  const [leaf, fan, lower] = await Promise.all(['cast', 'tympanum', 'predella'].map(casting));
  const iron = new T.MeshStandardMaterial({ color: 0x2c3d39, metalness: 0.54, roughness: 0.49 });
  const unit = new T.BoxGeometry();
  function block(
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material = iron,
  ) {
    const mesh = new T.Mesh(unit, m);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  const assembly = new T.Group();
  assembly.scale.set(...leafScale, 1);
  scene.add(assembly);
  const top = new T.Group();
  assembly.add(top);
  top.position.z = 0.12;
  block(top, 0, 7.52, 0, 5.26, 2.24, 0.23);
  fan(top, 0, 7.52, 5.23, 2.23);
  const hinges = [-1, 1].map((s) => {
    const door = new T.Group();
    door.position.set(s * 2.628, 0, 0.12);
    assembly.add(door);
    const x = -s * 1.31;
    block(door, x, 3.2, 0, 2.62, 6.39, 0.23);
    leaf(door, x, 4.44, 2.613, 3.92, s < 0 ? 0 : 0.5, s < 0 ? 0.5 : 1);
    lower(door, x, 1.24, 2.613, 2.478, s < 0 ? 0 : 0.5, s < 0 ? 0.5 : 1);
    // The reverse is undocumented.
    repeat(3, (i) => {
      const a = x + 0.868 * (i - 1);
      block(door, a, 3.18, -0.112, 0.757, 6.13, 0.087);
      block(door, a, 3.18, -0.149, 0.68, 6, 0.061, materials.lead);
    });
    for (const y of [0.06, 0.721, 6.35]) block(door, x, y, 0.189, 2.61, 0.066, 0.132);
    block(door, x - s * 1.179, 1.32, 0.271, 0.074, 0.64, 0.14, materials.bronze);
    return door;
  });
  return ({ x, y, z }: T.Vector3) => {
    const angle = openAngle(x, y, z);
    const dirty = hinges[0].rotation.y !== angle;
    hinges[0].rotation.y = angle;
    hinges[1].rotation.y = -angle;
    return dirty;
  };
}

// Four mouldings carried continuously round the shallow segmental hood.
// The frame has the same lateral scale as the bronze leaves. The offsets
// below are full-size coordinates estimated from the two views of the door.
export function hood(b: Yard) {
  const profile = [
    [
      [12.41, 1.36],
      [12.41, 2.42],
      [12.35, 2.5],
      [12.26, 2.5],
      [12.22, 2.41],
    ],
    [
      [12.22, 2.41],
      [12.19, 2.46],
      [12.11, 2.46],
      [12.07, 2.39],
      [12.02, 2.39],
    ],
    [
      [12.02, 2.39],
      [11.99, 2.33],
      [11.85, 2.33],
      [11.79, 2.38],
      [11.76, 2.42],
    ],
    [
      [11.76, 2.42],
      [11.7, 2.43],
      [11.65, 2.37],
      [11.65, 1.29],
      [11.92, 1.27],
    ],
  ];
  profile.forEach((section, k) => {
    const strip = grid(72, 4, (u, v) => {
      const t = 2 * u - 1;
      const [y, z] = section[Math.round(v * 4)];
      const drop = 1.78 * t * t * (0.924 + 0.076 * t * t);
      return [(3.64 * t) / leafScale[0], y - drop, z];
    });
    b.put(strip, k === 2 ? 'shade' : 'trim', [0, 0, 0]);
  });
}
export function jambs(b: Yard) {
  sides((s) => {
    const x = s * 3.66;
    b.box('stone', x, 4.229, 0.776, 0.914, 8.441, 0.708);
    b.box('shade', x, 4.249, 1.092, 0.637, 8.398, 0.36);
    for (const k of [-1, 1]) b.rod('trim', x + k * 0.321, 4.02, 1.314, 0.065, 7.98);
    b.box('shade', x, 8.209, 1.295, 0.793, 1.035, 0.36);
    for (const y of [0.745, 7.692, 8.724]) b.box('trim', x, y, 1.228, 0.894, 0.088, 0.54);
    repeat(6, (i) =>
      b.rod(
        'stone',
        x + (i - 2.5) * 0.098,
        7.799,
        1.458,
        0.087,
        0.573 - 0.065 * Math.abs(2.5 - i),
        1.86,
      ),
    );
    const scroll = grid(64, 8, (u, v) => {
      const a = u * tau * 1.71,
        r = 0.024 + 0.227 * u + 0.052 * sin(v * tau);
      return [s * (2.375 + r * cos(a)), 8.287 + r * sin(a), 2.019 + 0.078 * cos(v * tau)];
    });
    b.put(scroll, 'trim', [0, 0, 0]);
    b.ball('shade', s * 2.375, 8.287, 1.904, 0.264, 0.24, 0.122);
    repeat(5, (i) =>
      b.ball(
        'stone',
        s * (2.342 + 0.147 * cos((tau * i) / 5)),
        8.041 + 0.122 * sin((tau * i) / 5),
        1.919,
        0.089,
        0.109,
        0.146,
      ),
    );
    b.box('stone', s * 2.48, 8.36, 0.96, 0.4, 0.55, 1);
    for (const y of [8.811, 8.917, 9.041, 9.18]) {
      b.box('trim', s * 3.61, y, 1.73, 1.22, 0.1, 1.3);
    }
    b.box('stone', s * 3.61, 9.64, 1.63, 0.87, 0.91, 1.41);
    repeat(7, (i) =>
      b.bar(
        'trim',
        [s * 3.61 + (i - 3) * 0.124, 9.17, 2.36],
        [s * 3.61 + (i - 3) * 0.124, 10.14, 2.58],
        0.066,
      ),
    );
  });
  repeat(39, (i) => b.box('stone', (i - 19) * 0.174, 9.147, 1.723, 0.092, 0.119, 0.251));
  repeat(44, (i) => {
    const t = (i - 21.5) / 22;
    const y = 11.889 - 1.78 * t * t * (0.924 + 0.076 * t * t);
    b.hoop('trim', (3.64 * t) / leafScale[0], y, 2.377, 0.05, 0.031, 12);
  });
}

// Each field has its own UV domain. Sloping soffits face down as well as out,
// so the undersides remain visible while crossing the threshold.
export function archivolt(b: Yard) {
  function panel(
    slot: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth = 0,
    drop = 0,
    side = 0,
  ) {
    const g = grid(48, 8, (u, v) => {
      const dx = (u - 0.5) * w;
      const fall = drop * ((x + dx) / 3.64) ** 2;
      const bevel = Math.sin(v * Math.PI) * Math.sin(u * Math.PI);
      return [
        x + dx * (slot === 12 ? 0.65 + 0.35 * v : 1) + side * (0.5 - v) * 0.043,
        y + (v - 0.5) * h - fall,
        z + (v - 0.5) * depth + bevel * (slot === 12 ? 0.148 : 0.034),
      ];
    });
    const uv = g.getAttribute('uv');
    repeat(uv.count, (i) =>
      uv.setXY(
        i,
        ((slot % 4) + 0.007 + uv.getX(i) * 0.986) / 4,
        (3 - Math.floor(slot / 4) + 0.013 + uv.getY(i) * 0.974) / 4,
      ),
    );
    b.put(g, 'soffit', [0, 0, 0]);
  }
  // Entablature beneath the two standing figures.
  panel(0, 0, 15.226, 1.742, 2.09, 0.04, 0.869);
  panel(11, 0, 15.329, 2.309, 3.725, 0.219);
  for (const y of [15.251, 15.486]) b.box('trim', 0, y, 2.284, 8.1, 0.057, 0.138);
  repeat(63, (i) => b.box('stone', (i - 31) * 0.124, 15.172, 2.168, 0.076, 0.156, 0.272));
  // Segmental arch, two carved intrados fields and a beaded reveal.
  panel(12, 0, 11.178, 2.636, 1.069, 1.181, 0.302);
  sides((k) => {
    b.hoop('stone', k * 0.438, 11.329, 2.558, 0.153, 0.076, 20);
    repeat(6, (i) =>
      b.bar(
        'stone',
        [k * (0.262 + 0.049 * i), 11.441, 2.476],
        [k * (0.087 + 0.053 * i), 10.734 + 0.046 * i, 2.372],
        0.058,
        8,
        0.48,
      ),
    );
  });
  panel(6, 0, 12.083, 2.512, 7.217, 0.264, 0.024, 1.767);
  panel(15, 0, 11.606, 1.684, 5.13, 0.024, 0.219, 1.712);
  panel(8, 0, 11.369, 1.723, 3.707, 0.174, 0.029, 1.139);
  // Deep, shadowed reveal from the bronze transom to the outer architrave.
  b.box('dark', 0, 8.656, 1.032, 4.336, 0.039, 1.584);
  b.box('shade', 0, 8.481, 1.653, 4.408, 0.191, 0.635);
  b.box('dark', 0, 8.321, 1.118, 4.351, 0.039, 1.559);
  for (const z of [0.519, 0.762, 1.394]) b.box('wood', 0, 8.264, z, 4.364, 0.059, 0.076);
  repeat(33, (i) => b.box('bronze', (i - 16) * 0.13, 8.264, 0.914, 0.089, 0.078, 0.224));
  panel(5, 0, 8.388, 1.982, 4.255, 0.091, 0.164);
  for (const [y, z] of [
    [8.404, 1.883],
    [8.456, 1.917],
    [8.609, 1.939],
  ])
    b.box('trim', 0, y, z, 4.533, 0.051, 0.131);
  panel(5, 0, 8.671, 2.021, 4.452, 0.141);
  panel(7, 0, 8.938, 2.034, 4.665, 0.142);
  for (const y of [8.542, 8.761, 9.071, 9.187]) b.box('trim', 0, y, 1.633, 4.984, 0.066, 0.529);
  sides((s) => {
    const left = s < 0;
    panel(left ? 1 : 2, s * 1.311, 11.601, 2.074, 1.443, 0.021, 0.637, 1.707);
    panel(left ? 3 : 4, s * 2.956, 9.571, 2.573, 0.527, 0.828, 0.162, 0, s);
    panel(left ? 9 : 10, s * 2.067, 10.198, 1.943, 0.163, 1.566, 0.036, 0, s);
    panel(left ? 13 : 14, s * 3.004, 10.127, 2.392, 0.964, 0.119, 0.285);
    for (const y of [9.014, 9.113, 9.225, 10.072, 10.177, 10.289]) {
      const projection = y > 10 ? 2.342 : 2.138;
      b.box('trim', s * 2.965, y, projection, 1.064, 0.065, 0.517);
    }
    for (const a of [2.164, 2.244, 2.32]) {
      b.rod('trim', s * a, 10.122, 1.922, 0.052, 1.613, 1, 10);
      b.box('trim', s * (a - 0.16), 9.334, 1.914, 0.51, 0.066, 0.253);
    }
    b.box('stone', s * 2.532, 8.745, 1.542, 0.688, 0.179, 0.564);
    b.box('trim', s * 2.597, 8.581, 1.494, 0.477, 0.15, 0.555);
    repeat(3, (i) => {
      b.rod('trim', s * (2.223 + i * 0.109), 4.16, 1.529, 0.041, 8.203, 1, 10);
      b.box('trim', s * 2.328, 8.334 + i * 0.102, 1.518, 0.432, 0.049, 0.219);
    });
    repeat(47, (i) => b.rod('trim', s * 2.292, 0.641 + 0.158 * i, 1.576, 0.038, 0.093, 1.079, 7));
  });
}
