// Frontal niche studies, measured on 900-pixel proofs from Julian Lupyan (CC0).
// Sample each quadrilateral separately to correct local perspective and illumination.
import sharp from 'sharp';
import fs from 'node:fs/promises';
const guides = [
  ['Columns', [251, 40], [293, 43], [246, 158], [287, 160]],
  ['Columns', [297, 50], [326, 62], [293, 162], [323, 174]],
  ['Columns', [216, 54], [247, 41], [205, 173], [243, 160]],
  ['Columns', [506, 161], [545, 155], [504, 273], [544, 259]],
  ['Columns', [550, 155], [595, 157], [549, 258], [594, 259]],
  ['Columns', [366, 295], [393, 291], [366, 390], [394, 387]],
  ['Columns', [395, 291], [424, 293], [398, 386], [423, 388]],
  ['Chancel', [647, 10], [687, 10], [647, 96], [681, 92]],
  // Remaining guides use a 720-pixel proof. Keep rectified left and right fields separate.
  ...[
    ['Chancel', [161, 19], [183, 15], [181, 71], [157, 76]],
    ['Chancel', [184, 17], [209, 20], [207, 74], [182, 71]],
    ['Chancel', [210, 22], [227, 33], [222, 83], [208, 75]],
    ['Chancel', [501, 28], [518, 17], [521, 73], [504, 83]],
    ['Chancel', [550, 22], [566, 26], [572, 77], [551, 71]],
    ['Chancel', [78, 116], [93, 115], [90, 170], [70, 173]],
    ['Chancel', [95, 115], [111, 123], [105, 176], [92, 171]],
    ['Left', [607, 16], [660, 3], [660, 145], [611, 151]],
    ['Left', [563, 35], [596, 14], [595, 142], [564, 150]],
    ['Left', [518, 308], [547, 294], [547, 427], [517, 439]],
    ['nave', [133, 11], [151, 7], [145, 66], [118, 69]],
    ['nave', [154, 7], [178, 12], [168, 71], [146, 65]],
    ['nave', [181, 15], [198, 21], [187, 81], [172, 72]],
    ['nave', [523, 17], [541, 11], [549, 73], [532, 84]],
    ['nave', [543, 13], [568, 1], [577, 66], [551, 72]],
    ['nave', [571, 9], [589, 12], [599, 69], [578, 65]],
  ].map(([name, tl, tr, br, bl]) => [
    name,
    ...[tl, tr, bl, br].map((pair) => pair.map((v) => v * 1.25)),
  ]),
];
const width = 192;
const height = 512;
const atlasWidth = width * 4;
const atlasHeight = (height * guides.length) / 4;
const pixels = Buffer.alloc(atlasWidth * atlasHeight * 3);
const depth = Buffer.alloc(atlasWidth * atlasHeight);
const sources = new Map();
for (const [name] of guides)
  if (!sources.has(name)) {
    const image = await sharp('references/' + name + '.jpg')
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    sources.set(name, image);
  }
const lerp = (a, b, t) => a + (b - a) * t;
const clip = (t) => Math.max(0, Math.min(255, Math.round(t)));
for (const [id, [name, tl, tr, bl, br]] of guides.entries()) {
  const { data, info } = sources.get(name);
  const raw = Buffer.alloc(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1),
        v = y / (height - 1);
      const [sx, sy] = tl.map(
        (a, i) => (lerp(lerp(a, tr[i], u), lerp(bl[i], br[i], u), v) * info.width) / 900,
      );
      const k = (Math.floor(sy) * info.width + Math.floor(sx)) * 3;
      raw[y * width + x] = clip(0.29 * data[k] + 0.59 * data[k + 1] + 0.12 * data[k + 2]);
    }
  }
  const blur = async (r) =>
    sharp(raw, { raw: { width, height, channels: 1 } })
      .blur(r)
      .greyscale()
      .raw()
      .toBuffer();
  const [lighting, form, fine] = await Promise.all([blur(38), blur(6), blur(1.2)]);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const j = y * width + x;
      const k = (y + Math.floor(id / 4) * height) * atlasWidth + x + (id % 4) * width;
      const luminance = (fine[j] + 8) / (lighting[j] + 19);
      const value = clip(24 + 125 * luminance + 0.36 * (raw[j] - fine[j]));
      pixels[3 * k] = value;
      pixels[3 * k + 1] = clip(value * 0.907);
      pixels[3 * k + 2] = clip(value * 0.756);
      depth[k] = clip(70 + 102 * ((form[j] + 4) / (lighting[j] + 21)) + 0.23 * (fine[j] - form[j]));
    }
  }
}
await sharp(pixels, { raw: { width: atlasWidth, height: atlasHeight, channels: 3 } })
  .webp({ quality: 96 })
  .toFile('public/assets/niches.webp');
await sharp(depth, { raw: { width: atlasWidth, height: atlasHeight, channels: 1 } })
  .greyscale()
  .png()
  .toFile('public/assets/niches.png');
await fs.writeFile(
  'research/architecture/niches.json',
  JSON.stringify(
    { proofWidth: 900, order: 'top left, top right, bottom left, bottom right', guides },
    null,
    2,
  ) + '\n',
);
