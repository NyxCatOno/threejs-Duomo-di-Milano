import * as T from 'three/webgpu';
import { grid } from './masonry.ts';
import { visage } from './effigies.ts';
import type { loadForms } from './visitorMesh.ts';

export async function loadRosa() {
  const [sculpture, relief] = await Promise.all(
    ['/assets/rosa.bin', '/assets/rosa-frieze.bin'].map(async (url) => {
      const res = await fetch(url);
      if (!res.ok || !res.body) throw Error('Monument study unavailable');
      if (url.endsWith('/rosa.bin'))
        return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      return res.arrayBuffer();
    }),
  );
  return { sculpture, relief };
}
export function castRosa(
  data: Awaited<ReturnType<typeof loadRosa>>,
  forms: Awaited<ReturnType<typeof loadForms>>,
) {
  const { sculpture, relief } = data;
  let cursor = 0;
  const read = () => {
    const header = new DataView(sculpture, cursor, 8);
    const count = header.getUint32(0, true),
      n = header.getUint32(4, true);
    cursor += 8;
    const mesh = new T.BufferGeometry();
    const positions = Float32Array.from(new Int16Array(sculpture, cursor, count * 3), (v) => v / 5200);
    cursor += count * 6;
    mesh.setAttribute('position', new T.BufferAttribute(positions, 3));
    mesh.setIndex(new T.BufferAttribute(new Uint16Array(sculpture, cursor, n), 1));
    cursor += 2 * n;
    mesh.computeVertexNormals();
    return mesh;
  };
  const horse = read(),
    lion = read(),
    face = visage(forms[2], 22).rotateY(Math.PI);
  const samples = new Uint8Array(relief);
  const sides = Array.from({ length: 4 }, (_, i) => {
    const geo = grid(240, 72, (u, v) => {
      const depth = samples[i * 241 * 73 + Math.round((1 - v) * 72) * 241 + Math.round(u * 240)] / 255;
      return [(u - 0.5) * (i < 2 ? 7.48 : 4.54), v * 2.56, 0.438 * depth];
    });
    const uv = geo.getAttribute('uv');
    for (let j = 0; j < uv.count; j++) uv.setY(j, (3 - i + 0.006 + uv.getY(j) * 0.988) / 4);
    return geo;
  });
  return { horse, lion, face, sides };
}
export type Rosa = ReturnType<typeof castRosa>;
