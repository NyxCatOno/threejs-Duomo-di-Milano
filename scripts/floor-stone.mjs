// Zairon, W84447517, CC BY-SA 4.0. Work on the original, excluding the
// black curbs, red petals and inset dots. Positions on the 800 px proof
// of the centre flower at (160,324) on the 675 px wide preview.
import sharp from 'sharp';
import fs from 'node:fs/promises';
const id = 'W84447517';
const src = sharp('references/' + id + '.jpg');
const { width } = await src.metadata();
const rects = [
  [142, 96, 91, 34],
  [611, 100, 77, 59],
  [359, 63, 101, 20],
  [615, 311, 114, 44],
  [112, 309, 48, 37],
  [218, 117, 26, 18],
];
const factor = width / 675;
const layers = [];
for (const [i, [x, y, w, h]] of rects.entries()) {
  const bounds = {
    left: Math.round((160 + (x * 350) / 800) * factor),
    top: Math.round((324 + (y * 350) / 800) * factor),
    width: Math.round(((w * 350) / 800) * factor),
    height: Math.round(((h * 350) / 800) * factor),
  };
  const data = await src
    .clone()
    .extract(bounds)
    .removeAlpha()
    .resize(256, 256, { fit: 'fill' })
    .raw()
    .toBuffer();
  // Reference white per patch, so the lighting in the photograph doesn't
  // become a second light source on the floor.
  const channels = [0, 1, 2].map(
    (k) => data.filter((_, j) => j % 3 === k).sort()[Math.floor(0.84 * 65536)],
  );
  for (let j = 0; j < data.length; j++)
    data[j] = Math.max(0, Math.min(255, (249 * data[j]) / channels[j % 3]));
  layers.push({
    input: data,
    raw: { width: 256, height: 256, channels: 3 },
    left: 256 * (i % 3),
    top: 256 * Math.floor(i / 3),
  });
}
await sharp({ create: { width: 768, height: 512, channels: 3, background: '#fff' } })
  .composite(layers)
  .webp({ quality: 95 })
  .toFile('public/assets/tarsie.webp');
await fs.writeFile(
  'research/detail/tarsie.json',
  JSON.stringify(
    { id, proof: { width: 675, x: 160, y: 324, w: 350, h: 180, scale: 800 / 350 }, rects },
    null,
    2,
  ) + '\n',
);
