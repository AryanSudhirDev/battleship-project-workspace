import assert from 'node:assert/strict';
import createGame from './dist/engine.mjs';

const engine = await createGame();
const start = (seed, twoPlayers = false) => {
  assert.equal(engine._game_start(seed, Number(twoPlayers)), 1);
  return state();
};
const state = () => JSON.parse(engine.ccall('game_state', 'string', [], []));
const fire = (row, column) => engine._game_fire(row, column);

const layouts = new Set();
for (let seed = 0; seed < 100; seed++) {
  let current = start(seed);
  assert.equal(current.boards[0].cells, '.'.repeat(100));
  assert.equal(fire(-1, 0), 0);
  assert.equal(fire(0, 10), 0);
  assert.equal(state().boards[0].shots, 0);
  for (let index = 0; index < 100 && current.winner === -1; index++) {
    assert.equal(fire(Math.floor(index / 10), index % 10), 1);
    current = state();
    const before = current.boards[0];
    assert.equal(fire(Math.floor(index / 10), index % 10), 0);
    assert.deepEqual(state().boards[0], before);
  }
  current = state();
  assert.equal(current.winner, 0);
  assert.equal(current.boards[0].sunk, 8);
  assert.equal(current.boards[0].hits, 24);
  assert.equal([...current.boards[0].cells].filter(mark => mark === 'X').length, 24);
  const finished = current.boards[0];
  assert.equal(fire(9, 9), 0);
  assert.deepEqual(state().boards[0], finished);
  layouts.add(finished.cells);
}
assert.ok(layouts.size > 90);

start(42, true);
assert.equal(fire(0, 0), 1);
assert.equal(state().player, 1);
assert.equal(state().boards[1].cells, '.'.repeat(100));
assert.equal(fire(-1, 0), 0);
assert.equal(state().player, 1);
assert.equal(fire(0, 0), 1);
assert.equal(state().player, 0);
assert.equal(fire(0, 0), 0);
assert.equal(state().player, 0);
for (let index = 1; index < 100 && state().winner === -1; index++) {
  for (let turn = 0; turn < 2 && state().winner === -1; turn++) {
    const player = state().player;
    assert.equal(fire(Math.floor(index / 10), index % 10), 1);
    assert.equal(state().player, state().winner === -1 ? 1 - player : player);
  }
}
assert.notEqual(state().winner, -1);
assert.equal(state().boards[state().winner].sunk, 8);

const original = start(123);
fire(0, 0);
assert.deepEqual(start(123), original);
// Replacing a round repeatedly also exercises linked-list cleanup in the bridge.
for (let index = 0; index < 1000; index++) start(index, index % 2 === 0);
engine._game_destroy();
console.log('GUI WebAssembly checks passed: 100 fleets, both modes, turn isolation, invalid/repeated shots, winning, restart, cleanup.');
