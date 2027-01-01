// Adapted from the local Atlantis project, NyxCatOno (2026). See public/visitors/LICENSE.txt.
import * as THREE from 'three/webgpu';
import { Figure } from './peopleMesh.js';
import { beardStyle } from './identity.js';
import lips from './lips.js';
import coiffure from './coiffure.js';
const armNormals = new WeakMap();
const sources = [0, 1, 2, 1, 3, 1];
export function skin(g, style, part, mirror = 0) {
  const { points, order } = part;
  const { type } = style;
  const delta = part.blends?.[Math.floor(style.seed / (style.passenger ? 3 : 6)) % 8];
  const occlusion = part.shadows?.get(style.seed + (style.passenger ? 48 : 0));
  const patch = sources[type];
  // 臉頸共用同一膚色。底圖校色改到片段取樣時處理，混合面不再插值兩種色域。
  const pigment = style.skin.clone();
  const first = g.positions.length / 3;
  const shift = mirror > 0 ? 5 : 0;
  // 六種手模沒有烘焙遮蔽。原始 XYZ 同尺度，直接讀取未鏡射的網格法線。
  let handNormals = armNormals.get(part);
  if (mirror && !handNormals) {
    const mesh = new THREE.BufferGeometry();
    const data = new THREE.InterleavedBuffer(points, 10);
    mesh.setAttribute('position', new THREE.InterleavedBufferAttribute(data, 3, 0));
    mesh.setIndex(new THREE.BufferAttribute(order, 1));
    mesh.computeVertexNormals();
    handNormals = mesh.getAttribute('normal');
    armNormals.set(part, handNormals);
  }
  for (let i = 0; i < points.length; i += 10) {
    let x = (points[i] / 25000 - 0.5) * (mirror || 1);
    let y = points[i + 1] / 25000 - 0.5;
    let depth = points[i + 2] / 25000 - 0.5;
    if (delta) {
      const j = (i / 10) * 3;
      x += delta[j] * 0.0002;
      y += delta[j + 1] * 0.0002;
      depth += delta[j + 2] * 0.0002;
    }

    let handShade = mirror ? 1 - 0.49 * THREE.MathUtils.smoothstep(y, 0.823, 0.862) : 1;
    if (mirror && y < 0.865) {
      const { smoothstep } = THREE.MathUtils;
      const { cos, sin } = Math;
      const lateral = x * mirror;
      // 原掃描的掌軸朝大腿傾斜。先沿各指近端關節內收，再將整掌繞腕轉回垂掛姿勢。
      const little = 1 - smoothstep(depth, -0.043, 0.026);
      const joint = 0.714 + little * 0.009;
      const along = joint - y;
      const fold = smoothstep(along, -0.018, 0.022);
      // 指尖逐漸向掌心收攏，小指比食指多彎一些。
      const tip = smoothstep(along, 0.014, 0.041);
      const curl = fold * (0.27 + little * 0.22 + 0.05 * sin(style.seed + mirror)) + 0.13 * tip;
      const center = 0.147 - 0.009 * little;
      const offset = lateral - center;
      const dx = center + offset * cos(curl) - along * sin(curl) - 0.193;
      const dy = joint - offset * sin(curl) - along * cos(curl) - 0.865;
      const wrist = 0.44 * (1 - smoothstep(y, 0.806, 0.865));
      // 拇指位於食指前方，略向掌面靠攏。其餘四指收窄指縫，掌側指摺保留柔和陰影。
      const thumb =
        smoothstep(depth, 0.032, 0.067) * smoothstep(y, 0.734, 0.75) * (1 - smoothstep(y, 0.77, 0.815));
      const nx = handNormals.getX(i / 10);
      const ny = handNormals.getY(i / 10);
      const nz = handNormals.getZ(i / 10);
      const palm = smoothstep(-nx, -0.2, 0.86);
      const down = -nx * sin(wrist - curl) - ny * cos(wrist - curl);
      // 指間相對的兩側最暗，四指外緣與指尖保留環境光。
      const between = 1 - smoothstep(depth * Math.sign(nz), 0.018, 0.037);
      const web = smoothstep(along, -0.041, -0.019) * (1 - 0.55 * tip);
      const crease = 1 - smoothstep(Math.abs(along), 0.001, 0.008);
      handShade *= 0.95 - 0.23 * palm - 0.22 * Math.max(0, down);
      handShade *= 1 - 0.5 * web * between * nz * nz - 0.19 * crease * palm - 0.08 * thumb;
      x = mirror * (0.193 + dx * cos(wrist) - dy * sin(wrist) + 0.008 * thumb);
      y = 0.865 + dx * sin(wrist) + dy * cos(wrist);
      depth -= 0.006 * thumb + 0.11 * fold * depth;
    }
    const neck = !mirror ? THREE.MathUtils.smoothstep(y, 1.457, 1.516) : 1;
    const z = depth * (0.64 + 0.36 * neck);
    const bone = [points[i + 3] + shift, points[i + 4] + shift, points[i + 5] / 65535];
    // 匯入的閉眼權重最遠延伸到眉上約一公分。讓瞼緣保留完整行程，
    // 沿上眼皮摺線逐漸解除牽引，眉弓留給表情肌控制。
    if (!mirror && bone[1] === 13) {
      const outer = THREE.MathUtils.smoothstep(Math.abs(x), 0.034, 0.049);
      bone[2] *= 1 - THREE.MathUtils.smoothstep(y + outer * 0.0015, 1.6322, 1.6405);
    }
    // 較寬的兩種眼窩在外眼角仍有細縫，將上瞼末端的皮膚一併帶下。
    if (!mirror && (type === 0 || type === 4) && y > 1.625 && y < 1.6365 && z > 0.084) {
      const { smoothstep } = THREE.MathUtils;
      const lateral = Math.abs(x) - 0.02961;
      const pull =
        0.68 *
        smoothstep(lateral, 0.007, 0.011) *
        (1 - smoothstep(lateral, 0.0128, 0.0158)) *
        smoothstep(y, 1.625, 1.62605) *
        (1 - smoothstep(y, 1.6295, 1.6355));
      if (pull > bone[2]) {
        bone[1] = 13;
        bone[2] = pull;
      }
    }
    const u = points[i + 7] / 32765 - 1;
    const v = points[i + 8] / 32765 - 1;
    const face = !mirror && u >= 0;
    const cover = occlusion ? occlusion[i / 10] / 255 : 0;
    const k = (points[i + 6] / 40000) * (1 - 0.749 * cover) * handShade;
    const texU = face ? (Math.min(0.9999, u) + patch) * 0.25 : 0;
    g.vertex(
      x * (0.59 + 0.41 * neck),
      y,
      z,
      face ? pigment : style.skin,
      bone,
      k,
      texU,
      face ? v : 0,
      face ? 3 : 4,
    );
  }
  for (let j = 0; j < order.length; j += 3) {
    // 半身裁切時殘留的對側腋下碎面不能隨手臂移動。
    if (
      mirror &&
      (points[order[j] * 10] < 12500 ||
        points[order[j + 1] * 10] < 12500 ||
        points[order[j + 2] * 10] < 12500)
    )
      continue;
    // Milan's long sleeves cover the forearms through the shoulder.
    // Keep the hands and a short overlap under the animated cuffs.
    if (
      mirror &&
      points[order[j] * 10 + 1] > 35125 &&
      points[order[j + 1] * 10 + 1] > 35125 &&
      points[order[j + 2] * 10 + 1] > 35125
    )
      continue;
    const a = order[j] + first;
    const b1 = order[j + 1] + first;
    const c = order[j + 2] + first;
    g.indices.push(a, mirror < 0 ? c : b1, mirror < 0 ? b1 : c);
  }
}

export function portrait(form, seed, hair, tone) {
  const g = new Figure(true);
  const type = seed % 6;
  const style = {
    seed,
    type,
    female: seed % 2 === 1,
    hair: new THREE.Color(hair),
    skin: new THREE.Color(tone),
  };
  style.hair.surface = 2;
  g.beard = beardStyle(style);
  const shape = { face: form.head, eye: form.eyes, top: form.hairline };
  skin(g, style, shape.face);
  lips(g, shape.face);
  coiffure(g, style, shape);
  for (const side of [-1, 1]) skin(g, style, form.arm, side);
  return g;
}
