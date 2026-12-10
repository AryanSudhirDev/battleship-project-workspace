import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

// Test the real UI module and C++ engine together. This is a DOM test, not a visual browser test.
const html = await readFile(new URL('./dist/index.html', import.meta.url), 'utf8');
const dom = new JSDOM(html, { url: 'https://battleship.test/' });
globalThis.document = dom.window.document;
globalThis.window = dom.window;
dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; };
const $ = selector => document.querySelector(selector);
if (process.argv.includes('--load-error')) {
  const originalCrypto = globalThis.crypto;
  const originalError = console.error;
  const failure = new Error('Simulated startup failure');
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { getRandomValues() { throw failure; } } });
  console.error = error => { assert.equal(error, failure); };
  try {
    await import('./dist/game.mjs');
    assert.equal($('#retry').hidden, false);
    assert.match($('#result-title').textContent, /could not load/);
    assert.match($('#mobile-result').textContent, /Could not load/);
    assert.equal(document.querySelectorAll('.cell:disabled').length, 100);
    assert.equal($('#new-game').disabled, true);
    console.log('UI failure check passed: clear loading error, disabled board, reload action.');
  } finally {
    Object.defineProperty(globalThis, 'crypto', { configurable: true, value: originalCrypto });
    console.error = originalError;
    dom.window.close();
  }
} else {
  await import('./dist/game.mjs');

  assert.equal(document.querySelectorAll('.cell').length, 100);
  assert.equal(document.querySelectorAll('.cell:disabled').length, 0);
  assert.equal($('#shots').textContent, '0');
  assert.equal($('#solo').getAttribute('aria-pressed'), 'true');
  $('[data-coordinate="B2"]').click();
  assert.equal($('#shots').textContent, '1');
  assert.equal($('[data-coordinate="B2"]').disabled, true);
  assert.match($('#result-title').textContent, /B2: (Hit!|Miss)/);
  assert.equal($('#mobile-result').textContent.startsWith($('#result-title').textContent), true);
  $('[data-coordinate="B2"]').click();
  assert.equal($('#shots').textContent, '1');

  $('#new-game').click();
  assert.equal($('#restart-dialog').open, true);
  $('#cancel-restart').click();
  assert.equal($('#shots').textContent, '1');
  $('#versus').click();
  assert.equal($('#restart-dialog').open, true);
  $('#confirm-restart').click();
  assert.equal($('#shots').textContent, '0');
  assert.equal($('#versus').getAttribute('aria-pressed'), 'true');
  assert.match($('#board-title').textContent, /Player 1/);
  $('[data-coordinate="A1"]').click();
  assert.equal($('#handoff').open, true);
  assert.match($('#handoff-title').textContent, /Player 2/);
  assert.match($('#handoff-result').textContent, /Player 1: A1/);
  assert.equal($('#shots').textContent, '0');
  // Even programmatically dispatched clicks cannot fire while passing the device.
  $('[data-coordinate="A2"]').click();
  assert.equal($('#shots').textContent, '0');
  $('#continue-turn').click();
  assert.equal($('#handoff').open, false);
  $('[data-coordinate="A1"]').click();
  $('#continue-turn').click();
  assert.equal($('#shots').textContent, '1');
  assert.equal($('[data-coordinate="A1"]').disabled, true);

  // Complete a two-player round through the actual click handlers.
  for (let index = 1; index < 100 && $('#play-again').hidden; index++) {
    for (let player = 0; player < 2 && $('#play-again').hidden; player++) {
      const cell = document.querySelectorAll('.cell')[index];
      cell.click();
      if ($('#handoff').open) $('#continue-turn').click();
    }
  }
  assert.equal($('#play-again').hidden, false);
  assert.match($('#result-title').textContent, /Player [12] wins!/);
  assert.equal($('#hits').textContent, '24/24');
  assert.equal($('#sunk').textContent, '8/8');
  assert.equal(document.querySelectorAll('.cell:not(:disabled)').length, 0);
  $('#play-again').click();
  assert.equal($('#shots').textContent, '0');
  assert.equal($('#play-again').hidden, true);
  $('#solo').click();
  assert.equal($('#solo').getAttribute('aria-pressed'), 'true');
  for (const cell of document.querySelectorAll('.cell')) {
    if (!$('#play-again').hidden) break;
    cell.click();
  }
  assert.equal($('#play-again').hidden, false);
  assert.match($('#result-title').textContent, /You sank the whole fleet!/);
  assert.equal(document.querySelectorAll('.cell.hit').length, 24);
  assert.equal($('#sunk').textContent, '8/8');
  console.log('UI DOM checks passed: tap-to-fire, feedback, repeat prevention, restart confirmation, passing turns, separate boards, full solo and two-player games.');
  dom.window.close();
}
