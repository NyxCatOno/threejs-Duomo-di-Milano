// Adapted from Atlantis src/faceSurface.js, NyxCatOno (2026). See public/visitors/LICENSE.txt.
import * as T from 'three/webgpu';

// 中點沿兩端切平面形成的三次曲線偏移。邊只作一次，讓相鄰的三角面
// 共用位置、UV 和骨重。眼瞼縫、口腔內緣、圖集邊界與衣物保持原樣。
function formEdges(source: T.BufferGeometry, ids: T.TypedArray, length: number) {
  const { position, normal, features, skinIndex } = source.attributes;

  const edges = new Map<number, number>();
  const halves = new Int32Array(length);
  const pairs: number[] = [];
  const stride = position.count;
  for (let i = 0; i < length; i += 1) {
    const a = ids[i];
    const b = ids[i % 3 === 2 ? i - 2 : i + 1];
    if (features.getX(a) !== 3 || features.getX(b) !== 3) continue;
    if (position.getZ(a) < 0.023 || position.getZ(b) < 0.023) continue;
    if (skinIndex.getX(a) !== 2 || skinIndex.getX(b) !== 2) continue;
    const leftBone = skinIndex.getY(a);
    const rightBone = skinIndex.getY(b);
    // 下頜交界兩端各受頭骨與另一根骨頭影響。中點同時保留頸部與下顎，
    // 讓開口時的下巴輪廓也能細分。其餘跨骨骼的邊仍保留原狀。
    if (leftBone !== rightBone) {
      if (position.getY(a) > 1.562 || position.getY(b) > 1.562) continue;
      if (!(leftBone === 14 && rightBone === 1) && !(leftBone === 1 && rightBone === 14)) continue;
    }
    const prev = edges.get(b * stride + a);
    if (prev === undefined) {
      edges.set(a * stride + b, i);
      continue;
    }
    const dx = position.getX(b) - position.getX(a);
    const dy = position.getY(b) - position.getY(a);
    const dz = position.getZ(b) - position.getZ(a);
    const chord = dx * dx + dy * dy + dz * dz;
    if (chord < 0.0021 ** 2 || chord > 0.022 ** 2) continue;
    const alignment =
      normal.getX(a) * normal.getX(b) +
      normal.getY(a) * normal.getY(b) +
      normal.getZ(a) * normal.getZ(b);
    if (alignment < 0.49) continue;
    const id = stride + pairs.length / 2;
    halves[prev] = id;
    halves[i] = id;
    pairs.push(a, b);
  }
  return { halves, pairs };
}

function tessellate(
  ids: T.TypedArray,
  length: number,
  halves: Int32Array,
  count: number,
  added: number,
) {
  // 每條切開的共用邊在兩側各多一個三角面，直接配置最終索引。
  const Index = count >= 65535 ? Uint32Array : Uint16Array;
  const indices = new Index(ids.length + added * 6);
  let offset = 0;
  const triangle = (a: number, b: number, c: number) => {
    indices[offset] = a;
    indices[offset + 1] = b;
    indices[offset + 2] = c;
    offset += 3;
  };
  for (let i = 0; i < length; i += 3) {
    const ab = halves[i];
    const bc = halves[i + 1];
    const ca = halves[i + 2];
    const a = ids[i];
    const b = ids[i + 1];
    const c = ids[i + 2];
    if (ab && bc && ca) {
      triangle(a, ab, ca);
      triangle(ab, b, bc);
      triangle(ca, bc, c);
      triangle(ab, bc, ca);
    } else if (!ab && !bc && !ca) {
      triangle(a, b, c);
    } else {
      // 循環重排為第一條邊已切、最後一條未切，保持繞序。
      let k = 2;
      if (ab && !ca) k = 0;
      else if (bc && !ab) k = 1;
      const j = i + k;
      const next = i + ((k + 1) % 3);
      const last = ids[i + ((k + 2) % 3)];
      triangle(ids[j], halves[j], last);
      if (halves[next]) {
        triangle(halves[j], ids[next], halves[next]);
        triangle(halves[j], halves[next], last);
      } else {
        triangle(halves[j], ids[next], last);
      }
    }
  }
  indices.set(ids.subarray(length), offset);
  return new T.BufferAttribute(indices, 1);
}

function interpolate(source: T.BufferGeometry, pairs: number[]) {
  const refined = new T.BufferGeometry();
  const first = source.attributes.position.count;
  for (const [name, original] of Object.entries(source.attributes)) {
    if (!(original instanceof T.BufferAttribute))
      throw new Error('Expected separate visitor attributes');
    const { itemSize, array, normalized } = original;
    const size = (first + pairs.length / 2) * itemSize;
    const ArrayType = array.constructor as T.TypedArrayConstructor;
    const attribute =
      original instanceof T.Float16BufferAttribute
        ? new T.Float16BufferAttribute(size, itemSize, normalized)
        : new T.BufferAttribute(new ArrayType(size), itemSize, normalized);
    attribute.array.set(array);
    attribute.name = original.name;
    attribute.setUsage(original.usage);
    attribute.gpuType = original.gpuType;
    for (let j = 0; j < pairs.length; j += 2) {
      const a = pairs[j];
      const b = pairs[j + 1];
      const q = first + j / 2;
      if (name === 'skinIndex') {
        attribute.copyAt(q, original, a);
      } else {
        for (let k = 0; k < itemSize; k += 1) {
          const left = original.getComponent(a, k);
          const right = original.getComponent(b, k);
          attribute.setComponent(q, k, (left + right) * 0.5);
        }
      }
    }
    refined.setAttribute(name, attribute);
  }
  const { position, normal, skinIndex, skinWeight } = refined.attributes;
  const edge = new T.Vector3();
  const left = new T.Vector3();
  const right = new T.Vector3();
  const point = new T.Vector3();
  for (let j = 0; j < pairs.length; j += 2) {
    const a = pairs[j];
    const b = pairs[j + 1];
    const q = first + j / 2;
    const jointA = skinIndex.getY(a);
    const jointB = skinIndex.getY(b);
    if (jointA !== jointB) {
      // 米蘭使用浮點權重。兩側各貢獻一半，頭骨承接餘下的權重。
      const jaw = skinWeight.getY(jointA === 14 ? a : b) * 0.5;
      const neck = skinWeight.getY(jointA === 1 ? a : b) * 0.5;
      skinIndex.setXYZW(q, 2, 14, 1, 0);
      skinWeight.setXYZW(q, 1 - jaw - neck, jaw, neck, 0);
    }
    left.fromBufferAttribute(normal, a);
    right.fromBufferAttribute(normal, b);
    edge.fromBufferAttribute(position, b).sub(point.fromBufferAttribute(position, a));
    const curve = 0.125 * T.MathUtils.smoothstep(left.dot(right), 0.49, 0.88);
    point
      .addScaledVector(edge, 0.5)
      .addScaledVector(left, -curve * left.dot(edge))
      .addScaledVector(right, curve * right.dot(edge));
    position.setXYZ(q, point.x, point.y, point.z);
    left.add(right).normalize();
    normal.setXYZ(q, left.x, left.y, left.z);
  }
  Object.assign(refined.userData, source.userData);
  return refined;
}

// 分割後沿表面法線鬆開下巴折角。只處理鄰面圍成完整一圈的頂點，
// 避免拉開圖集接縫或影響唇緣。每個造型進入近拍快取時只計算一次。
function softenJaw(geometry: T.BufferGeometry, ids: T.TypedArray, length: number) {
  const { position, normal, features } = geometry.attributes;

  const ring = new Map<number, { balance: number; shift: number; count: number; weight: number }>();
  for (let i = 0; i < length; i += 1) {
    const a = ids[i];
    const y = position.getY(a);
    if (y < 1.495 || y > 1.558 || features.getX(a) !== 3) continue;
    const z = position.getZ(a);
    if (z < 0.04) continue;
    const x = position.getX(a);
    const side = T.MathUtils.smoothstep(Math.abs(x), 0.023, 0.048);
    const falloff = 1 - T.MathUtils.smoothstep(y, 1.532 + 0.012 * side, 1.544 + 0.014 * side);
    if (!falloff) continue;
    const b = ids[i % 3 === 2 ? i - 2 : i + 1];
    const c = ids[i % 3 === 0 ? i + 2 : i - 1];
    let node = ring.get(a);
    if (!node) {
      const weight = falloff * T.MathUtils.smoothstep(z, 0.04, 0.067);
      node = { balance: 0, shift: 0, count: 0, weight };
      ring.set(a, node);
    }
    node.balance += b - c;
    node.count += 1;
    node.shift +=
      (position.getX(b) - x) * normal.getX(a) +
      (position.getY(b) - y) * normal.getY(a) +
      (position.getZ(b) - z) * normal.getZ(a);
  }
  ring.forEach(({ balance, shift, count, weight }, id) => {
    if (balance || count < 4) return;
    const amount = T.MathUtils.clamp((0.74 * shift) / count, -0.00058, 0.00058) * weight;
    position.setXYZ(
      id,
      position.getX(id) + amount * normal.getX(id),
      position.getY(id) + amount * normal.getY(id),
      position.getZ(id) + amount * normal.getZ(id),
    );
  });
}

// 髮際的底層網格沿經度排列，額頭一側約每四毫米一點。近拍時只將
// 最前幾排的高低突變沿髮根平滑。散髮、髮帶與後髻維持原來的輪廓。
function softenRoots(geometry: T.BufferGeometry, source: T.BufferGeometry) {
  const { position, features, uv } = source.attributes;
  const target = geometry.attributes.position;
  const { smoothstep } = T.MathUtils;
  for (let i = 2; i < position.count - 2; i += 1) {
    if (features.getX(i) !== 2) continue;
    const row = uv.getY(i);
    if (row <= 0 || row >= 0.16 || row !== uv.getY(i - 2) || row !== uv.getY(i + 2)) continue;
    const z = position.getZ(i);
    if (z < 0.008) continue;
    const weight = smoothstep(z, 0.008, 0.054) * (1 - smoothstep(row, 0.068, 0.16));
    for (let k = 0; k < 3; k += 1) {
      const a = position.getComponent(i - 2, k) + position.getComponent(i + 2, k);
      const b = position.getComponent(i - 1, k) + position.getComponent(i + 1, k);
      const center = position.getComponent(i, k);
      const offset = (a + 4 * b - 10 * center) / 16;
      target.setComponent(i, k, center + weight * T.MathUtils.clamp(offset, -0.0016, 0.0016));
    }
  }
}

export function refineVisitor(source: T.BufferGeometry): T.BufferGeometry {
  const { index, userData } = source;
  const length: unknown = userData.faceLength;
  if (
    !index ||
    typeof length !== 'number' ||
    !Number.isInteger(length) ||
    length <= 0 ||
    length % 3 !== 0 ||
    length > index.count
  ) {
    throw new Error('Expected indexed visitor head triangles');
  }
  const { halves, pairs } = formEdges(source, index.array, length);
  const refined = interpolate(source, pairs);
  const triangles = tessellate(
    index.array,
    length,
    halves,
    refined.attributes.position.count,
    pairs.length / 2,
  );
  refined.setIndex(triangles);
  softenJaw(refined, triangles.array, length + triangles.count - index.count);
  softenRoots(refined, source);
  return refined;
}
