import * as T from 'three/webgpu';

export async function streetWardrobe() {
  const response = await fetch('/visitors/street.bin');
  if (!response.ok || !response.body) throw Error('Street wardrobe unavailable');
  const bytes = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer();
  return decodeWardrobe(bytes);
}

export function decodeWardrobe(bytes: ArrayBuffer) {
  const data = new DataView(bytes);
  let cursor = 0;
  function take(n: number) {
    const offset = cursor;
    cursor += n;
    return offset;
  }
  return Array.from({ length: 48 }, () => {
    const n = data.getUint32(take(4), true);
    const indices = data.getUint32(take(4), true);
    const geo = new T.BufferGeometry();
    const triangles = new Uint16Array(indices);
    for (let i = 0; i < indices; i++) triangles[i] = data.getUint16(take(2), true);
    geo.setIndex(new T.BufferAttribute(triangles, 1));
    const coords = new Float32Array(n * 3);
    for (let i = 0; i < coords.length; i++) coords[i] = data.getInt16(take(2), true) / 15000;
    geo.setAttribute('position', new T.BufferAttribute(coords, 3));
    geo.setAttribute(
      'skinIndex',
      new T.Uint16BufferAttribute(new Uint8Array(bytes, take(n * 4), n * 4), 4),
    );
    const weights = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const from = take(4);
      let sum = 0;
      for (let j = 0; j < 4; j++) sum += data.getUint8(from + j);
      for (let j = 0; j < 4; j++) weights[i * 4 + j] = data.getUint8(from + j) / Math.max(1, sum);
    }
    geo.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
    geo.setAttribute(
      'color',
      new T.BufferAttribute(new Uint8Array(bytes, take(n * 3), n * 3), 3, true),
    );
    geo.computeVertexNormals();
    return geo;
  });
}
