import * as T from 'three/webgpu';
import { studies } from './attitudes.ts';
import { mapped } from './spires.ts';
import { decodeFigure } from './figureMesh.ts';
import type { Palette } from './masonry.ts';

// The two innermost pairs share a projected base in the terrace photograph.
// They are tentatively the twin facade spires. Four lower resolution front
// silhouettes (indices 13–16) remain in the file manifest for compatibility.
// For these four, draw the observed poses rather than borrowed silhouettes.
export const order = [
  89, 88, 87, 16, 15, 14, 13, 114, 113, 112, 10, 11, 12, 110, 111, 91, 90, 17, 18, 1,
];
export const heights = [
  2.04, 2.13, 2.08, 1.948, 1.981, 1.947, 1.925, 2.09, 2.24, 2.08, 1.83, 1.97, 1.85, 1.76, 1.78, 1.74,
  1.74, 1.85, 2.03, 1.92,
];
async function load(i: number, n: number) {
  const res = await fetch('/statues/roof-' + i + '-' + n + '.bin');
  if (!res.ok) throw Error('Roof profile ' + i + ' failed to load');
  return decodeFigure(await res.arrayBuffer());
}
export async function rooftop(scene: T.Scene, palette: Palette, invalidate: () => void) {
  const items = await Promise.all(
    order.map(async (id, i) => {
      if (studies[id]) return () => {};
      const s = mapped.find((row) => row.id === id)!;
      const low = await load(i, 42);
      const fig = new T.Mesh(low, palette.figure);
      fig.name = (i < 10 ? 'Terrazze' : 'Facciata') + ' · G' + s.id;
      fig.position.set(s.x, s.base + s.h - 0.024, -s.d);
      fig.scale.setScalar(heights[i]);
      fig.castShadow = true;
      fig.receiveShadow = true;
      fig.rotation.y = Math.atan2(-s.x, (i < 10 ? -57 : 52.83) + s.d);
      scene.add(fig);
      let busy = false,
        failed = false;
      return (p: T.Vector3, limit: number) => {
        const distance = fig.position.distanceTo(p);
        const threshold = Math.min(limit * 0.56, 32);
        if (distance > threshold + 9 && fig.geometry !== low) {
          fig.geometry.dispose();
          fig.geometry = low;
        }
        if (distance > threshold || busy || failed || fig.geometry !== low) return;
        busy = true;
        load(i, 142)
          .then((g) => {
            if (fig.position.distanceTo(p) > threshold + 9) g.dispose();
            else {
              fig.geometry = g;
              invalidate();
            }
          })
          .catch((err) => {
            failed = true;
            console.warn(err);
          })
          .finally(() => {
            busy = false;
          });
      };
    }),
  );
  return (p: T.Vector3, limit: number) => items.forEach((fn) => fn(p, limit));
}
