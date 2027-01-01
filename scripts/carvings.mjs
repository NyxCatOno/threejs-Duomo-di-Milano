// Rectify individual carved fields into a square atlas. Proof widths, localised
// corners and copyright information are documented in research/survey.md.
import sharp from 'sharp';

const size = 1536;
const panels = [];
const samples = [];
async function source(file, proof) {
  const { data, info } = await sharp('references/' + file + '.jpg')
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const scale = info.width / proof;
  return async (rect, top, base, kind) => {
    const [left, y, width, height] = rect;
    const gray = Buffer.alloc(width * height);
    for (let row = 0; row < height; row += 1) {
      const t = row / (height - 1);
      const [x0, x1, v] = top.map((value, i) => value + t * (base[i] - value));
      for (let i = 0; i < width; i += 1) {
        const x = (x0 + ((x1 - x0) * i) / (width - 1)) * scale;
        gray[row * width + i] = data[Math.floor(v * scale) * info.width + Math.floor(x)];
      }
    }
    const raw = { width, height, channels: 1 };
    const order = Uint8Array.from(gray).sort();
    const low = order[Math.floor(order.length * 0.03)];
    const range = Math.max(30, order[Math.floor(order.length * 0.97)] - low);
    const blur = (radius) => sharp(gray, { raw }).blur(radius).greyscale().raw().toBuffer();
    const small = await blur(1.35);
    const wide = await blur(7);
    const rgb = Buffer.alloc(width * height * 3);
    for (let i = 0; i < gray.length; i += 1) {
      const u = (i % width) / width;
      const v = Math.floor(i / width) / height;
      const t = (gray[i] - low) / range;
      const surface = (small[i] * 0.54 + wide[i] * 0.46 - low) / range;
      const edge = Math.min(1, Math.min(u, v, 1 - u, 1 - v) * 14);
      const bulge = Math.max(0, 1 - 5.2 * (u - 0.5) ** 2 - 6.4 * (v - 0.5) ** 2);
      const mask = kind === 'lion' ? 0.61 * Math.sqrt(bulge) + 0.39 * surface : surface;
      const k = Math.max(0, Math.min(1, 0.69 * t + 0.31 * surface));
      gray[i] = Math.round(255 * edge * Math.max(0, Math.min(1, mask)));
      rgb[i * 3] = 99 + 144 * k;
      rgb[i * 3 + 1] = 82 + 149 * k;
      rgb[i * 3 + 2] = 71 + 151 * k;
    }
    panels.push({ input: rgb, raw: { width, height, channels: 3 }, left, top: y });
    samples.push({ input: gray, raw, left, top: y });
  };
}
const side = await source('facade', 1240);
const lower = [
  [
    [108, 185, 808],
    [103, 180, 830],
  ],
  [
    [302, 378, 804],
    [300, 376, 826],
  ],
  [
    [865, 941, 801],
    [867, 943, 824],
  ],
  [
    [1053, 1127, 801],
    [1058, 1132, 824],
  ],
];
const upper = [
  [
    [175, 203, 594],
    [173, 201, 611],
  ],
  [
    [352, 377, 592],
    [351, 376, 608],
  ],
  [
    [862, 888, 591],
    [863, 889, 608],
  ],
  [
    [1035, 1062, 592],
    [1038, 1065, 609],
  ],
];
for (const [i, box] of lower.entries()) await side([i * 384 + 4, 4, 376, 134], ...box);
for (const [i, box] of upper.entries()) await side([i * 256 + 4, 150, 248, 170], ...box);

const pediment = await source('W83929557', 720);
for (const [i, x] of [108, 202, 464, 557].entries()) {
  await pediment([i * 256 + 4, 332, 248, 278], [x, x + 53, 67], [x + 1, x + 54, 121], 'lion');
}
const frame = await source('W124726369', 435);
await frame([4, 622, 144, 910], [79, 98, 275], [79, 98, 538]);
await frame([160, 622, 144, 910], [337, 356, 275], [337, 356, 538]);
await frame([1040, 156, 234, 354], [77, 101, 225], [77, 101, 259], 'lion');
await frame([1290, 156, 234, 354], [334, 358, 225], [334, 358, 259], 'lion');
const tympanum = await source('W137647363', 435);
await tympanum([320, 628, 1200, 586], [141, 294, 158], [141, 294, 230]);
const empty = () =>
  sharp({ create: { width: size, height: size, channels: 3, background: '#716357' } });
// Keep the central tympanum separate. Its high tessellation loads on approach.
const relief = panels.pop();
const depth = samples.pop();
await sharp(relief.input, { raw: relief.raw })
  .webp({ quality: 95 })
  .toFile('public/assets/lunette.webp');
for (const [w, h, label] of [
  [704, 294, 'lunette'],
  [384, 160, 'lunette-low'],
]) {
  await sharp(depth.input, { raw: depth.raw })
    .resize(w, h, { fit: 'fill' })
    .blur(1.2)
    .toColourspace('b-w')
    .png()
    .toFile('public/assets/' + label + '.png');
}
const plinth = await source('W82753732', 680);
for (const [i, [x, y]] of [
  [120, 877],
  [204, 875],
  [537, 868],
  [619, 868],
].entries()) {
  const slant = i < 2 ? -0.5 : 2;
  await plinth([326 + i * 300, 628, 290, 260], [x, x + 39, y], [x + slant, x + slant + 39, y + 35]);
}
for (const [i, [x, y]] of [
  [123, 795],
  [206, 793],
  [535, 789],
  [616, 789],
].entries()) {
  const slant = i < 2 ? -0.5 : 2;
  await plinth([326 + i * 300, 900, 290, 218], [x, x + 36, y], [x + slant, x + slant + 36, y + 27]);
}
// Upper niches and the jambs of the three west lights on the 900 px proof.
const front = await source('facade', 900);
const jambs = [
  [342, 206, 340, 231],
  [378, 206, 377, 231],
  [519, 207, 521, 232],
  [553, 206, 556, 231],
  [334, 311, 332, 341],
  [372, 310, 370, 341],
  [528, 311, 530, 342],
  [566, 311, 569, 342],
  [421, 249, 420, 273],
  [476, 249, 477, 273],
  [252, 370, 249, 395],
  [296, 369, 294, 394],
  [600, 370, 602, 394],
  [644, 369, 647, 394],
];
for (const [i, [x, y, end, bottom]] of jambs.entries()) {
  const left = 328 + 148 * (i % 8);
  const top = i < 8 ? 1125 : 1330;
  await front([left, top, 132, 194], [x - 6, x + 6, y], [end - 6, end + 6, bottom], 'lion');
}
await pediment([1220, 1330, 288, 178], [316, 400, 248], [317, 402, 296], 'lion');
await empty().composite(panels).webp({ quality: 93 }).toFile('public/assets/carvings.webp');
const depthAtlas = await empty().composite(samples).png().toBuffer();
await sharp(depthAtlas)
  .resize(768)
  .greyscale()
  .toColourspace('b-w')
  .png()
  .toFile('public/assets/carvings.png');
