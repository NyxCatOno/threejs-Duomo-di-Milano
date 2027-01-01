import { type Point, type Yard, repeat, grid, tau, sin, cos, PI, sides, vec } from './masonry.ts';
// Dimensions relative to the rear halo. Pose read from The Madonnina Spire (2025).
export function madonna(b: Yard, y: number, z: number) {
  b.at([0, y, z], -0.06, () => {
    const drape = grid(112, 92, (u, v) => {
      const a = tau * u,
        twist = a + v * 0.41 * sin(a * 2) + 0.51 * v;
      const folds = sin(twist * 11 + v * 6) * 0.055 + cos(a * 21 + v * 12) * 0.019;
      const band = sin(29 * v + sin(a) * 3 + cos(a) * 5) * 0.037;
      const r =
        0.506 -
        0.185 * Math.max(0, (v - 0.883) / 0.117) ** 2 +
        0.16 * (1 - v) ** 2 +
        0.07 * sin(v * PI * 4.7) +
        folds +
        band;
      return [
        cos(a) * r + 0.14 * sin(v * PI * 1.6) - 0.08,
        v * 3.11 + 0.087 * sin(a * 7 + 1) * (1 - v),
        sin(a) * r * 0.72 + 0.045 * cos(a * 5) + 0.078 * sin(v * 6),
      ];
    });
    b.put(drape, 'gilt', [0, 0.087, 0]);
    const shawl = grid(54, 40, (u, v) => {
      const a = -0.58 - u * PI * 0.98 + v * 0.31;
      const r = 0.48 + (1 - v) ** 1.3 * 0.66 + 0.071 * cos(17 * a + v * 4);
      return [r * cos(a) - 0.08, 0.65 + 2.45 * v + 0.33 * sin(a * 1.5) * (1 - v), r * sin(a) * 0.71];
    });
    b.put(shawl, 'gilt', [0, 0.07, 0]);
    b.ball('gilt', -0.11, 3.074, 0, 0.467, 0.241, 0.349);
    repeat(3, (i) => {
      const sash = grid(66, 10, (u, v) => {
        const a = u * tau;
        const h = 2.239 + 0.325 * cos(a + 0.49) + v * 0.149 - i * 0.103;
        const r = 0.581 + sin(v * PI) * 0.068 + 0.021 * sin(10 * a) - i * 0.011;
        return [cos(a) * r - 0.11, h, sin(a) * r * 0.87 + 0.09];
      });
      b.put(sash, 'gilt', [0, 0, 0]);
    });
    b.rod('gilt', -0.098, 3.31, -0.01, 0.137, 0.45, 0.82, 24);
    // Gather the neckline into the oblique mantle across the chest.
    const collar = grid(124, 40, (u, v) => {
      const a = tau * u;
      const r = 0.174 + 0.361 * v + 0.014 * sin(v * 22 + a * 1.82) + 0.021 * sin(8 * a + v * 3) * v;
      return [
        -0.096 + r * cos(a),
        3.401 - 0.291 * v - 0.109 * sin(a) * v + 0.039 * cos(a * 3 + v * 11),
        r * sin(a) * 0.805,
      ];
    });
    b.put(collar, 'gilt', [0, 0, 0]);
    repeat(4, (i) => {
      const mantle = grid(73, 12, (u, v) => {
        const a = (0.054 + u * 0.93) * PI;
        const r = 0.588 + 0.049 * sin(PI * v) + 0.024 * cos(9 * a + i * 0.71) - 0.009 * i;
        return [
          r * cos(a) - 0.09,
          2.93 - 0.91 * u + 0.169 * v - 0.098 * i + 0.05 * sin(a * 3),
          0.077 + r * sin(a) * 0.91,
        ];
      });
      b.put(mantle, 'gilt', [0, 0, 0]);
    });
    b.at([-0.1, 3.622, 0.077], -0.48, () => {
      // Continuous sculpt. The photograph constrains the raised chin and the
      // silhouette. Smaller features are an interpretation, not portrait data.
      const bell = (a: number, b: number) => Math.exp(-a * a - b * b);
      const face = grid(192, 160, (u, v) => {
        const a = tau * u,
          lat = (v - 0.5) * PI,
          t = sin(lat),
          width = cos(lat);
        const x = width * (0.184 + 0.029 * t + 0.011 * bell((t + 0.22) / 0.31, 0)) * cos(a);
        const y = t * 0.274;
        const abs = Math.abs(x);
        const eye = (abs - 0.071) / 0.054;
        const lid = 0.047 + 0.011 * (1 - eye * eye) + 0.003 * eye;
        const lip = y + 0.075 + 0.004 * bell(x / 0.015, 0) - 0.004 * bell((abs - 0.017) / 0.012, 0);
        let relief =
          0.018 * bell(abs / 0.137, (y + 0.027) / 0.144) -
          0.026 * bell(eye, (y - 0.059) / 0.027) +
          0.022 * bell(eye, (y - 0.087 + 0.009 * eye * eye) / 0.018) +
          0.018 * bell(eye, (y - 0.046) / 0.017) +
          0.009 * bell(eye, (y - lid) / 0.0047) -
          0.011 * bell(eye, (y - lid + 0.005) / 0.0038) +
          0.014 * bell((abs - 0.103) / 0.045, (y - 0.002) / 0.036) +
          0.045 * bell(x / 0.019, (y - 0.023) / 0.059) +
          0.047 * bell(x / 0.021, (y + 0.013) / 0.019) +
          0.021 * bell((abs - 0.022) / 0.014, (y + 0.021) / 0.012) -
          0.015 * bell((abs - 0.017) / 0.008, (y + 0.027) / 0.005) +
          0.007 * bell((abs - 0.009) / 0.006, (y + 0.046) / 0.016) +
          0.015 * bell(x / 0.041, (lip - 0.008) / 0.009) -
          0.008 * bell(x / 0.045, lip / 0.0037) +
          0.019 * bell(x / 0.04, (lip + 0.011) / 0.01) -
          0.009 * bell(x / 0.036, (y + 0.108) / 0.009) +
          0.033 * bell(x / 0.063, (y + 0.157) / 0.044);
        const depth = width * sin(a) * 0.209 + relief * Math.max(0, sin(a)) ** 2;
        const tilt = 0.39;
        return [x, y * cos(tilt) + depth * sin(tilt), depth * cos(tilt) - y * sin(tilt)];
      });
      b.put(face, 'gilt', [0, 0, 0.032]);
      b.ball('gilt', 0, 0.054, -0.083, 0.222, 0.244, 0.211);
      sides((s) =>
        repeat(15, (i) => {
          const angle = 0.07 + i * 0.111;
          const strand = grid(13, 39, (u, v) => {
            const phase = tau * u;
            const a = angle + v * 0.68 + sin(v * 6 + i * 0.59) * 0.126;
            const width = 0.04 * (0.84 + 0.21 * sin(phase * 4 + i)) * (1 - 0.7 * Math.max(0, v - 0.64));
            const r = 0.185 + 0.055 * sin(v * PI) + 0.021 * cos(v * 13 + i * 0.68) + width * cos(phase);
            const upper = Math.min(1, v * 4);
            return [
              s * (0.019 + r * cos(a)) * (0.61 + 0.39 * upper),
              0.237 - v * 0.645 + 0.027 * cos(angle * 3) + 0.015 * sin(phase),
              -r * sin(a) - 0.046 + width * sin(phase) + 0.032 * sin(v * 11),
            ];
          });
          b.put(strand, 'gilt', [0, 0, 0]);
        }),
      );
      sides((s) =>
        repeat(7, (i) => {
          const roll = grid(11, 34, (u, v) => {
            const a = v * PI * 0.73;
            const r = 0.202 + i * 0.005 + 0.014 * cos(tau * u);
            return [
              s * r * sin(a),
              0.053 + r * cos(a) + 0.011 * sin(tau * u),
              0.063 + 0.047 * sin(a) - i * 0.019 - 0.091 * v + 0.013 * sin(5 * a),
            ];
          });
          b.put(roll, 'gilt', [0, 0, 0]);
        }),
      );
    });
    b.hoop('gilt', -0.1, 3.612, -0.381, 0.454, 0.014, 40);
    repeat(12, (i) => {
      const a = (i * tau) / 12;
      const x = -0.1 + 0.457 * cos(a),
        h = 3.612 + 0.457 * sin(a);
      repeat(7, (j) =>
        b.bar(
          'gilt',
          [x, h, -0.38],
          [x + 0.089 * cos((tau * j) / 7), h + 0.089 * sin((tau * j) / 7), -0.369],
          0.029,
          5,
          0.017,
        ),
      );
    });
    function arm(a: Point, m: Point, w: Point, s: number) {
      b.ball('gilt', ...a, 0.24, 0.229, 0.215);
      const sleeve = grid(36, 25, (u, v) => {
        const start = vec(a),
          end = vec(m),
          direction = end.clone().sub(start).normalize();
        const basis = direction
          .clone()
          .cross(vec([0, 0, 1]))
          .normalize();
        const perp = basis.clone().cross(direction);
        const angle = tau * u;
        const radius =
          (0.257 - 0.072 * v) *
          (0.95 + 0.054 * cos(23 * v + 2 * sin(angle)) + 0.127 * sin(7 * angle + v * 4));
        return start
          .lerp(end, v)
          .addScaledVector(basis, radius * cos(angle))
          .addScaledVector(perp, radius * sin(angle))
          .toArray();
      });
      b.put(sleeve, 'gilt', [0, 0, 0]);
      b.ball('gilt', ...m, 0.161);
      b.bar('gilt', m, w, 0.165, 15, 0.62);
      repeat(6, (i) => {
        const r = i / 6;
        b.ball(
          'gilt',
          m[0] + (w[0] - m[0]) * r,
          m[1] + (w[1] - m[1]) * r,
          m[2] + (w[2] - m[2]) * r,
          0.145 - 0.029 * r,
          0.172 - 0.031 * r,
          0.15 - 0.027 * r,
        );
      });
      const [x, h, d] = w;
      b.ball('gilt', x + s * 0.082, h - s * 0.049, d, 0.157, 0.062, 0.103);
      repeat(5, (i) => {
        const a = (i - 2) * 0.031;
        b.bar(
          'gilt',
          [x + s * 0.117, h - s * 0.044, d + a],
          [x + s * (0.27 + 0.047 * cos(i - 2)), h - 0.087 * s + a * 1.23, d + 2 * a],
          0.029,
          9,
          0.59,
        );
      });
    }
    arm([-0.483, 3.04, 0], [-0.843, 2.48, 0.163], [-1.219, 2.754, 0.295], -1);
    arm([0.344, 3.021, 0], [0.731, 2.092, 0.121], [1.188, 1.781, 0.35], 1);
    b.bar('lead', [-0.71, -0.13, 0.423], [-1.37, 7.39, 0.406], 0.026, 12, 0.36);
    b.bar('gilt', [-1.09, 4.45, 0.424], [-1.28, 5.94, 0.415], 0.052, 9, 0.32);
    b.bar('gilt', [-1.61, 5.18, 0.43], [-0.722, 5.08, 0.43], 0.05);
    b.rod('gilt', -0.02, -0.148, 0, 0.738, 0.32, 0.92, 24);
    repeat(12, (i) =>
      b.ball('gilt', 0.44 * sin((PI * i) / 6), -0.01, 0.46 * cos((i * PI) / 6), 0.241, 0.163, 0.165),
    );
  });
}
