import sharp from 'sharp';
// Map quadrilaterals measured in the CC0 chancel photograph into texture coordinates.
const src = await sharp('references/Chancel.jpg')
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
async function rectify(name, w, h, points, gain) {
  const rgb = Buffer.alloc(w * h * 3);
  for (let j = 0; j < h; j += 1)
    for (let i = 0; i < w; i += 1) {
      const u = i / w,
        v = j / h;
      const [x, y] = [0, 1].map((k) =>
        Math.floor(
          (((points[k] * (1 - u) + points[k + 2] * u) * (1 - v) +
            (points[k + 4] * (1 - u) + points[k + 6] * u) * v) *
            src.info.width) /
            856,
        ),
      );
      for (let c = 0; c < 3; c += 1)
        rgb[3 * (j * w + i) + c] = Math.min(255, src.data[3 * (y * src.info.width + x) + c] * gain);
    }
  await sharp(rgb, { raw: { width: w, height: h, channels: 3 } })
    .webp({ quality: 94 })
    .toFile('public/assets/' + name + '.webp');
}
// Altar frontal and the partially visible canvas behind the south painting.
await rectify(
  'frontal',
  600,
  200,
  [2604, 3219, 3204, 3219, 2604, 3419, 3204, 3419].map((x) => (x * 856) / src.info.width),
  3.62,
);
await rectify('choir-south', 330, 305, [516, 280, 557, 288, 518, 334, 555, 327], 3.35);
await rectify('sole', 400, 400, [402, 252, 455, 252, 402, 321, 455, 321], 1);
await rectify('passion', 456, 900, [286, 217, 345, 228, 296, 334, 350, 339], 1.831);
await rectify('saints', 456, 900, [531, 137, 589, 115, 534, 288, 598, 280], 2.083);
await rectify('wing-north', 288, 702, [151, 122, 183, 144, 136, 267, 171, 284], 1.502);
await rectify('wing-south', 288, 702, [683, 143, 738, 117, 691, 284, 751, 261], 1.697);
await rectify('panes', 360, 160, [399, 331, 458, 331, 399, 353, 458, 353], 1);
// Small upper windows over the choir. The three bays have different glass.
const highLights = [
  [367, 116, 386, 120, 368, 147, 387, 151],
  [439, 138, 463, 138, 439, 171, 463, 171],
  [516, 120, 535, 116, 515, 151, 534, 147],
];
for (const [i, p] of highLights.entries()) {
  await rectify(
    'clerestory-' + i,
    148,
    214,
    p.map((value) => (value * 856) / 900),
    1.08,
  );
}
// Only the visible western arcs of the pulpits. The photograph does not show the backs.
for (const [name, x0, x1, side] of [
  ['ambo-north', 119, 228, -1],
  ['ambo-south', 535, 654, 1],
]) {
  const width = 816,
    height = 96;
  const data = Buffer.alloc(width * height * 3);
  const scale = src.info.width / 760;
  for (let i = 0; i < width; i += 1) {
    const u = (i + 0.5) / width;
    const s = Math.sin(2.32 * (u - 0.5)) / Math.sin(1.16);
    const x = (x0 + x1) / 2 + (s * (x1 - x0)) / 2;
    const y = 337 + 4.77 * s * s + (side === 1 ? 1.4 * s : 0);
    for (let j = 0; j < height; j += 1) {
      const k =
        3 * (Math.floor(x * scale) + src.info.width * Math.floor((y + (j * 12.2) / height) * scale));
      const t = Math.min(1, (src.data[k] + src.data[k + 1] * 1.25 + src.data[k + 2] * 0.41) / 168);
      const faded = 0.2 + 0.8 * t;
      data.set([232 * faded, 174 * faded, 90 * faded], 3 * (i + j * width));
    }
  }
  await sharp(data, { raw: { width, height, channels: 3 } })
    .webp({ quality: 94 })
    .toFile('public/assets/' + name + '.webp');
}
