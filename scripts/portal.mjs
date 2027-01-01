import sharp from 'sharp';
// CC0 photograph by Julian Lupyan. Pixel measurements refer to a 542 px wide proof.
// Height derived from filtered luminance is a modelling hypothesis, not survey data.
const door = await sharp('references/Door.jpg').greyscale().raw().toBuffer({ resolveWithObject: true });
// The lower panels by Kiril Simeonovski and adaptations of those panels use CC BY-SA 3.0.
const gate = await sharp('references/Gate.jpg').greyscale().raw().toBuffer({ resolveWithObject: true });
const write = 'public/assets/';
async function study(name, width, height, top, bottom) {
  const lower = name === 'predella';
  const { data, info } = lower ? gate : door;
  const ref = lower ? 556 : 542;
  const raw = { width, height, channels: 1 };
  const pixel = Buffer.alloc(width * height);
  for (let j = 0; j < height; j += 1) {
    const f = j / (height - 1);
    const v = (f * (top[1] - top[0])) / ((bottom[1] - bottom[0]) * (1 - f) + (top[1] - top[0]) * f);
    const [l, r, y] = top.map((p, k) => p * (1 - v) + bottom[k] * v);
    for (let i = 0; i < width; i += 1) {
      const x = l + ((r - l) * i) / (width - 1);
      const n =
        data[Math.floor((y * info.width) / ref) * info.width + Math.floor((x * info.width) / ref)];
      pixel[j * width + i] = Math.min(255, Math.max(0, lower ? (n - 12) * 1.78 : (n - 4) * 2.31));
    }
  }
  const smooth = await sharp(pixel, { raw }).blur(3.9).greyscale().raw().toBuffer();
  const spread = await sharp(pixel, { raw }).blur(17).greyscale().raw().toBuffer();
  const rgb = Buffer.alloc(width * height * 3);
  for (let k = 0; k < pixel.length; k += 1) {
    const tone = pixel[k];
    const mix = 0.18 * tone + 0.62 * smooth[k] + 0.2 * spread[k];
    pixel[k] = Math.round(mix);
    const t = tone / 255;
    const base = [28 + 98 * t, 33 + 131 * t, 33 + 121 * t];
    base.forEach((channel, c) => {
      rgb[k * 3 + c] = channel;
    });
  }
  await sharp(rgb, { raw: { width, height, channels: 3 } })
    .webp({ quality: 94 })
    .toFile(write + name + '.webp');
  const heightMap = sharp(pixel, { raw });
  await heightMap
    .resize(512, null)
    .png()
    .toFile(write + name + '.png');
}

await study('tympanum', 1536, 704, [149, 396, 399], [130, 415, 531]);
await study('predella', 1408, 778, [122, 434, 486], [116, 439, 657]);
await study('cast', 2048, 1568, [129, 415, 532], [89, 454, 818]);
