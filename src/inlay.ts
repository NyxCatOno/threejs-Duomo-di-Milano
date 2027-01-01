import { repeat, PI, tau, cos, sin } from './masonry.ts';

// Original polychrome pavement study, with a Savoy cross at the octagon.
// The four municipal emblems still require measured contours.
export function inlay(c: CanvasRenderingContext2D) {
  c.translate(512, 512);
  const ivory = '#e6d3b4',
    black = '#352f2a',
    red = '#862e26',
    ochre = '#bd8944',
    green = '#426159';
  function ring(r: number, color: string, n = 144) {
    c.beginPath();
    repeat(n, (i) => c.lineTo(cos((tau * (i + 0.5)) / n) * r, sin((tau * (i + 0.5)) / n) * r));
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  ring(554, ivory);
  ring(505, black);
  ring(495, ochre);
  ring(476, red);
  ring(465, ivory);
  repeat(64, (i) => {
    c.rotate(tau / 64);
    c.fillStyle = i % 2 ? red : green;
    c.beginPath();
    c.moveTo(-16, 438);
    c.lineTo(0, 462);
    c.lineTo(16, 438);
    c.lineTo(0, 414);
    c.fill();
    c.fillStyle = ivory;
    c.fillRect(-3, 434, 6, 6);
  });
  ring(406, black);
  ring(397, ochre);
  ring(384, green);
  repeat(24, (i) => {
    c.rotate(tau / 24);
    c.save();
    c.translate(0, 301);
    c.scale(0.43, 1.08);
    ring(74, ochre);
    ring(66, ivory);
    ring(36, i % 2 ? green : red);
    c.restore();
  });
  ring(275, black, 8);
  ring(261, ivory, 8);
  ring(250, ochre);
  ring(240, black);
  ring(222, '#425267');
  c.beginPath();
  c.moveTo(-134, -120);
  c.lineTo(134, -120);
  c.bezierCurveTo(138, 86, 109, 123, 0, 181);
  c.bezierCurveTo(-109, 123, -138, 86, -134, -120);
  c.fillStyle = red;
  c.fill();
  c.strokeStyle = ochre;
  c.lineWidth = 10;
  c.stroke();
  c.fillStyle = ivory;
  c.fillRect(-22, -114, 44, 272);
  c.fillRect(-126, -31, 252, 43);
  c.fillStyle = ochre;
  c.fillRect(-95, -154, 190, 26);
  repeat(7, (i) => c.fillRect(-94 + i * 29, -172, 12, 25));
  // Fine tessera joints and non-uniform grain, independent of scene generation order.
  repeat(206, (i) => {
    c.fillStyle = 'rgba(35,22,14,.27)';
    c.fillRect(-514 + i * 5, -514, 0.65, 1028);
    c.fillRect(-514, -514 + i * 5, 1028, 0.65);
    repeat(206, (j) => {
      const r = sin(i * 42.33 + j * 7.49) * 2174.39;
      c.fillStyle = r % 1 > 0.5 ? 'rgba(251,237,213,.094)' : 'rgba(38,27,20,.059)';
      c.fillRect(-514 + i * 5, -514 + j * 5, 4.5, 4.5);
    });
  });
}
export function fan(c: CanvasRenderingContext2D) {
  c.fillStyle = '#7f644b';
  c.fillRect(0, 0, 1024, 1024);
  c.translate(512, 1024);
  c.scale(1, 2);
  repeat(18, (i) => {
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 505, PI + (PI * i) / 18, PI + (PI * (i + 1)) / 18);
    c.fillStyle = i % 2 ? '#695745' : '#947c56';
    c.fill();
    c.strokeStyle = '#e8be77';
    c.lineWidth = 4;
    c.stroke();
  });
  [461, 368, 241, 155, 94].forEach((r, i) => {
    c.beginPath();
    c.arc(0, 0, r, PI, tau);
    c.strokeStyle = i % 2 ? '#39332d' : '#e3c382';
    c.lineWidth = i % 2 ? 21 : 12;
    c.stroke();
  });
  repeat(25, (i) => {
    const a = PI + (i * PI) / 24;
    c.beginPath();
    c.arc(421 * cos(a), 421 * sin(a), 18, 0, tau);
    c.fillStyle = '#ceb180';
    c.fill();
  });
}
