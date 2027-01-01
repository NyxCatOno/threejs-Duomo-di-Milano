import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import config from '../vite.config.mjs';

const { define } = config({ command: 'build' });
const manifest = JSON.parse(define.__MILANO_TEXTURES__);
const scripts = readdirSync('dist/assets')
  .filter((name) => name.endsWith('.js'))
  .map((name) => readFileSync('dist/assets/' + name, 'utf8'))
  .join('\n');
const files = new Set();
let bytes = 0;
for (const [path, entry] of Object.entries(manifest)) {
  assert.ok(scripts.includes(path), 'Missing image ' + path);
  const original = readFileSync('public' + path);
  const parts = entry.urls.map((url) => {
    assert.ok(scripts.includes(url), 'Missing part ' + url);
    if (url.startsWith('/textures/')) files.add(url);
    return readFileSync('dist' + url);
  });
  assert.equal(entry.sha256, createHash('sha256').update(original).digest('hex'));
  assert.ok(scripts.includes(entry.sha256));
  assert.equal(entry.bytes, original.length);
  assert.ok(Buffer.concat(parts).equals(original), 'Bytes changed for ' + path);
  bytes += original.length;
}
assert.ok(bytes > 0);
assert.equal(files.size, readdirSync('dist/textures').length);
console.log(Object.keys(manifest).length, 'textures,', files.size, 'parts,', bytes, 'bytes identical');
