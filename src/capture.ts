import type { createEngine } from './engine.ts';
export async function photograph(
  e: Awaited<ReturnType<typeof createEngine>>,
  size: number,
  draw: () => void,
  restore: () => void,
  progress: (n: number) => void,
) {
  const out = document.createElement('canvas');
  out.width = size;
  out.height = (size * 9) / 16;
  const ctx = out.getContext('2d', { alpha: false })!;
  const { camera, renderer } = e;
  const shift = camera.projectionMatrix.elements[9];
  const parts = size / 1920;
  const w = 1920,
    h = 1080,
    border = 46;
  const samples = [
    [-0.25, 0.25],
    [0.25, -0.25],
  ];
  try {
    await new Promise(requestAnimationFrame);
    renderer.setDrawingBufferSize(w + border * 2, h + border * 2, 1);
    draw();
    for (let y = 0; y < parts; y += 1)
      for (let x = 0; x < parts; x += 1) {
        for (const [i, [sx, sy]] of samples.entries()) {
          await new Promise(requestAnimationFrame);
          camera.setViewOffset(
            out.width,
            out.height,
            x * w + sx - border,
            y * h + sy - border,
            w + 2 * border,
            h + 2 * border,
          );
          camera.projectionMatrix.elements[9] += (shift * out.height) / (h + border * 2);
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
          draw();
          ctx.globalAlpha = 1 / (i + 1);
          ctx.drawImage(renderer.domElement, border, border, w, h, x * w, y * h, w, h);
        }
        progress(Math.round(((y * parts + x + 1) / parts ** 2) * 100));
        await new Promise(requestAnimationFrame);
      }
    const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG encoding failed');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Milano-' + size + '-' + Date.now() + '.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } finally {
    camera.clearViewOffset();
    restore();
    out.width = 0;
  }
}
