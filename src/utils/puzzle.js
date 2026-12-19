export const MODES = {
  az: {
    id: 'az',
    label: 'A–Z Full (6×5)',
    shortLabel: 'A–Z',
    cols: 6,
    rows: 5,
    letterCount: 26,
    shuffleSteps: 340,
  },
  '4x4': {
    id: '4x4',
    label: 'A–O (4×4)',
    shortLabel: '4×4',
    cols: 4,
    rows: 4,
    letterCount: 15,
    shuffleSteps: 200,
  },
  '3x3': {
    id: '3x3',
    label: 'A–H (3×3)',
    shortLabel: '3×3',
    cols: 3,
    rows: 3,
    letterCount: 8,
    shuffleSteps: 120,
  },
};

export const DEFAULT_MODE_ID = 'az';

export function getMode(modeId) {
  return MODES[modeId] || MODES[DEFAULT_MODE_ID];
}

/**
 * Converts a 1-based tile number (1..26) to its uppercase letter ('A'..'Z').
 */
export function getLetter(tileNum) {
  if (tileNum < 1 || tileNum > 26) return '';
  return String.fromCharCode(64 + tileNum);
}

/**
 * Builds the solved board array for a given mode:
 * - 1..letterCount: movable letter tiles
 * - 0: empty slot
 * - -1: fixed decorative end-cap block (used in 6x5 A-Z mode to balance the 30-cell tray)
 */
export function getSolvedBoard(modeId) {
  const mode = getMode(modeId);
  const totalCells = mode.cols * mode.rows;
  const board = [];
  for (let i = 0; i < mode.letterCount; i++) {
    board.push(i + 1);
  }
  board.push(0); // empty slot immediately after the last letter
  while (board.length < totalCells) {
    board.push(-1); // fixed end-cap blocks
  }
  return board;
}

export function isSolved(board, modeId) {
  const solved = getSolvedBoard(modeId);
  if (board.length !== solved.length) return false;
  for (let i = 0; i < solved.length; i++) {
    if (board[i] !== solved[i]) return false;
  }
  return true;
}

export function getRowCol(index, cols) {
  return {
    row: Math.floor(index / cols),
    col: index % cols,
  };
}

/**
 * Returns the indices of tiles that would move if `tileIndex` is clicked,
 * or null if the move is invalid (not in line with empty slot, or blocked by a fixed cell).
 * Supports both single-tile and multi-tile row/column slides.
 */
export function getMovableLine(board, tileIndex, cols) {
  if (tileIndex < 0 || tileIndex >= board.length) return null;
  if (board[tileIndex] <= 0) return null; // empty (0) or fixed (-1)

  const emptyIndex = board.indexOf(0);
  if (emptyIndex === -1 || tileIndex === emptyIndex) return null;

  const tilePos = getRowCol(tileIndex, cols);
  const emptyPos = getRowCol(emptyIndex, cols);

  if (tilePos.row !== emptyPos.row && tilePos.col !== emptyPos.col) {
    return null;
  }

  const movedTiles = [];
  if (tilePos.row === emptyPos.row) {
    const step = tilePos.col < emptyPos.col ? -1 : 1;
    for (let c = emptyPos.col + step; c !== tilePos.col + step; c += step) {
      const idx = emptyPos.row * cols + c;
      if (board[idx] === -1) return null;
      movedTiles.push(idx);
    }
  } else {
    const step = tilePos.row < emptyPos.row ? -1 : 1;
    for (let r = emptyPos.row + step; r !== tilePos.row + step; r += step) {
      const idx = r * cols + emptyPos.col;
      if (board[idx] === -1) return null;
      movedTiles.push(idx);
    }
  }

  return { emptyIndex, movedTiles };
}

/**
 * Applies a slide move for `tileIndex`. Returns `{ nextBoard, movedCount }` or `null`.
 */
export function slideTile(board, tileIndex, cols) {
  const line = getMovableLine(board, tileIndex, cols);
  if (!line) return null;

  const nextBoard = [...board];
  let targetEmpty = line.emptyIndex;

  for (const idx of line.movedTiles) {
    nextBoard[targetEmpty] = nextBoard[idx];
    targetEmpty = idx;
  }
  nextBoard[targetEmpty] = 0;

  return {
    nextBoard,
    movedCount: line.movedTiles.length,
  };
}

/**
 * Computes the tile index to slide for an arrow/WASD direction.
 */
export function getTileIndexForDirection(board, direction, cols, rows) {
  const emptyIndex = board.indexOf(0);
  if (emptyIndex === -1) return -1;
  const { row, col } = getRowCol(emptyIndex, cols);

  let targetIdx = -1;
  switch (direction) {
    case 'up':
      if (row < rows - 1) targetIdx = (row + 1) * cols + col;
      break;
    case 'down':
      if (row > 0) targetIdx = (row - 1) * cols + col;
      break;
    case 'left':
      if (col < cols - 1) targetIdx = row * cols + (col + 1);
      break;
    case 'right':
      if (col > 0) targetIdx = row * cols + (col - 1);
      break;
    default:
      return -1;
  }

  if (targetIdx === -1 || board[targetIdx] <= 0) return -1;
  return targetIdx;
}

/**
 * Generates a guaranteed-solvable, well-scrambled board by performing valid
 * non-backtracking slides from the solved state.
 */
export function createShuffledBoard(modeId) {
  const mode = getMode(modeId);
  const { cols, rows, letterCount, shuffleSteps } = mode;
  const board = getSolvedBoard(modeId);

  let emptyIdx = board.indexOf(0);
  let prevEmptyIdx = -1;

  const getMovableNeighbors = (idx) => {
    const { row, col } = getRowCol(idx, cols);
    const neighbors = [];
    if (row > 0) neighbors.push((row - 1) * cols + col);
    if (row < rows - 1) neighbors.push((row + 1) * cols + col);
    if (col > 0) neighbors.push(row * cols + (col - 1));
    if (col < cols - 1) neighbors.push(row * cols + (col + 1));
    return neighbors.filter((n) => board[n] > 0);
  };

  let steps = 0;
  while (steps < shuffleSteps || isSolved(board, modeId)) {
    const neighbors = getMovableNeighbors(emptyIdx);
    const candidates =
      neighbors.length > 1
        ? neighbors.filter((n) => n !== prevEmptyIdx)
        : neighbors;

    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    board[emptyIdx] = board[pick];
    board[pick] = 0;
    prevEmptyIdx = emptyIdx;
    emptyIdx = pick;
    steps++;

    // Ensure a good scramble once minimum steps are reached
    if (steps >= shuffleSteps && !isSolved(board, modeId)) {
      const aligned = board.reduce(
        (acc, val, i) => (val > 0 && val === i + 1 ? acc + 1 : acc),
        0
      );
      if (aligned <= Math.floor(letterCount * 0.25)) break;
      if (steps > shuffleSteps + 120) break;
    }
  }

  return board;
}

export function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
