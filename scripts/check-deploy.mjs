import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const origin = new URL(process.argv[2]);
assert.equal(origin.protocol, 'https:');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
for (const file of ['index.html', 'terminal.css', 'terminal.mjs', 'battleship.mjs', 'battleship.wasm']) {
  const response = await fetch(new URL(file === 'index.html' ? '/' : file, origin));
  assert.equal(response.status, 200, `${file} did not load`);
  const actual = Buffer.from(await response.arrayBuffer());
  const expected = await readFile(new URL(`../web/dist/${file}`, import.meta.url));
  // Netlify adds a hosting comment to production HTML. Comments do not affect the game.
  const normalize = bytes => file === 'index.html'
    ? Buffer.from(bytes.toString('utf8').replace(/<!--[\s\S]*?-->\n?/g, '')) : bytes;
  assert.equal(hash(normalize(actual)), hash(normalize(expected)), `${file} differs from the tested build`);
  if (file === 'index.html') assert.ok(!actual.toString().includes('/.netlify/scripts/hud'), 'Unexpected public badge script');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  if (file === 'index.html') assert.match(response.headers.get('content-security-policy'), /wasm-unsafe-eval/);
  if (file === 'battleship.wasm') assert.match(response.headers.get('content-type'), /application\/wasm/);
  console.log(`${file}: HTTP 200, matches local build${file === 'index.html' ? ' (HTML comments ignored)' : ''}`);
}
console.log('Hosted files and response headers passed.');
