// The two alternating fields and the small diagonal insets are drawn from
// Gerda Arendt, W178827655, and Zairon, W84447516. Coordinates are relative
// to a field of 512 units. Physical pitch is estimated from the aisle width.
import { repeat, tau } from './masonry.ts';

const pink = '#e4d4c5';
const arzo = '#995536';
const dark = '#27242a';
const line = '#50433b';

export function pavement(c: CanvasRenderingContext2D, stone: CanvasImageSource) {
  const dot = (x: number, y: number, r: number, colour: string) => {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fillStyle = colour;
    c.fill();
  };
  const trace = (path: string, colour: string) => {
    c.fillStyle = colour;
    c.fill(new Path2D(path));
  };
  function radial(count: number, run: (i: number) => void) {
    c.save();
    repeat(count, (i) => {
      run(i);
      c.rotate(tau / count);
    });
    c.restore();
  }
  const square = (r: number, colour: string) => {
    c.fillStyle = colour;
    c.fillRect(-r, -r, r * 2, r * 2);
  };
  function bloom(red: boolean) {
    dot(0, 0, red ? 43 : 27, dark);
    if (red) {
      dot(0, 0, 34, pink);
      radial(8, () => dot(0, -23.5, 6.7, arzo));
    }
    dot(0, 0, 10, dark);
    dot(0, 0, 5.5, arzo);
    c.rotate(tau / 16);
    radial(8, () => {
      c.save();
      if (red) dot(0, -103, 3.1, dark);
      c.translate(0, red ? -50 : -22);
      if (!red) c.scale(1.12, 1.24);
      trace(
        'M0 0 Q-5 -13 -14 -18 L-8 -17 Q-9 -32 -18 -36 Q-10 -39 -5 -31 L0 -43 L5 -31 Q11 -39 18 -36 Q9 -32 8 -17 L14 -18 Q6 -13 0 0Z',
        arzo,
      );
      if (red) trace('M0 -6 Q-5 -32 0 -30 Q5 -32 0 -6Z', pink);
      c.restore();
    });
  }
  function shell() {
    // Four Arzo lobes at the seams form matching fans, never a partial petal.
    dot(0, -224, 111, dark);
    dot(0, -224, 103, pink);
    dot(0, -224, 83, arzo);
    radial(1, () => {
      c.translate(0, -185);
      for (let i = -3; i <= 3; i += 1) {
        c.save();
        c.rotate(i * 0.32);
        const length = 111 - i * i * 3.7;
        c.scale(1, length / 110);
        trace('M0 0 C-2 -43 -18 -83 -13 -100 Q0 -121 13 -100 C18 -83 2 -43 0 0Z', pink);
        c.restore();
      }
    });
  }
  function rosette() {
    square(197, dark);
    square(184, pink);
    square(171, arzo);
    square(151, pink);
    radial(4, () => {
      trace('M-96 -172 H-187 V-237 H-90 Q-111 -202 -96 -172Z', dark);
      trace('M-112 -180 H-176 V-226 H-108 Q-118 -201 -112 -180Z', pink);
      shell();
    });
    const heart = (s: number, tint: string) => {
      c.save();
      c.scale(s, s);
      square(102, tint);
      radial(4, () => {
        dot(-94, -94, 46, tint);
        trace('M-114 -79 L-60 -121 L0 -182 L60 -121 L114 -79Z', tint);
      });
      c.restore();
    };
    heart(1.16, dark);
    heart(1, pink);
    bloom(true);
  }
  function quatrefoil() {
    square(188, dark);
    dot(0, 0, 178, pink);
    radial(4, () => dot(165, 165, 14, pink));
    for (const [r, radius, ink] of [
      [100, 60, dark],
      [97, 46, pink],
    ] as const) {
      dot(0, 0, r, ink);
      radial(8, () => dot(0, -r, radius, ink));
    }
    bloom(false);
  }
  function inset() {
    square(58, dark);
    dot(0, 0, 41, arzo);
    radial(4, () => {
      dot(0, -19, 15.5, pink);
      trace('M0 0 L-2 -8 L0 -25 L2 -8Z', arzo);
    });
  }
  c.fillStyle = pink;
  c.fillRect(0, 0, 1024, 1024);
  repeat(9, (k) => {
    const i = k % 3;
    const j = Math.floor(k / 3);
    c.save();
    c.translate(i * 512, j * 512);
    if ((i + j) % 2) quatrefoil();
    else rosette();
    c.restore();
  });
  repeat(4, (k) => {
    c.save();
    c.translate(256 + 512 * (k % 2), 256 + 512 * Math.floor(k / 2));
    inset();
    c.restore();
  });
  // Bake the blue-grey veins into the diffuse map once. Separate pieces
  // run along the two stone axes. Align their seams with the inlaid grid.
  c.save();
  c.globalCompositeOperation = 'multiply';
  repeat(64, (k) => {
    const i = k % 8,
      j = Math.floor(k / 8);
    const n = (i * 17 + j * 7 + i * j * 5) % 11;
    const index = [0, 2, 4, 5, 5, 2, 3, 4, 1, 2, 5][n];
    c.save();
    c.translate(64 + i * 128, 64 + j * 128);
    if ((i + 2 * j) % 5 === 0) c.rotate(tau / 4);
    if (j % 2) c.scale(1, -1);
    c.globalAlpha = [0.63, 0.47, 0.86, 0.58, 0.82, 0.76][index];
    c.drawImage(stone, (index % 3) * 256, Math.floor(index / 3) * 256, 256, 256, -64, -64, 128, 128);
    c.restore();
  });
  c.restore();
  c.globalAlpha = 0.38;
  c.fillStyle = line;
  repeat(4, (k) => {
    c.fillRect(128 + k * 256, 0, 0.45, 1024);
    c.fillRect(0, 128 + k * 256, 1024, 0.45);
  });
}
