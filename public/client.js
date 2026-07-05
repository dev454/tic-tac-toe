const WINNING_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const socket = io();

const statusEl     = document.getElementById('status');
const findGameBtn  = document.getElementById('find-game-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const cells        = Array.from(document.querySelectorAll('.cell'));

let mySymbol = null;
let roomId   = null;
let myTurn   = false;

// ── helpers ───────────────────────────────────────────────────────────────────

function setBoardEnabled(enabled) {
  cells.forEach(cell => {
    cell.disabled = !enabled || cell.textContent !== '';
  });
}

function setTurnIndicator(symbol) {
  statusEl.classList.remove('x-turn', 'o-turn', 'pulsing');
  if (symbol === 'X') statusEl.classList.add('x-turn', 'pulsing');
  if (symbol === 'O') statusEl.classList.add('o-turn', 'pulsing');
}

function resetBoard() {
  cells.forEach(cell => {
    cell.textContent = '';
    cell.className = 'cell';
    cell.disabled = true;
  });
  mySymbol = null;
  roomId   = null;
  myTurn   = false;
  setTurnIndicator(null);
  playAgainBtn.hidden = true;
  findGameBtn.hidden  = false;
  findGameBtn.disabled = false;
  findGameBtn.classList.remove('loading');
}

function highlightWinner(winnerSymbol) {
  const board = cells.map(c => c.textContent || null);
  for (const [a, b, c] of WINNING_LINES) {
    if (board[a] === winnerSymbol && board[b] === winnerSymbol && board[c] === winnerSymbol) {
      [a, b, c].forEach(i => cells[i].classList.add('winning'));
      break;
    }
  }
}

function startSearching() {
  socket.emit('find-game');
  statusEl.textContent = 'Searching for opponent...';
  setTurnIndicator(null);
  findGameBtn.disabled = true;
  findGameBtn.classList.add('loading');
}

// ── UI events ─────────────────────────────────────────────────────────────────

findGameBtn.addEventListener('click', startSearching);

playAgainBtn.addEventListener('click', () => {
  resetBoard();
  startSearching();
});

cells.forEach(cell => {
  cell.addEventListener('click', () => {
    if (!myTurn || cell.textContent !== '') return;
    const index = parseInt(cell.dataset.index, 10);
    socket.emit('make-move', { index, roomId });
  });
});

// ── socket events ─────────────────────────────────────────────────────────────

socket.on('waiting', () => {
  statusEl.textContent = 'Waiting for another player...';
});

socket.on('game-start', ({ symbol, roomId: id }) => {
  mySymbol = symbol;
  roomId   = id;
  myTurn   = symbol === 'X';
  findGameBtn.hidden = true;

  const activeSymbol = 'X';
  setTurnIndicator(activeSymbol);
  statusEl.textContent = myTurn ? 'Your turn (X goes first)' : "Opponent's turn (X goes first)";
  setBoardEnabled(myTurn);
});

socket.on('move-made', ({ index, symbol }) => {
  const cell = cells[index];
  cell.textContent = symbol;
  cell.className   = `cell ${symbol.toLowerCase()}`;
  cell.disabled    = true;

  myTurn = symbol !== mySymbol;
  const nextSymbol = symbol === 'X' ? 'O' : 'X';
  setTurnIndicator(nextSymbol);
  statusEl.textContent = myTurn ? 'Your turn' : "Opponent's turn";
  setBoardEnabled(myTurn);
});

socket.on('game-over', ({ winner, isDraw }) => {
  setBoardEnabled(false);
  setTurnIndicator(null);
  if (isDraw) {
    statusEl.textContent = "It's a draw!";
  } else if (winner === mySymbol) {
    statusEl.textContent = 'You win!';
    highlightWinner(winner);
  } else {
    statusEl.textContent = 'You lose.';
    highlightWinner(winner);
  }
  playAgainBtn.hidden = false;
});

socket.on('opponent-left', () => {
  setBoardEnabled(false);
  setTurnIndicator(null);
  statusEl.textContent = 'Opponent disconnected.';
  playAgainBtn.hidden = false;
});
