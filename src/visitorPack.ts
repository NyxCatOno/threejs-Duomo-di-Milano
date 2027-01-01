import { Color, Vector3 } from 'three/webgpu';
import type { portrait } from './portrait/portrait.js';

// Dimensions in millimetres. A strap station gives the centre, half-width
// and outward direction. The latter lets the band roll around the ribs.
type Station = [number, number, number, number, number, number, number];
type Panel = [height: number, halfWidth: number, outside: number, inside: number, light: number];

export function visitorPack(
  model: ReturnType<typeof portrait>,
  id: number,
  leather: number,
  trim: number,
) {
  const { positions, colors, indices, joints, weights, uv, fabric } = model;
  const hide = new Color(leather);
  const saddle = new Color(0x59473a);
  const thread = hide.clone().lerp(new Color(0xccaa7a), 0.26);
  const metal = Object.assign(new Color(trim).lerp(new Color(0x998470), 0.43), { surface: 9 });
  function point(p: Vector3, c: Color, light: number, u: number, v: number) {
    positions.push(p.x / 1000, p.y / 1000, p.z / 1000);
    colors.push(c.r * light, c.g * light, c.b * light);
    joints.push(1, 0, 0, 0);
    weights.push(1, 0, 0, 0);
    uv.push(u / 1000, v / 1000);
    fabric.push(20);
  }
  function join(start: number, n: number, closed: boolean) {
    for (let i = 0; i < (closed ? n : n - 1); i += 1) {
      const a = start + i;
      const b = start + ((i + 1) % n);
      indices.push(a - n, b - n, a, b - n, b, a);
    }
  }

  // The gussets flatten against the wearer's back. Place the UV cut there
  // and lift the corners of the lid away from the pocket.
  function panel(rows: Panel[], color: Color, flap = false) {
    const count = 24;
    const rounded = (n: number) => Math.sign(n) * Math.abs(n) ** 0.57;
    rows.forEach(([y, w, outer, inner, light], row) => {
      const start = fabric.length;
      let u = 0;
      let previous: Vector3 | undefined;
      for (let k = 0; k <= count; k += 1) {
        const a = (k * Math.PI * 2) / count;
        const x = rounded(Math.sin(a));
        const z = rounded(Math.cos(a));
        const lift = flap ? 17 * x * x : 0;
        const fold = 1.6 * Math.sin(3 * a + id + y * 0.037);
        const p = new Vector3((w + fold) * x, y + lift, (outer + inner + (inner - outer) * z) * 0.5);
        if (previous) u += p.distanceTo(previous);
        previous = p;
        point(p, color, light * (0.92 - 0.13 * z + 0.023 * fold), u, y + lift);
      }
      if (row) join(start, count + 1, false);
      if (row === 0 || row === rows.length - 1) {
        for (let i = 1; i < count - 1; i += 1) {
          const a = start + i;
          if (row) indices.push(start, a, a + 1);
          else indices.push(start, a + 1, a);
        }
      }
    });
  }
  panel(
    [
      [988, 115, -249, -127, 0.54],
      [993, 139, -265, -114, 0.68],
      [1006, 152, -278, -106, 0.95],
      [1027, 159, -285, -104, 1],
      [1032, 160, -286, -104, 1.17],
      [1035, 158, -283, -104, 0.57],
      [1042, 158, -284, -104, 0.88],
      [1128, 158, -285, -104, 0.98],
      [1210, 153, -279, -104, 0.88],
      [1249, 149, -277, -104, 0.52],
      [1348, 139, -255, -103, 0.79],
      [1398, 108, -217, -112, 0.88],
      [1416, 74, -179, -124, 0.82],
    ],
    hide,
  );
  panel(
    [
      [1027, 89, -292, -263, 0.46],
      [1032, 111, -304, -250, 0.75],
      [1048, 119, -315, -247, 0.95],
      [1076, 122, -318, -247, 1],
      [1143, 119, -313, -249, 0.95],
      [1162, 116, -311, -248, 0.56],
      [1167, 118, -315, -246, 1.13],
      [1174, 116, -314, -247, 0.96],
      [1187, 98, -298, -254, 0.72],
      [1192, 81, -279, -259, 0.63],
    ],
    saddle,
  );
  panel(
    [
      [1244, 134, -281, -190, 0.47],
      [1248, 144, -287, -168, 1.18],
      [1252, 146, -287, -165, 0.67],
      [1256, 146, -286, -162, 0.97],
      [1340, 144, -271, -127, 1.04],
      [1379, 136, -250, -108, 1],
      [1405, 111, -221, -102, 1],
      [1420, 78, -185, -110, 0.89],
      [1423, 53, -166, -120, 0.93],
    ],
    hide,
    true,
  );

  function band(rows: Station[], side: number, color: Color, buckle: number, sew = false) {
    const centers = rows.map(([x, y, z]) => new Vector3(side * x, y, z));
    const seams: Vector3[][] = [[], []];
    let length = 0;
    rows.forEach(([, , , w, nx, ny, nz], i) => {
      const prev = centers[i - 1] ?? centers[i];
      const next = centers[i + 1] ?? centers[i];
      length += prev.distanceTo(centers[i]);
      const tangent = next.clone().sub(prev).normalize();
      const across = tangent
        .clone()
        .cross(new Vector3(side * nx, ny, nz))
        .normalize();
      const normal = across.clone().cross(tangent);
      const local = (x: number, y: number, z: number) =>
        centers[i]
          .clone()
          .addScaledVector(across, x)
          .addScaledVector(tangent, y)
          .addScaledVector(normal, z);
      const start = fabric.length;
      const lining = sew ? -6 : -4;
      const shape = [
        [-w, -2, 0.56],
        [-w, 1, 0.79],
        [-w + 2, 3, 1.24],
        [-w + 4, 3, 0.82],
        [0, 4, 1],
        [w - 4, 3, 0.82],
        [w - 2, 3, 1.24],
        [w, 1, 0.79],
        [w, -2, 0.56],
        [w - 2, lining, 0.43],
        [-w + 2, lining, 0.43],
      ];
      shape.forEach(([x, h, shade]) => point(local(x, 0, h), color, shade, x, length));
      if (i) join(start, shape.length, true);
      if (sew && i >= 5 && i <= rows.length - 2) {
        seams[0].push(local(4 - w, 0, 3.45));
        seams[1].push(local(w - 4, 0, 3.45));
      }
      if (i === buckle) {
        const r = w + 3;
        const wire = (x: number, y: number, z = 4) => [
          ...local(x, y, z).multiplyScalar(0.001).toArray(),
          0.002,
        ];
        model.cord(
          [
            wire(-r, 0),
            wire(-r, -6),
            wire(3 - r, -9),
            wire(r - 3, -9),
            wire(r, -6),
            wire(r, 6),
            wire(r - 3, 9),
            wire(3 - r, 9),
            wire(-r, 6),
            wire(-r, 0),
          ],
          metal,
          1,
          6,
        );
        model.cord([wire(-r, 0), wire(0, 0, 6), wire(r, 0)], metal, 1, 6);
      }
    });
    // Break both lines into individual saddle stitches. Their ends follow
    // the same strip as the leather, even over the crown of the shoulder.
    seams.forEach((line) => {
      let v = 0;
      line.forEach((p, i) => {
        if (!i) return;
        const q = line[i - 1];
        const distance = q.distanceTo(p);
        const count = Math.round(distance / 6.4);
        const end = (t: number) => {
          const edge = (row: Vector3[]) => row[i - 1].clone().lerp(row[i], t);
          const axis = edge(seams[1]).sub(edge(seams[0])).normalize();
          const center = edge(line);
          point(center.clone().addScaledVector(axis, -0.6), thread, 0.78, 0, v + t * distance);
          point(center.addScaledVector(axis, 0.6), thread, 0.9, 1.2, v + t * distance);
        };
        for (let k = 0; k < count; k += 1) {
          end((k + 0.13) / count);
          end((k + 0.87) / count);
          join(fabric.length - 2, 2, false);
        }
        v += distance;
      });
    });
  }

  const waist = id % 2 ? 155 : 176;
  for (const side of [-1, 1]) {
    band(
      [
        [133, 1052, -177, 13, 1, 0, 0],
        [155, 1078, -115, 13, 1, 0, -0.3],
        [waist - 4, 1104, -60, 13, 1, 0, -0.3],
        [waist, 1127, 0, 13, 1, 0, 0],
        [waist - 8, 1152, 46, 13, 1, 0, 0.5],
        [140, 1194, id % 2 ? 76 : 81, 14, 0.86, 0, 1],
        [133, 1223, 95, 15, 0.72, 0, 1],
        [129, 1240, 102, 16, 0.67, 0, 1],
        [126, 1255, 107, 19, 0.64, 0, 1],
        [121, 1280, 117, 21, 0.59, 0, 1],
        [117, 1310, 118, 22, 0.53, 0, 1],
        [117, 1349, 115, 22, 0.49, 0.17, 1],
        [119, 1386, 106, 22, 0.42, 0.34, 1],
        [122, 1411, 96, 22, 0.45, 0.45, 1],
        [124, 1435, 83, 22, 0.5, 0.67, 1],
        [126, 1448, 69, 22, 0.47, 0.96, 0.72],
        [127, 1459, 49, 22, 0.43, 1, 0.36],
        [127, 1466, 26, 22, 0.42, 1, 0.2],
        [127, 1469, 0, 22, 0.42, 1, 0],
        [127, 1466, -26, 22, 0.42, 1, -0.2],
        [126, 1459, -49, 22, 0.43, 1, -0.36],
        [123, 1449, -68, 22, 0.46, 0.95, -0.7],
        [117, 1436, -85, 21, 0.49, 0.67, -1],
        [109, 1420, -101, 20, 0.41, 0.5, -1],
        [97, 1393, -133, 19, 0.3, 0.23, -1],
        [88, 1370, -149, 18, 0.2, 0.1, -1],
      ],
      side,
      hide,
      7,
      true,
    );
    band(
      [
        [78, 1319, -257, 12, 0, 0, -1],
        [78, 1302, -274, 13, 0.13, 0, -1],
        [78, 1276, -282, 13, 0.13, 0, -1],
        [78, 1251, -284, 13, 0.13, 0, -1],
        [78, 1226, -281, 13, 0.13, 0, -1],
        [78, 1200, -281, 12, 0.13, 0, -1],
        [78, 1175, -291, 10, 0.13, 0, -1],
      ],
      side,
      saddle,
      4,
    );
  }

  // A small carrying loop is sewn into the fold behind the lid.
  band(
    [
      [-54, 1410, -149, 10, -1, 0, 0],
      [-51, 1434, -149, 10, -1, 0.24, 0],
      [-44, 1450, -149, 10, -1, 0.74, 0],
      [-32, 1460, -149, 10, -0.45, 1, 0],
      [-16, 1464, -149, 10, -0.15, 1, 0],
      [0, 1465, -149, 10, 0, 1, 0],
      [16, 1464, -149, 10, 0.15, 1, 0],
      [32, 1460, -149, 10, 0.45, 1, 0],
      [44, 1450, -149, 10, 1, 0.74, 0],
      [51, 1434, -149, 10, 1, 0.24, 0],
      [54, 1410, -149, 10, 1, 0, 0],
    ],
    1,
    hide,
    -1,
  );
}
