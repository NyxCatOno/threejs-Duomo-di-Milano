// One draw per type of glazing. The daylight atlas is painted in local UVs;
// reflected sky and the evening lights are evaluated in world space.
export function glazing(c: CanvasRenderingContext2D, store = false) {
  let state = 479;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let id = 0; id < 16; id++) {
    c.save();
    c.translate((id % 4) * 256, Math.floor(id / 4) * 256);
    c.beginPath();
    c.rect(0, 0, 256, 256);
    c.clip();
    const rect = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const glass = c.createLinearGradient(0, 0, 0, 256);
    glass.addColorStop(0, store ? '#422d1c' : ['#648092', '#485258', '#7b8b90', '#465761'][id % 4]);
    glass.addColorStop(1, store ? '#201812' : '#211f1c');
    rect(0, 0, 256, 256, glass);
    if (store) {
      for (let k = 0; k < 3; k++) {
        const y = 78 + k * 61;
        rect(0, y + 40, 256, 6, '#120f0c');
        rect(0, y + 40, 256, 1, '#b58959');
        for (let j = 0; j < 4; j++) {
          const x = 10 + j * 63,
            height = 12 + random() * 26;
          rect(
            x,
            y + 39 - height,
            33,
            height,
            ['#ad805b', '#685a4a', '#c5ae8f', '#302c2d'][Math.floor(random() * 4)],
          );
          rect(x + 22, y + 39 - height, 11, height, '#0004');
          rect(x + 3, y + 43 - height, 14, 1, '#ffe1b4');
          const light = c.createRadialGradient(x + 17, y, 1, x + 17, y, 50);
          light.addColorStop(0, '#ffca78a8');
          light.addColorStop(1, '#ffe4b000');
          rect(x - 33, y - 50, 100, 100, light);
        }
      }
      rect(0, 0, 256, 52, '#1c1b18');
      rect(0, 3, 256, 2, '#b8975e');
      rect(0, 46, 256, 2, '#916a42');
      c.font = '17px Georgia, serif';
      c.textAlign = 'center';
      c.fillStyle = '#efcf94';
      c.fillText(
        [
          'G I O I E L L I',
          'M I L A N O',
          'C A F F È',
          'L I B R E R I A',
          'M O D A',
          'P E L L E T T E R I A',
          'G A L L E R I A',
          'O R O L O G I',
        ][id % 8],
        128,
        32,
        215,
      );
      for (let i = 0; i <= 4; i++) rect(i * 64 - 4, 52, 7, 204, '#251f1a');
    } else {
      // Curtains, reflections of cornices and occasionally partly drawn blinds.
      const fall = random();
      for (let j = 0; j < 8; j++) {
        const h = 26 + Math.floor(random() * 88);
        rect(j * 35, 211 - h, 36, h + 52, '#c9af9438');
        rect(j * 35, 211 - h, 36, 3, '#efe1bb5c');
        for (let y = 0; y < 4; y++) rect(j * 35 + 6, 219 - h + 18 * y, 10, 13, '#19140f24');
      }
      for (let i = 0; i < 64; i++) {
        const x = i * 4;
        if (Math.abs(x - 128) < 48 + random() * 12 + fall * 75) continue;
        rect(x, 0, 4, 256, 'rgba(211,193,168,' + (0.21 + 0.21 * Math.sin(x * 0.52)) + ')');
      }
      if (id % 3 === 0)
        for (let i = 0; i < 5 + id; i++) {
          rect(0, 6 * i, 256, 5, '#997a57');
          rect(0, 6 * i, 256, 1, '#ddc2a6');
        }
      const frame = ['#493a2e', '#352e28', '#302d27', '#53463b'][id % 4];
      for (const x of [0, 121, 242]) {
        rect(x, 0, 14, 256, frame);
        rect(x + 2, 0, 2, 256, '#9d8f7e');
      }
      for (const y of [0, 64, 128, 192, 250]) {
        rect(0, y, 256, 6, frame);
        rect(0, y + 4, 256, 1, '#afa492');
      }
    }
    for (let i = 0; i < 34; i++) {
      c.strokeStyle = 'rgba(15,11,9,' + 0.085 * (1 - i / 35) + ')';
      c.strokeRect(i / 2, i, 256 - i, 256 - i * 1.25);
    }
    c.restore();
  }
}
