// Scurolo of Saint Carlo. Rectify one register at a time on the 780px proof.
// The eight reliefs have separate borders. Keep people and reflections outside each crop.
import sharp from 'sharp';
import fs from 'node:fs/promises';
const rects = [
  [
    [112, 53],
    [242, 205],
    [112, 99],
    [203, 227],
  ],
  [
    [206, 223],
    [289, 247],
    [186, 260],
    [256, 282],
  ],
  [
    [333, 255],
    [442, 255],
    [336, 286],
    [441, 284],
  ],
  [
    [493, 247],
    [574, 222],
    [520, 281],
    [596, 259],
  ],
  [
    [673, 77],
    [729, 112],
    [620, 215],
    [687, 172],
  ],
  [
    [307, 352],
    [467, 350],
    [307, 406],
    [468, 403],
  ],
  [
    [109, 331],
    [242, 346],
    [98, 573],
    [234, 556],
  ],
  [
    [530, 346],
    [657, 331],
    [539, 552],
    [681, 570],
  ],
  [
    [259, 444],
    [520, 444],
    [261, 496],
    [523, 496],
  ],
  [
    [287, 572],
    [492, 572],
    [288, 675],
    [489, 674],
  ],
  [
    [96, 595],
    [196, 585],
    [97, 675],
    [195, 646],
  ],
  [
    [578, 586],
    [689, 601],
    [583, 645],
    [688, 674],
  ],
  [
    [251, 321],
    [305, 324],
    [254, 419],
    [303, 391],
  ],
  [
    [474, 326],
    [517, 323],
    [477, 395],
    [522, 416],
  ],
  [
    [288, 11],
    [468, 11],
    [457, 127],
    [298, 127],
  ],
  [
    [305, 712],
    [464, 712],
    [290, 744],
    [483, 744],
  ],
];
const { data, info } = await sharp('references/Scurolo.jpg')
  .autoOrient()
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const size = 512;
const w = size * 4;
const atlas = Buffer.alloc(3 * w * w);
const mix = (a, b, f) => a + (b - a) * f;
rects.forEach(([a, b, c, d], index) => {
  for (let v = 0; v < size; v += 1) {
    for (let u = 0; u < size; u += 1) {
      const s = u / (size - 1),
        t = v / (size - 1);
      const [x, y] = a.map((k, i) => (mix(mix(k, b[i], s), mix(c[i], d[i], s), t) * info.width) / 780);
      const source = 3 * (Math.floor(x) + info.width * Math.floor(y));
      const dst = 3 * ((index % 4) * size + u + (Math.floor(index / 4) * size + v) * w);
      for (let k = 0; k < 3; k += 1)
        atlas[dst + k] = Math.min(255, Math.round(data[source + k] * 1.11 + 3));
    }
  }
});
const src = sharp(atlas, { raw: { width: w, height: w, channels: 3 } });
await src.clone().webp({ quality: 95 }).toFile('public/assets/repousse.webp');
await src.clone().greyscale().blur(1.7).png().toFile('public/assets/repousse.png');
await fs.writeFile(
  'research/building/repousse.json',
  JSON.stringify({ file: 'Scurolo', proofWidth: 780, rects }, null, 2) + '\n',
);
