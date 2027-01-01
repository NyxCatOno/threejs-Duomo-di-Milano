import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Keep the original compressed image bytes. Only the static deployment changes
// the transport, and the content-addressed parts are cacheable across builds.
export default defineConfig(({ command }) => {
  if (command !== 'build') return {};
  const assets = 'public/assets';
  const manifest = {};
  const parts = [];
  const originals = [];
  for (const file of readdirSync(assets).sort()) {
    if (!/\.(png|webp)$/.test(file)) continue;
    const input = readFileSync(resolve(assets, file));
    const key = '/assets/' + file;
    const sha256 = createHash('sha256').update(input).digest('hex');
    if (input.length < 1500000) {
      manifest[key] = { bytes: input.length, urls: [key], sha256 };
      continue;
    }
    const urls = [];
    for (let start = 0; start < input.length; start += 800000) {
      const source = input.subarray(start, start + 800000);
      const id = createHash('sha256').update(source).digest('hex').slice(0, 24);
      const fileName = 'textures/' + id + '.bin';
      parts.push({ fileName, source });
      urls.push('/' + fileName);
    }
    manifest[key] = { bytes: input.length, urls, sha256 };
    originals.push(file);
  }
  const portrait = '/visitors/complexions.webp';
  const skin = readFileSync('public' + portrait);
  manifest[portrait] = {
    bytes: skin.length,
    urls: [portrait],
    sha256: createHash('sha256').update(skin).digest('hex'),
  };
  return {
    define: { __MILANO_TEXTURES__: JSON.stringify(manifest) },
    plugins: [
      {
        name: 'milano-texture-parts',
        buildStart() {
          const emitted = new Set();
          for (const part of parts) {
            if (emitted.has(part.fileName)) continue;
            emitted.add(part.fileName);
            this.emitFile({ type: 'asset', ...part });
          }
        },
        writeBundle(options) {
          // Only remove Vite's duplicate copies in the normal output directory.
          if (!options.dir || resolve(options.dir) !== resolve('dist')) return;
          for (const name of originals) unlinkSync(resolve(options.dir, 'assets', name));
        },
      },
    ],
  };
});
