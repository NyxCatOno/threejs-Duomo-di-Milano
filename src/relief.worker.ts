// Relief samples belong to a single tile. Release the decoded bitmap before returning.
self.onmessage = async ({ data }: { data: string }) => {
  try {
    const response = await fetch(data);
    if (!response.ok) throw new Error(String(response.status));
    const image = await createImageBitmap(await response.blob());
    const { width, height } = image;
    const canvas = new OffscreenCanvas(width, height);
    const c = canvas.getContext('2d')!;
    c.drawImage(image, 0, 0);
    image.close();
    const pixels = c.getImageData(0, 0, width, height).data;
    const vertices = new Float32Array(width * height * 3);
    for (let j = 0; j < height; j += 1)
      for (let i = 0; i < width; i += 1) {
        const k = j * width + i;
        vertices[k * 3] = (i / (width - 1) - 0.5) * 4.84;
        vertices[k * 3 + 1] = (1 - j / (height - 1)) * 2.1;
        vertices[k * 3 + 2] = (pixels[4 * k] / 255) * 0.147;
      }
    self.postMessage({ width, height, vertices }, { transfer: [vertices.buffer] });
  } catch {
    self.postMessage(null);
  }
};
