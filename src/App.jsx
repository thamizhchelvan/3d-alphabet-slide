import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Palette,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import PuzzleBoard3D from './components/PuzzleBoard3D';
import {
  DEFAULT_MODE_ID,
  MODES,
  createShuffledBoard,
  formatTime,
  getMode,
  getTileIndexForDirection,
  isSolved,
  slideTile,
} from './utils/puzzle';
import { playShuffleSound, playSlideSound, playWinSound } from './utils/sound';
import { THEMES } from './utils/themes';

const BEST_STORAGE_KEY = 'az_slide_best_v1';
const THEME_STORAGE_KEY = 'az_slide_theme_v1';

function loadBestStats() {
  try {
    const raw = localStorage.getItem(BEST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveBestStats(stats) {
  try {
    localStorage.setItem(BEST_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

function loadSavedTheme() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('skin');
    if (fromQuery && THEMES[fromQuery]) return fromQuery;
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved && THEMES[saved] ? saved : 'obsidian';
  } catch {
    return 'obsidian';
  }
}

export default function App() {
  const [modeId, setModeId] = useState(DEFAULT_MODE_ID);
  const mode = getMode(modeId);

  const [initialBoard, setInitialBoard] = useState(() =>
    createShuffledBoard(DEFAULT_MODE_ID)
  );
  const [board, setBoard] = useState(() => initialBoard);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isWon, setIsWon] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [themeKey, setThemeKey] = useState(() => loadSavedTheme());
  const [skinMenuOpen, setSkinMenuOpen] = useState(false);
  const [bestByMode, setBestByMode] = useState(() => loadBestStats());
  const [isNewBest, setIsNewBest] = useState(false);

  const skinPickerRef = useRef(null);
  const theme = THEMES[themeKey] || THEMES.obsidian;
  const modeBest = bestByMode[modeId] || { moves: null, time: null };

  // Close skin menu on outside click
  useEffect(() => {
    if (!skinMenuOpen) return;
    const onPointerDown = (e) => {
      if (skinPickerRef.current && !skinPickerRef.current.contains(e.target)) {
        setSkinMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [skinMenuOpen]);

  // Timer tick
  useEffect(() => {
    if (!isRunning || isWon) return;
    const id = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, isWon]);

  const handleMove = useCallback(
    (tileIndex) => {
      if (isWon) return;
      const result = slideTile(board, tileIndex, mode.cols);
      if (!result) return;

      const nextMoves = moves + 1;
      setBoard(result.nextBoard);
      setMoves(nextMoves);

      if (!isRunning) {
        setIsRunning(true);
      }

      if (isSolved(result.nextBoard, modeId)) {
        setIsWon(true);
        setIsRunning(false);
        playWinSound(soundEnabled);

        const prevBest = bestByMode[modeId] || { moves: null, time: null };
        const improvedMoves = prevBest.moves === null || nextMoves < prevBest.moves;
        const improvedTime = prevBest.time === null || seconds < prevBest.time;

        if (improvedMoves || improvedTime) {
          const updatedAll = {
            ...bestByMode,
            [modeId]: {
              moves: improvedMoves ? nextMoves : prevBest.moves,
              time: improvedTime ? seconds : prevBest.time,
            },
          };
          setBestByMode(updatedAll);
          saveBestStats(updatedAll);
          setIsNewBest(true);
        }
      } else {
        playSlideSound(soundEnabled);
      }
    },
    [board, isWon, mode.cols, modeId, moves, isRunning, soundEnabled, bestByMode, seconds]
  );

  // Keyboard navigation (Arrows + WASD)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (isWon) return;
      const keyMap = {
        ArrowUp: 'up',
        KeyW: 'up',
        ArrowDown: 'down',
        KeyS: 'down',
        ArrowLeft: 'left',
        KeyA: 'left',
        ArrowRight: 'right',
        KeyD: 'right',
      };
      const dir = keyMap[e.code];
      if (!dir) return;
      e.preventDefault();
      const idx = getTileIndexForDirection(board, dir, mode.cols, mode.rows);
      if (idx !== -1) {
        handleMove(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [board, handleMove, isWon, mode.cols, mode.rows]);

  const startFreshGame = (targetModeId = modeId) => {
    const next = createShuffledBoard(targetModeId);
    setInitialBoard(next);
    setBoard(next);
    setMoves(0);
    setSeconds(0);
    setIsRunning(false);
    setIsWon(false);
    setIsNewBest(false);
    playShuffleSound(soundEnabled);
  };

  const handleModeChange = (nextModeId) => {
    if (nextModeId === modeId) return;
    setModeId(nextModeId);
    startFreshGame(nextModeId);
  };

  const handleResetScramble = () => {
    setBoard(initialBoard);
    setMoves(0);
    setSeconds(0);
    setIsRunning(false);
    setIsWon(false);
    setIsNewBest(false);
    playShuffleSound(soundEnabled);
  };

  const selectTheme = (key) => {
    setThemeKey(key);
    setSkinMenuOpen(false);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, key);
    } catch {
      // ignore storage errors
    }
  };

  const correctCount = board.reduce(
    (acc, val, idx) => (val > 0 && val === idx + 1 ? acc + 1 : acc),
    0
  );

  const lastLetter = String.fromCharCode(64 + mode.letterCount);

  return (
    <div
      className="app-shell"
      style={{
        background: theme.bgGradient,
        '--accent': theme.accent,
      }}
    >
      <header className="top-bar">
        <div className="brand">
          <div className="brand-badge">A–Z</div>
          <div>
            <h1>ALPHABET SLIDE 3D</h1>
            <p className="subtitle">Arrange tiles A–{lastLetter} in order</p>
          </div>
        </div>

        <div className="top-actions">
          <div className="skin-picker" ref={skinPickerRef}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSkinMenuOpen((o) => !o)}
              title={`Skin: ${theme.name}`}
              aria-expanded={skinMenuOpen}
              aria-label={`Choose skin, current ${theme.name}`}
            >
              <Palette size={17} />
              <span className="btn-label">{theme.name}</span>
            </button>

            {skinMenuOpen && (
              <div className="skin-popover" role="menu" aria-label="Select puzzle skin">
                <div className="skin-popover-title">Choose Skin</div>
                {Object.values(THEMES).map((item) => {
                  const active = item.id === theme.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      className={`skin-option ${active ? 'is-active' : ''}`}
                      onClick={() => selectTheme(item.id)}
                    >
                      <span
                        className="skin-swatch"
                        style={{
                          background: `linear-gradient(135deg, ${item.swatch[0]} 50%, ${item.swatch[1]} 50%)`,
                        }}
                      />
                      <span className="skin-name">{item.name}</span>
                      {active && <Check size={15} className="skin-check" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setSoundEnabled((s) => !s)}
            title={soundEnabled ? 'Mute sound' : 'Enable sound'}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
          >
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        </div>
      </header>

      <div className="mode-bar" role="tablist" aria-label="Puzzle grid mode">
        {Object.values(MODES).map((m) => {
          const active = m.id === modeId;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`mode-pill ${active ? 'is-active' : ''}`}
              onClick={() => handleModeChange(m.id)}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <section className="stats-bar" aria-label="Game statistics">
        <div className="stat-card">
          <span className="stat-label">MOVES</span>
          <span className="stat-value">{moves}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">TIME</span>
          <span className="stat-value">{formatTime(seconds)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">ALIGNED</span>
          <span className="stat-value">
            {correctCount}/{mode.letterCount}
          </span>
        </div>
        <div className="stat-card stat-card-best">
          <span className="stat-label">
            <Trophy size={12} /> BEST
          </span>
          <span className="stat-value">
            {modeBest.moves !== null
              ? `${modeBest.moves}m · ${formatTime(modeBest.time)}`
              : '—'}
          </span>
        </div>
      </section>

      <main className="stage-wrapper">
        <PuzzleBoard3D
          board={board}
          cols={mode.cols}
          rows={mode.rows}
          letterCount={mode.letterCount}
          onTileClick={handleMove}
          isWon={isWon}
          theme={theme}
        />

        {isWon && (
          <div className="win-overlay" role="dialog" aria-modal="true" aria-label="Puzzle solved">
            <div className="win-card">
              <div className="win-icon">
                <Sparkles size={28} />
              </div>
              <h2>A–{lastLetter} Solved!</h2>
              {isNewBest && <span className="new-best-pill">New Personal Best</span>}
              <div className="win-metrics">
                <div>
                  <span>Moves</span>
                  <strong>{moves}</strong>
                </div>
                <div>
                  <span>Time</span>
                  <strong>{formatTime(seconds)}</strong>
                </div>
              </div>
              <button
                type="button"
                className="primary-btn"
                onClick={() => startFreshGame(modeId)}
              >
                <Shuffle size={18} /> Play Again
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="controls-bar">
        <button
          type="button"
          className="primary-btn"
          onClick={() => startFreshGame(modeId)}
        >
          <Shuffle size={17} />
          New Scramble
        </button>
        <button
          type="button"
          className="secondary-btn"
          onClick={handleResetScramble}
          disabled={moves === 0 && !isWon}
        >
          <RotateCcw size={17} />
          Restart
        </button>
      </footer>

      <p className="hint-text">
        Click or tap any tile in line with the empty slot, or use Arrow keys / WASD.
      </p>
      <p className="footer-credit">
        This 3D alphabet sliding game is an open source game, available in{' '}
        <a
          href="https://github.com/thamizhchelvan/3d-alphabet-slide"
          target="_blank"
          rel="noopener noreferrer"
        >
          https://github.com/thamizhchelvan/3d-alphabet-slide
        </a>{' '}
        &amp; inspired by{' '}
        <a
          href="https://kalam.games/game/number-slide/"
          title="Play 15 numbers puzzle online"
          target="_blank"
          rel="noopener noreferrer"
        >
          15 Puzzle Online
        </a>
      </p>
    </div>
  );
}
