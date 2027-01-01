// Piazza del Duomo. Coordinates on the apron in metres, z positive towards
// the monument. Nested frames follow Portaluppi's stone inlay, not a street grid.
export function sagrato(c: CanvasRenderingContext2D) {
  c.save();
  c.scale(8, 8);
  c.translate(64, 0);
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
  fill(0, 64, 130, 130, grey);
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
      fill(x, z, 9.73, 4.6, middle ? pearl : '#c2bbad');
    }
  }
  fill(0.61, 107.46, 27, 25, black);
  fill(0.61, 107.46, 26.5, 24.5, white);
  fill(0.61, 107.46, 25.9, 23.9, '#764c40');
  fill(0.61, 107.46, 19.8, 19.8, '#503934');
  // The outside of the texture clamps to plain granite beyond the forecourt.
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
