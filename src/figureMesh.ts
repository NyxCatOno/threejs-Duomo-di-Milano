import * as T from 'three/webgpu';
import { MeshoptDecoder } from 'meshoptimizer/decoder';

// One quantized position stream and one index stream, both little-endian.
export async function decodeFigure(bytes: ArrayBuffer) {
  await MeshoptDecoder.ready;
  const [count, length, size, n] = new Uint32Array(bytes, 0, 4);
  if (
    count > 65535 ||
    length > 600000 ||
    length % 3 ||
    ![42, 142].includes(n) ||
    size + 16 >= bytes.byteLength
  )
    throw Error('Invalid statue mesh');
  const data = new Int16Array(count * 4);
  const index = new Uint16Array(length);
  MeshoptDecoder.decodeVertexBuffer(
    new Uint8Array(data.buffer),
    count,
    8,
    new Uint8Array(bytes, 16, size),
  );
  MeshoptDecoder.decodeIndexBuffer(
    new Uint8Array(index.buffer),
    length,
    2,
    new Uint8Array(bytes, 16 + size),
  );
  const xyz = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1)
    for (let j = 0; j < 3; j += 1) xyz[i * 3 + j] = data[i * 4 + j] / 32767;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(xyz, 3));
  g.setIndex(new T.BufferAttribute(index, 1));
  g.computeVertexNormals();
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const lengthScale = 1 / (max.y - min.y);
  g.translate(0, -min.y, 0);
  g.scale(lengthScale, lengthScale, lengthScale);
  return g;
}
