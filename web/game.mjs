const $ = selector => document.querySelector(selector);
const board = $('#board');
const cells = [];
let engine, state, pendingMode;
let lastShots = [-1, -1];
let lastResult = null;

// Buttons send coordinates to C++. JavaScript only displays the result.
board.append(document.createElement('span'));
for (let column = 1; column <= 10; column++) addAxis(column);
for (let row = 0; row < 10; row++) {
  addAxis(String.fromCharCode(65 + row));
  for (let column = 0; column < 10; column++) {
    const cell = document.createElement('button');
    cell.className = 'cell';
    cell.type = 'button';
    cell.disabled = true;
    cell.dataset.coordinate = coordinate(row, column);
    cell.setAttribute('aria-label', `${coordinate(row, column)}, untried`);
    cell.addEventListener('click', () => fire(row, column));
    board.append(cell);
    cells.push(cell);
  }
}
for (let index = 0; index < 8; index++) {
  const marker = document.createElement('span');
  marker.className = 'fleet-marker';
  $('#fleet-markers').append(marker);
}

function addAxis(text) {
  const label = document.createElement('span');
  label.className = 'axis';
  label.textContent = text;
  label.setAttribute('aria-hidden', 'true');
  board.append(label);
}

function coordinate(row, column) { return String.fromCharCode(65 + row) + (column + 1); }
function readState() { state = JSON.parse(engine.ccall('game_state', 'string', [], [])); }

function start(twoPlayers = false) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  if (!engine.ccall('game_start', 'number', ['number', 'number'], [seed, Number(twoPlayers)])) {
    showError();
    return false;
  }
  lastShots = [-1, -1];
  lastResult = null;
  $('#retry').hidden = true;
  readState();
  render();
  return true;
}

function fire(row, column) {
  if (!state || state.winner !== -1 || $('#handoff').open || $('#restart-dialog').open) return;
  const shooter = state.player;
  if (!engine.ccall('game_fire', 'number', ['number', 'number'], [row, column])) return;
  readState();
  lastShots[shooter] = row * 10 + column;
  lastResult = { player: shooter, coordinate: coordinate(row, column), message: state.message,
    hit: state.boards[shooter].cells[row * 10 + column] === 'X' };
  render();
  if (state.twoPlayers && state.winner === -1) {
    $('#handoff-title').textContent = `Player ${state.player + 1}, you're up`;
    $('#handoff-result').textContent = `Player ${shooter + 1}: ${lastResult.coordinate}. ${state.message}`;
    $('#handoff').showModal();
  } else if (state.winner !== -1) {
    $('#play-again').focus({ preventScroll: true });
  } else {
    focusNext(row * 10 + column);
  }
}

function render() {
  const target = state.boards[state.player];
  $('#solo').setAttribute('aria-pressed', String(!state.twoPlayers));
  $('#versus').setAttribute('aria-pressed', String(state.twoPlayers));
  $('#mode-description').textContent = state.twoPlayers
    ? 'Take turns on this device. First to sink 8 ships wins.'
    : 'Sink all 8 ships in as few shots as you can.';
  $('#board-title').textContent = state.twoPlayers ? `Player ${state.player + 1}'s target grid` : 'Your target grid';
  $('#turn-label').textContent = state.winner !== -1 ? 'Fleet sunk' : state.twoPlayers ? `Player ${state.player + 1}'s turn` : 'Solo hunt';
  $('#shots').textContent = target.shots;
  $('#hits').replaceChildren(document.createTextNode(target.hits), fraction('/24'));
  $('#sunk').replaceChildren(document.createTextNode(target.sunk), fraction('/8'));
  $('#remaining').textContent = `${8 - target.sunk} remaining`;
  document.querySelectorAll('.fleet-marker').forEach((marker, index) => marker.classList.toggle('sunk', index < target.sunk));
  cells.forEach((cell, index) => {
    const mark = target.cells[index];
    cell.className = `cell${mark === 'X' ? ' hit' : mark === 'o' ? ' miss' : ''}${lastShots[state.player] === index ? ' last-shot' : ''}`;
    cell.disabled = mark !== '.' || state.winner !== -1;
    cell.setAttribute('aria-label', `${cell.dataset.coordinate}, ${mark === 'X' ? 'hit' : mark === 'o' ? 'miss' : 'untried'}`);
  });
  $('#play-again').hidden = state.winner === -1;
  $('#report').className = 'report-message';
  if (state.winner !== -1) {
    $('#result-title').textContent = state.twoPlayers ? `Player ${state.winner + 1} wins!` : 'You sank the whole fleet!';
    $('#result-detail').textContent = `All 8 ships found in ${target.shots} shots. Play again for a new fleet.`;
    $('#report').classList.add('win');
  } else if (lastResult) {
    const prefix = state.twoPlayers ? `Player ${lastResult.player + 1}, ` : '';
    $('#result-title').textContent = `${prefix}${lastResult.coordinate}: ${lastResult.hit ? 'Hit!' : 'Miss'}`;
    $('#result-detail').textContent = lastResult.message.includes('sank') ? lastResult.message : lastResult.hit ? 'Try the squares beside that hit.' : 'Open water. Try another square.';
    if (lastResult.hit) $('#report').classList.add('hit');
  } else {
    $('#result-title').textContent = 'Pick your first square';
    $('#result-detail').textContent = 'Tap anywhere on the grid to fire a shot.';
  }
  $('#mobile-result').textContent = $('#result-title').textContent
    + (lastResult?.message.includes('sank') && state.winner === -1 ? ` ${lastResult.message}` : '');
}

function fraction(text) { const span = document.createElement('span'); span.textContent = text; return span; }
function focusNext(index = -1) {
  const next = cells.slice(index + 1).find(cell => !cell.disabled) || cells.find(cell => !cell.disabled);
  next?.focus({ preventScroll: true });
}
function requestStart(twoPlayers) {
  if (!engine) return;
  if (state && state.winner === -1 && state.boards.some(target => target.shots > 0)) {
    pendingMode = twoPlayers;
    $('#restart-dialog').showModal();
  } else start(twoPlayers);
}

$('#solo').addEventListener('click', () => { if (state?.twoPlayers) requestStart(false); });
$('#versus').addEventListener('click', () => { if (!state?.twoPlayers) requestStart(true); });
$('#new-game').addEventListener('click', () => requestStart(state?.twoPlayers));
$('#play-again').addEventListener('click', () => start(state.twoPlayers));
$('#cancel-restart').addEventListener('click', () => $('#restart-dialog').close());
$('#confirm-restart').addEventListener('click', () => { $('#restart-dialog').close(); start(pendingMode); });
$('#continue-turn').addEventListener('click', () => { $('#handoff').close(); focusNext(); });
$('#handoff').addEventListener('cancel', event => event.preventDefault());
$('#retry').addEventListener('click', () => location.reload());

function showError() {
  state = undefined;
  cells.forEach(cell => { cell.disabled = true; });
  for (const id of ['#new-game', '#solo', '#versus']) $(id).disabled = true;
  $('#play-again').hidden = true;
  $('#report').className = 'report-message error';
  $('#result-title').textContent = 'The game could not load';
  $('#result-detail').textContent = 'Check your connection and reload to try again.';
  $('#mobile-result').textContent = 'Could not load the game. Reload to try again.';
  $('#retry').hidden = false;
}

try {
  const { default: createGame } = await import('./engine.mjs');
  engine = await createGame();
  if (start()) {
    for (const id of ['#new-game', '#solo', '#versus']) $(id).disabled = false;
  }
} catch (error) {
  console.error(error);
  showError();
}
