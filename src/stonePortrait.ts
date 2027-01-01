import type { readPeople } from './visitorMesh.ts';
import type { Point } from './masonry.ts';

type Form = ReturnType<typeof readPeople>[number];
// Photograph ids are not known for every head. Use a continuous blend of two
// independent sets of landmarks, then carve the brow, jaw and bridge. These
// variations are provisional geometry, not attributions to historical figures.
export function stonePortrait({ head }: Form, serial: number) {
  const a = head.blends[serial % 8];
  const b = head.blends[(Math.floor(serial / 8) + 3 + serial) % 8];
  const blend = 0.19 + (0.59 * ((serial * 61) % 173)) / 173;
  const cheek = 1 + 0.114 * Math.sin(serial * 2.147 + 1.12);
  const brow = 0.0071 * Math.cos(serial * 2.755);
  const jaw = 0.014 * Math.sin(serial * 1.972);
  const nose = 0.009 * Math.sin(serial * 3.761);
  return (index: number): Point => {
    const j = index * 10;
    const v = index * 3;
    const delta = (k: number) => (a && b ? (a[v + k] * (1 - blend) + b[v + k] * blend) * 0.0002 : 0);
    const x = head.points[j] / 25000 - 0.5 + delta(0);
    const y = head.points[j + 1] / 25000 - 2.131 + delta(1);
    const z = head.points[j + 2] / 25000 - 0.5 + delta(2);
    const mask = Math.max(0, Math.min(1, (z - 0.042) * 29));
    const bridge = Math.exp(-((x * x) / 0.00019 + (y + 0.025) ** 2 / 0.00065));
    const jutting = Math.exp(-(((y + 0.08) / 0.026) ** 2));
    const ridge = Math.exp(-(((y - 0.018) / 0.015) ** 2));
    return [
      x * (cheek + jaw * 6 * jutting),
      y * (1.48 - 0.48 * cheek),
      z + mask * (brow * ridge + bridge * nose + jutting * jaw),
    ];
  };
}
export function capitalHeads(forms: Form[], topologies: number[][]) {
  if (topologies.length !== forms.length) throw Error('Incomplete capital topologies');
  const faces = topologies.map((list, i) => {
    const ids = [...new Set(list)];
    const map = new Map(ids.map((n, k) => [n, k]));
    if (ids.some((n) => n < 0 || n * 10 >= forms[i].head.points.length))
      throw Error('Invalid head index');
    return { ids, indices: list.map((n) => map.get(n)!) };
  });
  return (serial: number) => {
    const type = (serial * 5 + Math.floor(serial / 7)) % forms.length;
    const { ids, indices } = faces[type];
    const sculpt = stonePortrait(forms[type], serial);
    return { positions: ids.map(sculpt), indices };
  };
}
