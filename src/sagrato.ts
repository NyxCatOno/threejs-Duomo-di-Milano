import { portici, terrace, metro } from './streets.ts';

// Piazza del Duomo. Coordinates on the apron in metres, z positive towards
// the monument. Nested frames follow Portaluppi's stone inlay, not a street grid.
export function sagrato(c: CanvasRenderingContext2D) {
  c.save();
  c.scale(1024 / 192, 1024 / 192);
  c.translate(96, 16);
  const fill = (x: number, z: number, w: number, h: number, tone: string) => {
    c.fillStyle = tone;
    c.fillRect(x - w / 2, z - h / 2, w, h);
  };
  const grey = '#928b81',
    black = '#5f5d5a',
    white = '#dedad1',
    pearl = '#aba597',
    pink = '#a48275',
    ash = '#77746e';
  fill(0, 80, 194, 194, grey);
  fill(0, 65, 102, 114, black);
  fill(0, 65, 101.2, 113.2, pearl);
  fill(0, 65, 100.3, 112.3, grey);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 16.5;
    for (let j = 0; j < 4; j++) {
      const z = 23.75 + j * 27.5;
      const middle = i === 2 || i === 3;
      const w = 14.85,
        h = 25.86;
      const rect = (d: number, tone: string) => fill(x, z, w - d * 2, h - d * 2, tone);
      rect(0, black);
      rect(0.36, i === 0 || i === 5 ? pearl : pink);
      rect(1.05, ash);
      rect(1.59, white);
      rect(2.04, black);
      rect(2.56, grey);
      if (i === 0 || i === 5) {
        rect(3.1, pearl);
        rect(3.58, grey);
        continue;
      }
      for (const sign of [-1, 1]) {
        const centre = z + sign * 6.5;
        fill(x, centre, 9.73, 9.73, ash);
        fill(x, centre, 8.46, 8.46, black);
        fill(x, centre, 7.28, 7.28, white);
        fill(x, centre, 6.36, 6.36, ash);
        fill(x, centre, 4.91, 4.91, black);
        fill(x, centre, 3.12, 3.12, grey);
        fill(x, centre, 2.08, 2.08, white);
        fill(x, centre, 1.29, 1.29, black);
      }
      fill(x, z, 9.73, 4.6, middle ? pearl : '#b9afa0');
      // Continuous white perimeter in the Portaluppi photograph, with
      // dark narrow reveals on the two sides of the central divider.
      for (const side of [-1, 1]) {
        fill(x + side * 5.2, z, 0.36, 22.2, white);
        fill(x + side * 4.92, z, 0.19, 22.13, black);
        fill(x, z + side * 2.23, 9.72, 0.17, black);
        fill(x, z + side * 2.43, 9.72, 0.16, white);
      }
    }
  }
  fill(0.61, 107.46, 27, 25, black);
  fill(0.61, 107.46, 26.5, 24.5, white);
  fill(0.61, 107.46, 25.9, 23.9, '#764c40');
  fill(0.61, 107.46, 19.8, 19.8, '#503934');
  // The inlay also carries the sheltered paving, apron joints and wear around
  // the column bases. The expanded field keeps the same 16 texels per metre.
  const contact = (x: number, z: number, a: number, b: number, alpha: number) => {
    c.save();
    c.translate(x, z);
    c.scale(a, b);
    const spot = c.createRadialGradient(0, 0, 0.08, 0, 0, 1);
    spot.addColorStop(0, 'rgba(27,21,17,' + alpha + ')');
    spot.addColorStop(0.5, 'rgba(48,38,33,' + alpha * 0.37 + ')');
    spot.addColorStop(1, 'rgba(48,38,33,0)');
    c.fillStyle = spot;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  for (const sign of [-1, 1]) {
    contact(sign * metro.x, metro.z, metro.w + 2.28, metro.l + 2.36, 0.88);
    const mx = sign * metro.x;
    for (const end of [-1, 1]) {
      fill(mx + end * (metro.w + 0.2), metro.z, 0.165, 2 * metro.l + 0.55, black);
      fill(mx + end * (metro.w + 0.36), metro.z, 0.131, 2 * metro.l + 0.73, white);
    }
    fill(mx, metro.z + metro.l + 0.49, metro.w * 2, 0.39, black);
    fill(mx, metro.z + metro.l + 0.49, metro.w * 2, 0.243, white);
    fill(sign * 52.2, 65, 0.19, 118, black);
    fill(sign * 52.45, 65, 0.25, 118, pearl);
    for (let i = 0; i < 5; i++) {
      const z = 9 + i * 24;
      contact(sign * 50, z, 1.5, 1.5, 0.85);
      const x = sign * 52.21;
      for (let k = 0; k < 3; k++) {
        const center = z + (k - 1) * 0.77;
        fill(x, center, 0.31, 0.75, '#3d3c38');
        for (let j = -4; j <= 4; j++) fill(x, center + j * 0.075, 0.25, 0.036, '#77746f');
      }
    }
    fill(0.61 + sign * 9.4, 107.46, 0.7, 19.41, '#453532');
    contact(0.61 + sign * 8.96, 107.46, 2.77, 16, 0.7);
  }
  for (const [x, start, end, n] of portici) {
    const dir = Math.sign(x);
    const pitch = (end - start) / n;
    for (let i = 0; i < n; i++) {
      const z = start + (i + 0.5) * pitch;
      const mid = x + dir * 2.94;
      fill(mid, z, 7.31, pitch, '#615b53');
      fill(mid, z, 6.71, pitch - 0.35, '#ada394');
      fill(mid, z, 6.44, pitch - 0.56, '#7e766d');
      fill(mid, z, 6.03, pitch - 0.88, '#968d7e');
      contact(x + dir * 5.84, z, 3.1, pitch * 1.16, 0.67);
    }
    for (let i = 0; i <= n; i++) {
      const z = start + i * pitch;
      contact(x, z, 2.45, 2.51, 0.76);
      contact(x, z, 1.65, 1.65, 0.63);
    }
    fill(x - dir * 1.06, (start + end) * 0.5, 0.18, end - start, black);
    fill(x - dir * 1.36, (start + end) * 0.5, 0.36, end - start, pearl);
  }
  for (let i = 0; i < terrace.count; i++) {
    const z = terrace.start + i * terrace.pitch;
    contact(terrace.x, z, 3.32, 3.91, 0.55);
    for (const side of [-1, 1]) {
      for (const sign of [-1, 1]) contact(terrace.x + side * 0.837, z + sign * 0.897, 0.84, 1.08, 0.64);
    }
  }
  for (let i = 0; i < 20; i++) contact(-45 + 3.84 * i, 171.94, 5.5, 3.53, 0.4);
  // All clamped edges fade back to the base stone colour.
  fill(0, -15, 192, 2, grey);

  c.restore();
}

// A separate repeating sheet keeps individual joints legible at walking height.
export function granite(c: CanvasRenderingContext2D) {
  let state = 2391;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.fillStyle = '#575550';
  c.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 24; j++) {
    const y = (j * 1024) / 24;
    let x = -random() * 72;
    while (x < 1024) {
      const width = 60 + Math.floor(random() * 55);
      const tone = 199 + Math.floor(random() * 34);
      c.fillStyle = 'rgb(' + tone + ',' + (tone - 1) + ',' + (tone - 3) + ')';
      c.beginPath();
      c.roundRect(x + 0.31, y + 0.33, width - 0.62, 1024 / 24 - 0.66, random() * 1.8 + 0.3);
      c.fill();
      c.strokeStyle = '#e4e1dc';
      c.lineWidth = 0.33;
      c.stroke();
      if (random() < 0.095) {
        c.strokeStyle = '#868481';
        c.beginPath();
        const b = x + random() * width * 0.64;
        c.moveTo(b, y);
        for (let k = 1; k <= 9; k++) c.lineTo(b + k * 1.1 + random() * 6, y + 4.68 * k);
        c.stroke();
      }
      x += width;
    }
  }
}
