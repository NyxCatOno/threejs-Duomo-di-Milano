// The three aisle lights by Ludvig14 and the V15 crop by Carlo Dell'Orto
// are CC BY-SA 4.0. The coordinates below refer to upright proofs.
// Each row is y followed by the left/right edges of three leaded panes.
// The crowns are single fields; never stretch a saint over a stone mullion.
import sharp from 'sharp';

const lights = [
  [
    'W128027531',
    200,
    [
      [0, 6, 67, 67, 133, 133, 191],
      [96, 10, 67, 67, 130, 130, 187],
      [123, 11, 58, 76, 122, 139, 184],
      [479, 13, 60, 78, 124, 141, 188],
      [813, 15, 62, 80, 127, 144, 191],
      [935, 15, 63, 81, 128, 146, 191],
    ],
  ],
  [
    'W128031398',
    200,
    [
      [9, 22, 74, 74, 126, 126, 179],
      [81, 23, 73, 73, 128, 128, 179],
      [110, 26, 65, 82, 121, 137, 176],
      [302, 26, 66, 82, 122, 138, 178],
      [615, 26, 66, 83, 124, 141, 181],
      [810, 26, 67, 85, 126, 143, 184],
    ],
  ],
  [
    'W73005127',
    330,
    [
      [18, 54, 116, 116, 173, 173, 231],
      [93, 54, 116, 116, 176, 176, 235],
      [146, 52, 103, 122, 173, 188, 239],
      [245, 47, 102, 121, 175, 192, 247],
      [319, 43, 101, 120, 178, 196, 254],
      [394, 38, 99, 120, 180, 200, 259],
    ],
  ],
  // V03. Register the text cartouches at the bottom of the upper
  // photograph before resuming with the five lower narrative panels.
  [
    'W128026982',
    241,
    [
      [11, 19, 83, 83, 157, 157, 222],
      [118, 19, 82, 82, 157, 157, 222],
      [149, 20, 72, 95, 147, 169, 221],
      [383, 20, 72, 95, 148, 170, 224],
      [585, 18, 71, 94, 148, 171, 225],
      [799, 17, 71, 95, 149, 173, 228],
    ],
  ],
  [
    'W128026974',
    241,
    [
      [1, 18, 72, 95, 149, 172, 227],
      [219, 19, 73, 96, 150, 173, 227],
      [545, 19, 73, 96, 150, 173, 227],
    ],
  ],
];
const width = 1152,
  fullHeight = 4608,
  joint = 2732;
const layers = [];
for (const [index, [file, proof, rows]] of lights.entries()) {
  const { data, info } = await sharp('references/' + file + '.jpg')
    .rotate()
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const height = index === 3 ? joint : index === 4 ? fullHeight - joint : fullHeight;
  const scale = info.width / proof;
  const target = Buffer.alloc(width * height * 3);
  let row = 1;
  for (let y = 0; y < height; y += 1) {
    const f = y / (height - 1);
    // Foreshortening of the transept view increases towards the head.
    const depth = index === 2 ? f / (1.32 - 0.32 * f) : f;
    const v = rows[0][0] + depth * (rows.at(-1)[0] - rows[0][0]);
    while (v > rows[row][0]) row += 1;
    const a = rows[row - 1],
      b = rows[row];
    const t = (v - a[0]) / (b[0] - a[0]);
    const edges = a.map((x, i) => x + (b[i] - x) * t);
    for (let x = 0; x < width; x += 1) {
      const pane = (3 * (x + 0.5)) / width;
      const i = 1 + 2 * Math.floor(pane);
      // Allow for the physical half-mullion that overlaps each sheet.
      const u = Math.max(0, Math.min(1, ((pane % 1) - 0.045) / 0.91));
      const sx = (edges[i] * (1 - u) + edges[i + 1] * u) * scale,
        sy = v * scale;
      const p = 3 * (Math.floor(sy) * info.width + Math.floor(sx)),
        q = p + 3 * info.width;
      for (let c = 0; c < 3; c += 1) {
        const top = data[p + c] * (1 - (sx % 1)) + data[p + c + 3] * (sx % 1);
        const bottom = data[q + c] * (1 - (sx % 1)) + data[q + c + 3] * (sx % 1);
        target[(y * width + x) * 3 + c] = Math.round(top * (1 - (sy % 1)) + bottom * (sy % 1));
      }
    }
  }
  layers.push({
    input: target,
    raw: { width, height, channels: 3 },
    top: index === 4 ? joint : 0,
    left: Math.min(index, 3) * width,
  });
}
await sharp({ create: { width: width * 4, height: fullHeight, channels: 3, background: 'black' } })
  .composite(layers)
  .webp({ quality: 94, smartSubsample: true })
  .toFile('public/assets/lancets.webp');
