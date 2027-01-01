// South: Carlo Dell'Orto, CC BY-SA 4.0. North: Giovanni Dall'Orto, CC BY-SA 2.5 it and Attribution.
// Each field is derived from a single source. See public/credits.txt.
// Corners in proof pixels. x,y,w,h define the destination in the atlas.
// The two photos have different vanishing points and overlap at the lintel.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const input = JSON.parse(await readFile('references/sources.json', 'utf8'));
const images = [
  ['W189095936', 630],
  ['W189095937', 593],
  ['W73005119', 504],
  ['W189095938', 405],
  ['W3218062', 505],
  ['W3218065', 470],
  ['W3218059', 442],
];
const layers = [
  [
    'foliage',
    0,
    [0, 0, 1536, 166],
    [
      [4, 409],
      [625, 404],
      [3, 467],
      [626, 464],
    ],
  ],
  [
    'figures',
    0,
    [0, 166, 1536, 404],
    [
      [23, 233],
      [589, 228],
      [2, 388],
      [627, 383],
    ],
  ],
  [
    'deposition',
    2,
    [0, 570, 1536, 700],
    [
      [13, 37],
      [490, 35],
      [6, 285],
      [500, 285],
    ],
  ],
  [
    'angels',
    0,
    [0, 1270, 1536, 161],
    [
      [105, 3],
      [512, 3],
      [93, 55],
      [531, 49],
    ],
  ],
  [
    'tympanum',
    1,
    [0, 1431, 1536, 1620],
    [
      [372, 184],
      [372, 184],
      [169, 727],
      [555, 584],
    ],
  ],
  [
    'visitation',
    1,
    [1536, 0, 512, 608],
    [
      [46, 563],
      [144, 562],
      [13, 715],
      [136, 724],
    ],
  ],
  [
    'kings',
    1,
    [1536, 608, 512, 710],
    [
      [153, 276],
      [224, 255],
      [84, 398],
      [178, 418],
    ],
  ],
  [
    'canopy',
    1,
    [1536, 1318, 512, 680],
    [
      [117, 427],
      [177, 438],
      [68, 526],
      [139, 551],
    ],
  ],
  [
    'crocket',
    1,
    [1536, 1998, 512, 825],
    [
      [313, 24],
      [351, 93],
      [245, 215],
      [173, 202],
    ],
  ],
  [
    'corner',
    3,
    [1536, 2823, 512, 349],
    [
      [72, 79],
      [330, 47],
      [91, 239],
      [349, 209],
    ],
  ],
  [
    'plinth',
    3,
    [1536, 3172, 512, 156],
    [
      [92, 250],
      [324, 217],
      [101, 283],
      [312, 276],
    ],
  ],
  [
    'judgment',
    4,
    [0, 3072, 1536, 716],
    [
      [21, 4],
      [494, 4],
      [4, 236],
      [500, 235],
    ],
  ],
  [
    'medallions',
    5,
    [0, 3788, 1536, 308],
    [
      [22, 61],
      [468, 56],
      [23, 182],
      [468, 174],
    ],
  ],
  [
    'leftHead',
    4,
    [1536, 3328, 256, 367],
    [
      [58, 260],
      [136, 261],
      [53, 329],
      [135, 331],
    ],
  ],
  [
    'rightHead',
    4,
    [1792, 3328, 256, 367],
    [
      [432, 263],
      [499, 254],
      [431, 332],
      [499, 327],
    ],
  ],
  [
    'throne',
    6,
    [1536, 3695, 292, 401],
    [
      [135, 300],
      [256, 300],
      [129, 474],
      [259, 474],
    ],
  ],
  [
    'frieze',
    6,
    [1828, 3695, 220, 85],
    [
      [48, 525],
      [339, 525],
      [48, 567],
      [342, 567],
    ],
  ],
  [
    'rose',
    6,
    [1828, 3780, 220, 220],
    [
      [163, 252],
      [223, 252],
      [163, 298],
      [224, 298],
    ],
  ],
];
const size = 4096;
const width = 2048;
const sources = await Promise.all(
  images.map(async ([file, proof]) => {
    const src = input.find((s) => s.file === file);
    if (
      !src ||
      src.license !==
        (file === 'W3218059'
          ? 'Attribution'
          : file.startsWith('W3218')
            ? 'CC BY-SA 2.5 it'
            : 'CC BY-SA 4.0')
    )
      throw Error(file);
    const { data, info } = await sharp('references/' + file + '.jpg')
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return { data, info, scale: info.width / proof };
  }),
);
const mix = (a, b, t) => a + (b - a) * t;
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const quad = (a, b, c, t) => lerp(lerp(a, b, t), lerp(b, c, t), t);
const pixels = Buffer.alloc(width * size * 3, 120);
for (const [name, which, [left, top, w, h], [tl, tr, bl, br]] of layers) {
  const { data, info, scale } = sources[which];
  for (let i = 0; i < h; i += 1) {
    const v = i / (h - 1);
    let west = lerp(tl, bl, v);
    let east = lerp(tr, br, v);
    if (name === 'tympanum') {
      west = quad(tl, [186, 398], bl, v);
      east = quad(tr, [541, 221], br, v);
    }
    for (let j = 0; j < w; j += 1) {
      const u = j / (w - 1);
      const x = mix(west[0], east[0], u) * scale;
      const y = mix(west[1], east[1], u) * scale;
      const a = Math.floor(x);
      const b = Math.floor(y);
      if (a < 0 || b < 0 || a + 1 >= info.width || b + 1 >= info.height)
        throw Error('Bad sample ' + name);
      const p = (b * info.width + a) * 3;
      const q = p + info.width * 3;
      const dest = ((i + top) * width + j + left) * 3;
      for (let k = 0; k < 3; k += 1) {
        const value = mix(
          mix(data[p + k], data[p + k + 3], x - a),
          mix(data[q + k], data[q + k + 3], x - a),
          y - b,
        );
        pixels[dest + k] = Math.min(248, Math.max(25, value * 0.86 + 19));
      }
    }
  }
}
const atlas = () => sharp(pixels, { raw: { width, height: size, channels: 3 } });
await atlas().webp({ quality: 94 }).toFile('public/assets/vestry.webp');
await atlas().greyscale().blur(2.1).png().toFile('public/assets/vestry.png');
await writeFile(
  'research/detail/vestry.json',
  JSON.stringify({ images, layers, width, height: size }, null, 2) + '\n',
);
await writeFile(
  'src/vestryAtlas.ts',
  '// Generated by scripts/vestry.mjs. Licence by field in public/credits.txt.\nexport const fields = {\n' +
    layers.map(([name, , bounds]) => '  ' + name + ': [' + bounds.join(', ') + '],').join('\n') +
    '\n} as const;\n',
);
