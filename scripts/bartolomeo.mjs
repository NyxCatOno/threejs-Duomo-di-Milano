// W118097168, Dimitris Kamaras, CC BY 2.0. Preserve the aspect and proof
// coordinates of the cut stone. Compress baked highlights for relighting.
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const source = JSON.parse(await readFile('references/sources.json', 'utf8')).find(
  (s) => s.file === 'W118097168',
);
if (source?.license !== 'CC BY 2.0' || !source.author.startsWith('Dimitris Kamaras'))
  throw Error('Unexpected study');
const image = sharp('references/W118097168.jpg').autoOrient();
const { width, height } = await image.metadata();
if (width !== 3456 || height !== 4608) throw Error('Unexpected aspect');
await image
  .extract({ left: 960, top: 432, width: 1920, height: 4176 })
  .resize(1440)
  .modulate({ saturation: 0.52 })
  .linear(0.805, 30)
  .webp({ quality: 95 })
  .toFile('public/assets/bartolomeo.webp');
