import { apron, stations } from './metro.ts';
import { terraceFurniture } from './caffe.ts';
import * as T from 'three/webgpu';
import type { Rosa } from './rosa.ts';
import { type Yard, repeat, sides, PI, random, cos, sin, tau } from './masonry.ts';

import { monument } from './monument.ts';
import { city } from './city.ts';
import { palazzi } from './palazzi.ts';
import type { Block } from './streets.ts';
export function piazza(b: Yard, data: Block[], rosa: Rosa) {
  b.zone = 'city';
  b.put(apron(), 'paving', [0, -1.12, 0]);
  city(b, data);
  palazzi(b);
  monument(b, rosa);
  sides((s) =>
    repeat(5, (j) => {
      const x = s * 50,
        z = 9 + 24 * j;
      b.rod('lead', x, 3.12, z, 0.172, 8.1, 0.51);
      [0.06, 0.34, 1.06, 1.34, 1.45, 5.61, 5.72, 5.88, 6.29, 7.18].forEach((v, i) =>
        b.rod('lead', x, v, z, i < 4 ? 0.34 : 0.189, 0.103, 1.14, 12),
      );
      b.rod('bronze', x, 0.18, z, 0.49, 2.1, 0.5);
      repeat(5, (k) => {
        const a = (k * tau) / 5;
        b.at([x, 0, z], PI / 2 - a, () => {
          b.hoop('lead', 0, 6.26, 0.62, 0.282, 0.055, 18);
          b.bar('lead', [0, 6.03, 0.09], [0, 6, 1.21], 0.044);
          b.rod('lead', 0, 6.45, 1.21, 0.047, 0.88);
          b.rod('bronze', 0, 6.91, 1.21, 0.094, 0.21, 1.5);
          b.rod('lead', 0, 7.49, 1.21, 0.146, 0.124, 0.21);
          b.rod('lead', 0, 7.19, 1.21, 0.229, 0.034);
        });
        b.ball('streetLamp', x + cos(a) * 1.21, 7.17, z + sin(a) * 1.21, 0.22, 0.31, 0.22);
      });
      b.rod('lead', x, 7.19, z, 0.097, 0.57);
      b.ball('streetLamp', x, 7.6, z, 0.28, 0.34, 0.28);
    }),
  );
  terraceFurniture(b);
  stations(b);
}

// The central clock shares the civil time selected in the sky panel.
export function factoryClock(scene: T.Scene) {
  const face = new T.Group();
  face.position.set(0.895, 22.15, -175.09);
  const iron = new T.MeshStandardMaterial({ color: 0x302e25, roughness: 0.49 });
  const hands = [1.02, 1.43].map((length, i) => {
    const hand = new T.Mesh(
      new T.BoxGeometry(i ? 0.088 : 0.131, length, 0.058).translate(0, length * 0.5 - 0.082, i * 0.071),
      iron,
    );
    face.add(hand);
    return hand;
  });
  scene.add(face);
  return (hour: number) => {
    hands[0].rotation.z = (-hour * PI) / 6;
    hands[1].rotation.z = -hour * tau;
  };
}
