type TextureEntry = { bytes: number; urls: string[]; sha256: string };
type Manifest = Record<string, TextureEntry>;
declare const __MILANO_TEXTURES__: Manifest;
export const manifest: Manifest = typeof __MILANO_TEXTURES__ === 'undefined' ? {} : __MILANO_TEXTURES__;

// The public snapshot holds the same compressed images as the deployed site.
// Never send the active camera URL or credentials to the secondary origin.
const mirror =
  'https://raw.githubusercontent.com/NyxCatOno/threejs-Duomo-di-Milano/058f6f02db164a9b598cdd66a6289203e4e7e194/public';

async function request(url: string, signal: AbortSignal) {
  const response = await fetch(url, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if ([408, 504, 524].includes(response.status)) {
    throw new DOMException('HTTP ' + response.status, 'TimeoutError');
  }
  if (!response.ok) throw Error(url + ' HTTP ' + response.status);
  return response.arrayBuffer();
}

async function checked(url: string, entry: TextureEntry, parts: ArrayBuffer[]) {
  const blob = new Blob(parts, { type: url.endsWith('.png') ? 'image/png' : 'image/webp' });
  if (blob.size !== entry.bytes) throw Error('Incomplete texture ' + url);
  // SubtleCrypto is available on HTTPS and localhost. The mirror always requires it.
  if (globalThis.crypto?.subtle) {
    const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    const hex = Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('');
    if (hex !== entry.sha256) throw Error('Texture checksum mismatch ' + url);
  }
  return blob;
}

export async function textureBytes(url: string, entry = manifest[url]) {
  if (!entry) {
    const response = await fetch(url);
    if (!response.ok) throw Error(url + ' HTTP ' + response.status);
    return response.blob();
  }
  for (const wait of [6500, 30000]) {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(new DOMException('Timed out', 'TimeoutError')),
      wait,
    );
    try {
      const parts = await Promise.all(entry.urls.map((part) => request(part, controller.signal)));
      return await checked(url, entry, parts);
    } catch (error) {
      const timedOut =
        controller.signal.reason?.name === 'TimeoutError' ||
        (error instanceof DOMException && error.name === 'TimeoutError');
      controller.abort();
      if (wait === 30000) throw error;
      if (timedOut && globalThis.crypto?.subtle) {
        try {
          const original = await request(mirror + url, AbortSignal.timeout(20000));
          return await checked(url, entry, [original]);
        } catch {
          // Blocked mirror, stale snapshot or unreliable transfer. Retry the primary.
        }
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw Error('Unable to load ' + url);
}
