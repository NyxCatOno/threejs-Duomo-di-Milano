import { TextureLoader } from 'three/webgpu';

import { manifest, textureBytes } from './textureBytes.ts';

const queued = new Set(Object.keys(manifest));
const images = new Map<string, Promise<Blob>>();
// Overlap the large image transfers with the smaller files and decoding.
// Use a small queue so map data and geometry can load at the same time.
export function prepareTextures() {
  const queue = [...queued].filter(
    (url) => !['/assets/lunette.png', '/assets/lunette-low.png', '/assets/meridian.webp'].includes(url),
  );
  async function prefetch() {
    while (queue.length) {
      const url = queue.shift()!;
      if (!queued.delete(url)) continue;
      const pending = textureBytes(url);
      images.set(url, pending);
      try {
        await pending;
      } catch {
        images.delete(url);
      }
    }
  }
  for (let i = 0; i < 5; i++) void prefetch();
}
export class MaterialLoader extends TextureLoader {
  override async loadAsync(url: string, onProgress?: (event: ProgressEvent) => void) {
    if (!manifest[url]) return super.loadAsync(url, onProgress);
    queued.delete(url);
    const pending = images.get(url) ?? textureBytes(url);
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

export async function loadImage(url: string) {
  const image = new Image();
  const src = URL.createObjectURL(await textureBytes(url));
  try {
    image.src = src;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(src);
  }
}
