import createGame from './battleship.mjs';

const output = document.querySelector('#output');
const form = document.querySelector('#input-form');
const input = document.querySelector('#input');
const send = document.querySelector('#send');
const restart = document.querySelector('#restart');
let pendingLine;
let buffer = '';
let frame;

function flush() {
  if (!buffer) return;
  output.append(document.createTextNode(buffer));
  buffer = '';
  window.scrollTo(0, document.body.scrollHeight);
}

function writeByte(byte) {
  if (byte === null) return;
  buffer += String.fromCharCode(byte);
  if (!frame) {
    frame = requestAnimationFrame(() => {
      frame = undefined;
      flush();
    });
  }
}

globalThis.battleshipReadLine = () => new Promise(resolve => {
  flush();
  pendingLine = resolve;
  form.hidden = false;
  input.disabled = false;
  send.disabled = false;
  input.focus({ preventScroll: true });
  window.scrollTo(0, document.body.scrollHeight);
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!pendingLine) return;
  const line = input.value;
  buffer += line + '\n';
  flush();
  input.value = '';
  input.disabled = true;
  send.disabled = true;
  const resolve = pendingLine;
  pendingLine = undefined;
  resolve(line);
});

restart.addEventListener('click', () => location.reload());

function finish() {
  flush();
  form.hidden = true;
  input.disabled = true;
  send.disabled = true;
  restart.hidden = false;
}

output.textContent = '';
function reportError(error) {
  console.error(error);
  buffer += '\nCould not load Battleship. Please reload to try again.\n';
  finish();
}
try {
  const game = await createGame({
    noInitialRun: true,
    preRun: [module => module.FS.init(null, writeByte, writeByte)],
    onAbort: () => {
      buffer += '\nThe game stopped unexpectedly. Please reload to try again.\n';
      finish();
    },
  });
  // Await the asynchronous C++ main explicitly so completion works across SDK versions.
  game.ccall('main', 'number', [], [], { async: true }).then(finish).catch(reportError);
} catch (error) {
  reportError(error);
}
