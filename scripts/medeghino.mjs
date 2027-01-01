// Daniel Case, CC BY-SA 3.0. The UVs use his full, uncropped portrait.
// Keep the bronze highlights and lift the dark recesses before relighting.
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const records = JSON.parse(await readFile('references/sources.json', 'utf8'));
const source = records.find((s) => s.file === 'W53644291');
if (source?.author !== 'Daniel Case' || source.license !== 'CC BY-SA 3.0')
  throw Error('Invalid source');
const portrait = sharp('references/W53644291.jpg').autoOrient();
const { width, height } = await portrait.metadata();
if (width !== 3636 || height !== 5280) throw Error('Unexpected projection');
await portrait
  .resize({ height: 4096 })
  .linear(0.87, 22)
  .webp({ quality: 94 })
  .toFile('public/assets/medeghino.webp');

// Close views by Giovanni Dall'Orto, CC BY-SA 2.5 IT. Keep them in an
// independent map with a separate licence and no pixels from W53644291.
const tiles = [];
for (const [id, left, top, crop] of [
  [1584359, 0, 0, null],
  [1584354, 1024, 0, null],
  [1584357, 0, 1542, [42, 55, 236, 112]],
  [1584358, 1024, 1542, [52, 2, 208, 95]],
]) {
  const file = 'W' + id;
  const study = records.find((s) => s.file === file);
  if (study?.license !== 'CC BY-SA 2.5 it' || study.author !== "Giovanni Dall'Orto")
    throw Error('Missing study ' + id);
  const tile = sharp('references/' + file + '.jpg').autoOrient();
  const { width: w } = await tile.metadata();
  if (crop) {
    const [x, y, a, b] = crop.map((v) => Math.round((v * w) / 325));
    tile.extract({ left: x, top: y, width: a, height: b });
  }
  const input = await tile
    .resize(1024, crop ? 506 : 1542, { fit: 'fill' })
    .linear(0.84, 13)
    .png()
    .toBuffer();
  tiles.push({ input, left, top });
}
await sharp({ create: { width: 2048, height: 2048, channels: 3, background: '#3e372e' } })
  .composite(tiles)
  .webp({ quality: 95 })
  .toFile('public/assets/allegorie.webp');
