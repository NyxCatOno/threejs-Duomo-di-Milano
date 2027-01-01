import sharp from 'sharp';
import { readFile, mkdir, copyFile } from 'node:fs/promises';
const sources = JSON.parse(await readFile('references/sources.json', 'utf8'));
const root = 'research/building/plates/';
await mkdir(root, { recursive: true });
await sharp('references/Columns.jpg')
  .extract({ left: 1260, top: 290, width: 1040, height: 1270 })
  .jpeg({ quality: 96 })
  .toFile(root + 'Columns-detail.jpg');
const studies = new Set([
  'W3218059',
  'W2149048',
  'W2149062',
  'W3218062',
  'W3218065',
  'W189095937',
  'W189095936',
  'W73005119',
  'W189095938',
  'W178827655',
  'W84447516',
  'W84447517',
  'W25688047',
  'W25688048',
  'W25688049',
  'W148615931',
  'W148615932',
  'W3218064',
  'W110512315',
  'W110512427',
  'W110524018',
  'W110524062',
  'W25478513',
  'W25478517',
  'W25478518',
  'W110485703',
  'W29744078',
]);
for (const { file } of sources.filter((s) => studies.has(s.file))) {
  const original = sharp('references/' + file + '.jpg');
  const { width, height } = await original.metadata();
  if (file === 'W110512315')
    original.extract({
      left: Math.floor(width * 0.57),
      top: 0,
      width: Math.floor(width * 0.42),
      height,
    });
  await original
    .autoOrient()
    .resize({ width: 1152, height: 1420, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 93 })
    .toFile(root + file + '.jpg');
}
for (const id of [
  1,
  3,
  4,
  28,
  31,
  41,
  49,
  50,
  51,
  81,
  106,
  110,
  111,
  115,
  116,
  117,
  118,
  119,
  120,
  121,
  122,
  123,
  124,
  125,
  ...Array.from({ length: 22 }, (_, i) => 126 + i),
]) {
  const dir = { 128: 'june', 129: 'december' }[id] || 'final';
  const source =
    id === 3 ? 'research/detail/light/final.jpg' : 'tmp/building/' + dir + '/' + id + '.jpg';
  await copyFile(source, root + id + '.jpg');
}
