/**
 * Minimalist Tic-Tac-Toe Game Logic
 * Supports:
 *  - Mode A: Play vs Unbeatable Minimax AI (Human = X, Computer = O)
 *  - Mode B: Local Pass-and-Play Multiplayer (X vs O)
 *  - Mode C: Practice Mode (place/clear symbols, optional win detection)
 */

const WINNING_COMBINATIONS = [
  [0, 1, 2], // Top row
  [3, 4, 5], // Middle row
  [6, 7, 8], // Bottom row
  [0, 3, 6], // Left column
  [1, 4, 7], // Middle column
  [2, 5, 8], // Right column
  [0, 4, 8], // Main diagonal
  [2, 4, 6]  // Anti-diagonal
];

const PLAYER_X = 'X';
const PLAYER_O = 'O';
const AI_DELAY_MS = 280;

/**
 * Checks the board for a winner.
 * @param {Array<string|null>} board
 * @returns {{ winner: string, line: number[] } | null}
 */
function checkWinner(board) {
  for (const line of WINNING_COMBINATIONS) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return null;
}

/**
 * Checks if all squares on the board are occupied without a winner.
 * @param {Array<string|null>} board
 * @returns {boolean}
 */
function isBoardFull(board) {
  return board.every((cell) => cell !== null);
}

/**
 * Minimax algorithm with depth weighting for unbeatable AI (O).
 * @param {Array<string|null>} board
 * @param {number} depth
 * @param {boolean} isMaximizing
 * @returns {number}
 */
function minimax(board, depth, isMaximizing) {
  const result = checkWinner(board);
  if (result) {
    return result.winner === PLAYER_O ? 10 - depth : depth - 10;
  }
  if (isBoardFull(board)) {
    return 0;
  }

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < board.length; i++) {
      if (board[i] === null) {
        board[i] = PLAYER_O;
        const score = minimax(board, depth + 1, false);
        board[i] = null;
        if (score > bestScore) bestScore = score;
      }
    }
    return bestScore;
  }

  let bestScore = Infinity;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) {
      board[i] = PLAYER_X;
      const score = minimax(board, depth + 1, true);
      board[i] = null;
      if (score < bestScore) bestScore = score;
    }
  }
  return bestScore;
}

/**
 * Determines the optimal square index for the AI (O).
 * @param {Array<string|null>} board
 * @returns {number} Index 0-8, or -1 if no moves are available.
 */
function getBestAiMove(board) {
  let bestScore = -Infinity;
  let bestMove = -1;

  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) {
      board[i] = PLAYER_O;
      const score = minimax(board, 0, false);
      board[i] = null;
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
  }

  return bestMove;
}

/* ---------------- Browser UI Controller ---------------- */
if (typeof document !== 'undefined') {
  const state = {
    mode: null, // 'ai' | 'multiplayer' | 'practice'
    board: Array(9).fill(null),
    currentPlayer: PLAYER_X,
    isGameOver: false,
    isAiThinking: false,
    winningLine: [],
    winner: null,
    isDraw: false,
    scores: { X: 0, O: 0, draws: 0 },
    practiceSymbol: PLAYER_X,
    practiceWinDetection: false,
    aiTimerId: null
  };

  // DOM Elements
  const menuScreen = document.getElementById('menu-screen');
  const gameScreen = document.getElementById('game-screen');
  const scoreboardEl = document.getElementById('scoreboard');
  const scoreXEl = document.getElementById('score-x');
  const scoreOEl = document.getElementById('score-o');
  const scoreDrawsEl = document.getElementById('score-draws');
  const practiceControlsEl = document.getElementById('practice-controls');
  const toggleWinDetectionEl = document.getElementById('toggle-win-detection');
  const pickXBtn = document.getElementById('btn-pick-x');
  const pickOBtn = document.getElementById('btn-pick-o');
  const statusMessageEl = document.getElementById('status-message');
  const cells = Array.from(document.querySelectorAll('.cell'));
  const restartBtn = document.getElementById('btn-restart');
  const menuBtn = document.getElementById('btn-menu');

  function clearPendingAiTimer() {
    if (state.aiTimerId !== null) {
      clearTimeout(state.aiTimerId);
      state.aiTimerId = null;
    }
  }

  function startMode(mode) {
    clearPendingAiTimer();
    state.mode = mode;
    state.scores = { X: 0, O: 0, draws: 0 };
    state.practiceSymbol = PLAYER_X;
    state.practiceWinDetection = false;
    toggleWinDetectionEl.checked = false;
    updatePracticeSymbolButtons();

    menuScreen.hidden = true;
    gameScreen.hidden = false;

    const isPractice = mode === 'practice';
    scoreboardEl.hidden = isPractice;
    practiceControlsEl.hidden = !isPractice;

    resetRound();
  }

  function returnToMenu() {
    clearPendingAiTimer();
    state.mode = null;
    gameScreen.hidden = true;
    menuScreen.hidden = false;
  }

  function resetRound() {
    clearPendingAiTimer();
    state.board = Array(9).fill(null);
    state.currentPlayer = PLAYER_X;
    state.isGameOver = false;
    state.isAiThinking = false;
    state.winningLine = [];
    state.winner = null;
    state.isDraw = false;
    render();
  }

  function updatePracticeSymbolButtons() {
    pickXBtn.classList.toggle('active', state.practiceSymbol === PLAYER_X);
    pickOBtn.classList.toggle('active', state.practiceSymbol === PLAYER_O);
  }

  function handleCellClick(index) {
    if (state.isAiThinking) return;

    if (state.mode === 'practice') {
      handlePracticeMove(index);
      return;
    }

    if (state.isGameOver || state.board[index] !== null) {
      return;
    }

    makeCompetitiveMove(index, state.currentPlayer);

    if (state.mode === 'ai' && !state.isGameOver && state.currentPlayer === PLAYER_O) {
      triggerAiTurn();
    }
  }

  function makeCompetitiveMove(index, player) {
    state.board[index] = player;
    const winResult = checkWinner(state.board);

    if (winResult) {
      state.isGameOver = true;
      state.winner = winResult.winner;
      state.winningLine = winResult.line;
      state.scores[winResult.winner] += 1;
      render(index);
      return;
    }

    if (isBoardFull(state.board)) {
      state.isGameOver = true;
      state.isDraw = true;
      state.scores.draws += 1;
      render(index);
      return;
    }

    state.currentPlayer = player === PLAYER_X ? PLAYER_O : PLAYER_X;
    render(index);
  }

  function triggerAiTurn() {
    state.isAiThinking = true;
    render();

    state.aiTimerId = setTimeout(() => {
      state.aiTimerId = null;
      state.isAiThinking = false;
      if (state.mode !== 'ai' || state.isGameOver) return;

      const aiMove = getBestAiMove(state.board);
      if (aiMove !== -1) {
        makeCompetitiveMove(aiMove, PLAYER_O);
      }
    }, AI_DELAY_MS);
  }

  function handlePracticeMove(index) {
    // Clicking an occupied square clears it; clicking an empty square places the selected symbol.
    if (state.board[index] !== null) {
      state.board[index] = null;
    } else if (!state.isGameOver) {
      state.board[index] = state.practiceSymbol;
    } else {
      return;
    }

    evaluatePracticeState();
    render(state.board[index] !== null ? index : null);
  }

  function evaluatePracticeState() {
    if (!state.practiceWinDetection) {
      state.isGameOver = false;
      state.winner = null;
      state.winningLine = [];
      state.isDraw = false;
      return;
    }

    const winResult = checkWinner(state.board);
    if (winResult) {
      state.isGameOver = true;
      state.winner = winResult.winner;
      state.winningLine = winResult.line;
      state.isDraw = false;
      return;
    }

    if (isBoardFull(state.board)) {
      state.isGameOver = true;
      state.winner = null;
      state.winningLine = [];
      state.isDraw = true;
      return;
    }

    state.isGameOver = false;
    state.winner = null;
    state.winningLine = [];
    state.isDraw = false;
  }

  function getStatusText() {
    if (state.winner) {
      return `${state.winner} WINS!`;
    }
    if (state.isDraw) {
      return "IT'S A DRAW!";
    }
    if (state.mode === 'ai') {
      return state.currentPlayer === PLAYER_X ? 'YOUR TURN' : "COMPUTER'S TURN";
    }
    if (state.mode === 'multiplayer') {
      return `${state.currentPlayer}'S TURN`;
    }
    return `PRACTICE MODE — PLACING ${state.practiceSymbol}`;
  }

  function render(animatedIndex = null) {
    // Update scoreboard
    scoreXEl.textContent = String(state.scores.X);
    scoreOEl.textContent = String(state.scores.O);
    scoreDrawsEl.textContent = String(state.scores.draws);

    // Update status message and color class
    statusMessageEl.textContent = getStatusText();
    statusMessageEl.className = 'status-message';
    if (state.winner === PLAYER_X) statusMessageEl.classList.add('win-x');
    else if (state.winner === PLAYER_O) statusMessageEl.classList.add('win-o');
    else if (state.isDraw) statusMessageEl.classList.add('draw');

    // Update board cells
    cells.forEach((cell, idx) => {
      const value = state.board[idx];
      const row = Math.floor(idx / 3) + 1;
      const col = (idx % 3) + 1;
      const isWinningCell = state.winningLine.includes(idx);

      cell.textContent = value || '';
      cell.className = 'cell';
      if (value === PLAYER_X) cell.classList.add('symbol-x');
      if (value === PLAYER_O) cell.classList.add('symbol-o');
      if (idx === animatedIndex && value !== null) cell.classList.add('placed');
      if (isWinningCell) {
        cell.classList.add(state.winner === PLAYER_X ? 'winning-x' : 'winning-o');
      }

      const isOccupiedCompetitive = state.mode !== 'practice' && value !== null;
      const isLockedCompetitive = state.mode !== 'practice' && state.isGameOver;
      const isPracticeLockedEmpty = state.mode === 'practice' && state.isGameOver && value === null;
      cell.disabled = state.isAiThinking || isOccupiedCompetitive || isLockedCompetitive || isPracticeLockedEmpty;

      cell.setAttribute('aria-label', `Row ${row}, Column ${col}, ${value || 'empty'}`);
    });

    // Update primary action button label
    if (state.mode === 'practice') {
      restartBtn.textContent = 'RESET BOARD';
    } else {
      restartBtn.textContent = state.isGameOver ? 'PLAY AGAIN' : 'RESTART';
    }
  }

  // Event Listeners
  document.getElementById('btn-mode-ai').addEventListener('click', () => startMode('ai'));
  document.getElementById('btn-mode-multiplayer').addEventListener('click', () => startMode('multiplayer'));
  document.getElementById('btn-mode-practice').addEventListener('click', () => startMode('practice'));

  cells.forEach((cell) => {
    cell.addEventListener('click', () => {
      const index = Number(cell.dataset.index);
      handleCellClick(index);
    });
  });

  pickXBtn.addEventListener('click', () => {
    state.practiceSymbol = PLAYER_X;
    updatePracticeSymbolButtons();
    render();
  });

  pickOBtn.addEventListener('click', () => {
    state.practiceSymbol = PLAYER_O;
    updatePracticeSymbolButtons();
    render();
  });

  toggleWinDetectionEl.addEventListener('change', (e) => {
    state.practiceWinDetection = e.target.checked;
    evaluatePracticeState();
    render();
  });

  restartBtn.addEventListener('click', resetRound);
  menuBtn.addEventListener('click', returnToMenu);
}

/* Export pure logic for Node.js unit testing */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    WINNING_COMBINATIONS,
    PLAYER_X,
    PLAYER_O,
    checkWinner,
    isBoardFull,
    minimax,
    getBestAiMove
  };
}
