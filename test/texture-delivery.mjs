import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { textureBytes } from '../src/textureBytes.ts';

const path = '/assets/example.webp';
const entry = {
  bytes: 4,
  urls: [path],
  sha256: createHash('sha256').update('abcd').digest('hex'),
};
const original = () => new Response('abcd');
const timeout = () => new Response(null, { status: 524 });
const wrong = () => new Response('bad!');
const offline = () => {
  throw new TypeError('unavailable');
};
const scenarios = [
  ['direct delivery', [original], 0],
  ['primary network failure', [offline, original], 0],
  ['primary checksum mismatch', [wrong, original], 0],
  ['gateway timeout', [timeout, original], 1],
  ['blocked mirror', [timeout, offline, original], 1],
  ['bad mirror checksum', [timeout, wrong, original], 1],
];

for (const [name, replies, mirrorRequests] of scenarios) {
  test('texture delivery · ' + name, async (t) => {
    const requests = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      const reply = replies[requests.length];
      requests.push({ url, options });
      return reply();
    });
    const bytes = await textureBytes(path, entry);
    assert.equal(await bytes.text(), 'abcd');
    assert.equal(requests.length, replies.length);
    const mirror = requests.filter(({ url }) => url !== path);
    assert.equal(mirror.length, mirrorRequests);
    for (const { url, options } of mirror) {
      assert.match(
        url,
        /^https:\/\/raw\.githubusercontent\.com\/NyxCatOno\/threejs-Duomo-di-Milano\/[a-f0-9]{40}\/public\/assets\/example\.webp$/,
      );
      assert.equal(options.credentials, 'omit');
      assert.equal(options.referrerPolicy, 'no-referrer');
    }
  });
}
test('texture delivery · reassemble parts in order', async (t) => {
  t.mock.method(globalThis, 'fetch', async (part) => new Response(part));
  const bytes = await textureBytes(path, { ...entry, urls: ['ab', 'cd'] });
  assert.equal(await bytes.text(), 'abcd');
});
test('texture delivery · never return a damaged image', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => wrong());
  await assert.rejects(textureBytes(path, entry), /checksum mismatch/);
});
