import { TextureLoader } from 'three/webgpu';

type Manifest = Record<string, { bytes: number; urls: string[] }>;
declare const __MILANO_TEXTURES__: Manifest;
const manifest: Manifest = typeof __MILANO_TEXTURES__ === 'undefined' ? {} : __MILANO_TEXTURES__;
const queued = new Set(Object.keys(manifest));
const images = new Map<string, Promise<Blob>>();
async function part(url: string) {
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, {
        signal: AbortSignal.timeout(22000),
        cache: attempt ? 'reload' : 'default',
      });
      if (!r.ok) throw Error('HTTP ' + r.status);
      return await r.arrayBuffer();
    } catch (error) {
      last = error;
    }
  }
  throw Error('Texture part ' + url + ' · ' + String(last));
}
async function assemble(url: string) {
  const entry = manifest[url];
  const data = await Promise.all(entry.urls.map(part));
  const blob = new Blob(data, { type: url.endsWith('.png') ? 'image/png' : 'image/webp' });
  if (blob.size !== entry.bytes) throw Error('Incomplete texture ' + url);
  return blob;
}

// Overlap the large image transfers with the smaller files and decoding.
// Use a small queue so map data and geometry can load at the same time.
export function prepareTextures() {
  const queue = [...queued];
  async function prefetch() {
    while (queue.length) {
      const url = queue.shift()!;
      if (!queued.delete(url)) continue;
      const pending = assemble(url);
      images.set(url, pending);
      try {
        await pending;
      } catch {
        images.delete(url);
      }
    }
  }
  for (let i = 0; i < 2; i++) void prefetch();
}
export class MaterialLoader extends TextureLoader {
  override async loadAsync(url: string, onProgress?: (event: ProgressEvent) => void) {
    if (!manifest[url]) return super.loadAsync(url, onProgress);
    queued.delete(url);
    const pending = images.get(url) ?? assemble(url);
    images.set(url, pending);
    let src: string | undefined;
    try {
      src = URL.createObjectURL(await pending);
      return await super.loadAsync(src, onProgress);
    } finally {
      if (src) URL.revokeObjectURL(src);
      if (images.get(url) === pending) images.delete(url);
    }
  }
}
