import * as T from 'three/webgpu';

// A height field is sampled exclusively through .r. Store exactly one
// unsigned byte per texel, including the same effective vertical orientation
// as the default HTMLImageElement upload. No resampling or quantisation.
export function heights(data: Uint8ClampedArray, width: number, height: number) {
  if (data.length !== width * height * 4) throw Error('Unexpected RGBA height field size');
  const red = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const row = (height - y - 1) * width;
    for (let x = 0; x < width; x += 1) red[row + x] = data[(y * width + x) * 4];
  }
  return red;
}
export function asHeight(source: T.Texture) {
  if (!(source.image instanceof HTMLImageElement)) throw Error('Expected an image height field');
  const { width, height } = source.image;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source.image, 0, 0);
  const red = heights(ctx.getImageData(0, 0, width, height).data, width, height);
  canvas.width = 0;
  canvas.height = 0;
  const texture = new T.DataTexture(red, width, height, T.RedFormat, T.UnsignedByteType);
  texture.generateMipmaps = source.generateMipmaps;
  texture.minFilter = source.minFilter;
  texture.magFilter = source.magFilter;
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.anisotropy = source.anisotropy;
  texture.needsUpdate = true;
  source.dispose();
  return texture;
}
