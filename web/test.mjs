import assert from 'node:assert/strict';
import createGame from './dist/battleship.mjs';

async function run(lines) {
  let output = '';
  let complete;
  const finished = new Promise(resolve => { complete = resolve; });
  globalThis.battleshipReadLine = async () => lines.shift() ?? 'Q';
  await createGame({
    preRun: [module => module.FS.init(null, byte => {
      if (byte !== null) output += String.fromCharCode(byte);
    }, byte => {
      if (byte !== null) output += String.fromCharCode(byte);
    })],
    onExit: code => { assert.equal(code, 0); complete(); },
  });
  await finished;
  return output;
}

const shots = [];
for (const row of 'ABCDEFGHIJ') {
  for (let column = 1; column <= 10; column++) shots.push(`${row}${column}`);
}

const solo = await run(['1', 'bad', 'A1', 'A1', ...shots.slice(1), 'Q']);
assert.match(solo, /Enter a row A-J/);
assert.match(solo, /already fired there/);
assert.match(solo, /You sank the whole fleet in /);
assert.equal((solo.match(/You sank the /g) ?? []).length, 9);
assert.equal((solo.match(/Hit!/g) ?? []).length, 24);
assert.match(solo, /8 ships:/);
assert.match(solo, /Hits: 0\/24 \| Ships sunk: 0\/8/);
assert.match(solo, /Thanks for playing!/);

const numberFirstShots = shots.map(shot => shot.slice(1) + shot[0]);
const numberFirst = await run(['1', ...numberFirstShots, 'Q']);
assert.equal((numberFirst.match(/Hit!/g) ?? []).length, 24);
assert.equal((numberFirst.match(/You sank the /g) ?? []).length, 9);
assert.match(numberFirst, /You sank the whole fleet in /);
assert.doesNotMatch(numberFirst, /Enter a row A-J/);

const versus = await run(['2', 'bad', 'A1', 'A1', 'A1', 'B1', 'A1', 'B1',
  ...shots.flatMap(shot => [shot, shot]), 'Q']);
assert.match(versus, /Enter a row[^]*?Player 1 shot:/);
assert.match(versus, /You already fired there[^]*?Player 1 shot:/);
assert.match(versus, /You already fired there[^]*?Player 2 shot:/);
assert.match(versus, /Player 1: (Hit!|Miss!)/);
assert.match(versus, /Player 2: (Hit!|Miss!)/);
assert.match(versus, /Player [12] wins in /);
assert.match(versus, /The other target grid/);
assert.match(await run(['2', 'Q', 'Q']), /Thanks for playing!/);

const turns = await run(['2', 'A1', 'A1', 'A1', 'K1', 'Q', 'Q']);
const firstPlayerTurns = turns.split("Player 1's target grid\n").slice(1);
const secondPlayerTurns = turns.split("Player 2's target grid\n").slice(1);
assert.equal(firstPlayerTurns.length, 4);
assert.equal(secondPlayerTurns.length, 1);
assert.match(secondPlayerTurns[0], /A   \./);
for (const turn of firstPlayerTurns.slice(1)) {
  assert.match(turn, /A   [oX]/);
  assert.match(turn, /Shots fired: 1 \| Hits: [01]\/24 \| Ships sunk: 0\/8/);
}
assert.match(firstPlayerTurns[2], /You already fired there[^]*?Player 1 shot:/);
assert.match(firstPlayerTurns[3], /Enter a row A-J[^]*?Player 1 shot:/);
console.log('WebAssembly tests passed: solo, two-player, invalid input, repeated turns, and quit.');

// Exercise the page's real input/output adapter with a small DOM substitute.
const output = { textContent: '', append(text) { this.textContent += text; } };
const form = { hidden: true, addEventListener(event, handler) { this[event] = handler; } };
const input = { value: '', disabled: true, focus() {} };
const send = { disabled: true };
const restart = { hidden: true, addEventListener() {} };
const elements = { '#output': output, '#input-form': form, '#input': input, '#send': send, '#restart': restart };
globalThis.document = {
  querySelector: selector => elements[selector],
  createTextNode: text => text,
  body: { scrollHeight: 0 },
};
globalThis.window = { scrollTo() {} };
globalThis.requestAnimationFrame = callback => setImmediate(callback);
await import('./dist/terminal.mjs');
async function waitFor(predicate) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (predicate()) return;
    await new Promise(resolve => setTimeout(resolve, 1));
  }
  assert.fail('Terminal did not reach the expected input/output state.');
}
async function submit(line) {
  await waitFor(() => !input.disabled);
  input.value = line;
  form.submit({ preventDefault() {} });
}
await waitFor(() => output.textContent.endsWith('Choice: '));
assert.equal(form.hidden, false);
assert.equal(send.disabled, false);
await submit('1');
await waitFor(() => output.textContent.endsWith('Your shot: '));
await submit('1A');
await waitFor(() => !input.disabled);
await submit('A1');
await waitFor(() => output.textContent.includes('already fired there'));
assert.match(output.textContent, /Your shot: 1A\n/);
assert.match(output.textContent, /Your shot: A1\n/);
assert.match(output.textContent, /Shots fired: 1[^]*?You already fired there\. Choose another square\.\nYour shot: $/);
await submit('Q');
await waitFor(() => output.textContent.endsWith('Choice: '));
await submit('Q');
await waitFor(() => !restart.hidden);
assert.equal(form.hidden, true);
assert.equal(send.disabled, true);
assert.match(output.textContent, /Thanks for playing!/);
console.log('Terminal adapter checks passed: prompts, echoed input, repeated shots, and exit.');
