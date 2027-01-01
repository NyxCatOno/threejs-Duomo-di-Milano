// Paired openings visible on either side of the equestrian monument in
// the LASA survey photographs. Stations below street level are out of view.
import * as T from 'three/webgpu';
import { type Yard, repeat, sides, PI } from './masonry.ts';
import { metro } from './streets.ts';

export function apron() {
  const contour = new T.Shape(
    [
      [-750, -750],
      [-750, 750],
      [750, 750],
      [750, -750],
    ].map(([x, z]) => new T.Vector2(x, z)),
  );
  const { x, z, w, l } = metro;
  sides((sign) => {
    const cut = new T.Path();
    cut.moveTo(sign * x - w, -z - l);
    cut.lineTo(sign * x + w, -z - l);
    cut.lineTo(sign * x + w, -z + l);
    cut.lineTo(sign * x - w, -z + l);
    cut.closePath();
    contour.holes.push(cut);
  });
  return new T.ExtrudeGeometry(contour, { depth: 0.22, bevelEnabled: false }).rotateX(-PI / 2);
}

export function stations(b: Yard) {
  const { x, z, w, l } = metro;
  b.zone = 'city';
  sides((s) =>
    b.at([s * x, -0.902, z], 0, () => {
      const rise = 0.151,
        run = 0.32;
      // At the western lip the flight descends towards the cathedral.
      repeat(21, (i) => {
        const y = -(i + 1) * rise,
          front = l - i * run;
        b.box(
          'granito',
          0,
          y - 0.095,
          front - run / 2,
          2 * w,
          0.19,
          run + 0.003,
          0,
          Math.exp(-i * 0.074),
        );
        b.box('iron', 0, y + 0.003, front - run + 0.039, 2 * w, 0.009, 0.038);
      });
      b.box('dark', 0, -3.27, -l + 0.8, w * 2, 0.22, 1.7);
      b.box('dark', 0, -1.6, -l + 0.017, w * 2, 3.2, 0.04);
      sides((k) => {
        b.box('granito', k * w, -1.625, 0, 0.091, 3.25, 2 * l);
        b.box('granito', k * (w + 0.07), 0.067, 0, 0.228, 0.134, 2 * l + 0.38);
      });
      function guard(length: number) {
        const n = Math.round(length / 0.121);
        for (const y of [0.185, 0.914, 1.076]) b.box('iron', 0, y, 0, length, 0.045, 0.066);
        repeat(n + 1, (i) => {
          const a = length * (i / n - 0.5);
          b.box('iron', a, 0.599, 0, i % 10 === 0 ? 0.057 : 0.025, 0.942, 0.035);
          if (i % 10 === 0) b.box('bronze', a, 0.15, 0, 0.097, 0.154, 0.112);
        });
      }
      b.at([0, 0, -l - 0.072], 0, () => guard(2 * w + 0.14));
      b.box('granito', 0, 0.069, -l - 0.08, w * 2, 0.138, 0.221);
      sides((k) => b.at([k * (w + 0.065), 0, 0], PI / 2, () => guard(2 * l + 0.15)));
      for (const a of [-w + 0.17, 0, w - 0.17]) {
        const paint = a ? 'iron' : 'rosso';
        b.bar(paint, [a, 0.91, l + 0.16], [a, 0.91 - 21 * rise, l - 21 * run + 0.16], 0.043, 12);
        b.bar(paint, [a, 0.91, l + 0.16], [a, 0.91, l + 0.47], 0.043, 12);
        b.bar(paint, [a, 0.91, l + 0.47], [a, 0, l + 0.47], 0.043, 12);
        b.ball(paint, a, 0.91, l + 0.47, 0.045);
        for (const i of [1, 6, 11, 16, 20]) b.rod('iron', a, 0.41 - i * rise, l - i * run, 0.031, 0.9);
      }
      const pole = s * (w + 0.094);
      b.rod('iron', pole, 1.97, -l, 0.065, 3.94);
      b.box('rosso', pole, 3.71, -l, 0.884, 0.776, 0.132);
      sides((k) => {
        b.box('pietra', pole + k * 0.273, 3.71, -l, 0.109, 0.52, 0.154);
        b.box('pietra', pole + k * 0.133, 3.75, -l, 0.107, 0.461, 0.154, -k * 0.56);
      });
    }),
  );
}
