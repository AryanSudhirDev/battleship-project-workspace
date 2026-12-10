import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const origin = new URL(process.argv[2]);
assert.equal(origin.protocol, 'https:');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
for (const file of ['index.html', 'game.css', 'game.mjs', 'favicon.svg', 'engine.mjs', 'engine.wasm']) {
  const response = await fetch(new URL(file === 'index.html' ? '/' : file, origin));
  assert.equal(response.status, 200, `${file} did not load`);
  const actual = Buffer.from(await response.arrayBuffer());
  const expected = await readFile(new URL(`../web/dist/${file}`, import.meta.url));
  assert.equal(hash(actual), hash(expected), `${file} differs from the tested build`);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  if (file === 'index.html') assert.match(response.headers.get('content-security-policy'), /wasm-unsafe-eval/);
  if (file === 'engine.wasm') assert.match(response.headers.get('content-type'), /application\/wasm/);
  console.log(`${file}: HTTP 200, matches local build`);
}
console.log('Hosted files and response headers passed.');
