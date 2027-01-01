import { type Yard, grid, repeat, sides, sin, cos, PI } from './masonry.ts';
import { terrace } from './streets.ts';

// Each rib carries a triangular panel of cloth. The hem hangs lower in the
// corners and the fabric dips between the seams.
const cloth = grid(18, 8, (u, v) => {
  const x = 2 * u - 1;
  const r = 1.785 * (1 - v) + 0.038;
  const fold = (1 - x * x) * sin(v * PI);
  return [r * x, 2.24 + v * 0.68 - x * x * 0.121 * (1 - v) - 0.127 * fold, r];
});
const skirt = grid(32, 2, (u, v) => {
  const x = 2 * u - 1;
  return [1.823 * x, 2.245 - x * x * 0.121 - (1 - v) * (0.186 - 0.016 * cos(u * 16 * PI)), 1.821];
});

function bistro(b: Yard) {
  b.rod('iron', 0, -0.836, 0, 0.27, 0.085);
  b.rod('iron', 0, -0.51, 0, 0.048, 0.63);
  b.rod('bronze', 0, -0.196, 0, 0.378, 0.083, 1, 16);
  b.rod('pietra', 0, -0.151, 0, 0.362, 0.028, 1, 16);
  sides((sign) => {
    b.at([0, 0, sign * 0.586], sign > 0 ? 0 : PI, () => {
      b.box('wood', 0, -0.442, 0, 0.44, 0.047, 0.416);
      sides((side) => {
        b.bar('iron', [side * 0.215, -0.9, 0.221], [side * 0.195, -0.052, 0.193], 0.018);
        b.bar('iron', [side * 0.215, -0.9, -0.213], [side * 0.195, -0.437, -0.169], 0.019);
      });
      b.box('wood', 0, -0.143, 0.186, 0.417, 0.143, 0.047);
    });
  });
}

export function terraceFurniture(b: Yard) {
  const { x, start, count, pitch } = terrace;
  repeat(count, (i) => {
    const z = start + pitch * i;
    b.at([x, 0, z], 0, () => {
      b.rod('bronze', 0, 1, 0, 0.052, 3.81);
      b.rod('iron', 0, -0.82, 0, 0.333, 0.149);
      b.ball('bronze', 0, 2.942, 0, 0.09, 0.136, 0.09);
      repeat(4, (j) =>
        b.at([0, 0, 0], j * PI * 0.5, () => {
          b.put(cloth, 'pietra', [0, 0, 0]);
          b.put(skirt, 'pietra', [0, 0, 0]);
          b.bar('wood', [0, 2.875, 0], [1.789, 2.088, 1.789], 0.029);
          b.bar('bronze', [0, 1.844, 0], [0.77, 2.531, 0.77], 0.022);
        }),
      );
      b.fine(() =>
        sides((sign) =>
          sides((side) => {
            b.at([sign * 0.837, 0, side * 0.897], 0.115 * sin(i * 3 + side + sign), () => bistro(b));
          }),
        ),
      );
    });
    b.box('iron', x + 1.857, -0.053, z, 0.057, 0.06, pitch);
    b.box('iron', x + 1.857, -0.724, z, 0.055, 0.058, pitch);
    repeat(3, (k) => b.rod('iron', x + 1.857, -0.481, z + ((k - 1.5) * pitch) / 3, 0.031, 0.963));
  });
  b.rod('iron', x + 1.857, -0.481, start + (count - 0.5) * pitch, 0.031, 0.963);
}
