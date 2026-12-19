# Alphabet Slide 3D — A–Z 3D Sliding Puzzle

A tactile **3D Alphabet Sliding Puzzle (A–Z)** built with **React**, **Vite**, and **Three.js**, featuring bevelled 3D letter tiles, real-time soft shadows, smooth damped animations, and 6 switchable visual skins.

🌐 **Play Online:** [https://3d-alphabet-slide.vercel.app/](https://3d-alphabet-slide.vercel.app/)

---

## 1. About the Alphabet Puzzle Game

**Alphabet Slide 3D** challenges you to rearrange scrambled letter tiles into alphabetical order (**A–Z**). Its default **A–Z Full (6×5)** board holds all **26 letter tiles (`A`–`Z`)**, **1 empty sliding slot**, and **3 fixed recessed end-cap blocks** so the 30-cell tray stays visually balanced. For quicker rounds, you can also switch to **A–O (4×4)** or **A–H (3×3)** at any time.

### Screenshots & Skins

| Emerald Jade | Sunset Clay | Royal Amethyst |
| :---: | :---: | :---: |
| ![Emerald Jade Skin](screenshots/emerald-jade.jpg) | ![Sunset Clay Skin](screenshots/sunset-clay.jpg) | ![Royal Amethyst Skin](screenshots/royal-amethyst.jpg) |

### Key Features
- **True 3D Tactile Board:** Bevelled `RoundedBoxGeometry` letter tiles inside a recessed tray with soft real-time shadows, hover-lift feedback, subtle pointer-parallax tilt, and a celebratory 3D wave animation when solved.
- **3 Grid Modes:**
  - **A–Z Full (6×5)** — All 26 letters (`A`–`Z`).
  - **A–O (4×4)** — 15-puzzle alphabet warm-up (`A`–`O`).
  - **A–H (3×3)** — Classic 8-puzzle sprint (`A`–`H`).
- **6 Switchable Skins:** **Obsidian Gold**, **Nordic Frost**, **Cyber Coral**, **Emerald Jade**, **Sunset Clay**, and **Royal Amethyst** (saved automatically in `localStorage`).
- **Guaranteed Solvable Scrambles:** Every new scramble is generated from the solved state using valid non-backtracking slides so 100% of boards are solvable.
- **Progress & Personal Bests:** Live move counter, timer, aligned tile counter (`x/26`), and per-mode personal bests saved in `localStorage`.
- **Synthesized Audio Feedback:** Zero-asset Web Audio API slide clicks, shuffle sweeps, and victory chimes with a mute toggle.

### How to Play
1. **Click or Tap** any letter tile in the same row or column as the empty slot to slide it (supports both single-tile moves and multi-tile row/column slides).
2. Or use your keyboard's **Arrow keys** (`↑` `↓` `←` `→`) or **WASD** keys to slide tiles into the empty space.
3. Tiles placed in their home position automatically highlight with an accent border and indicator dot.
4. Click **Restart** to retry the exact same scramble, or **New Scramble** to generate a fresh puzzle.

---

## 2. Technologies Used

| Technology | Role |
| --- | --- |
| **[React 19](https://react.dev/)** | Component architecture, game state, keyboard & HUD controls |
| **[Three.js](https://threejs.org/)** | 3D WebGL scene, `RoundedBoxGeometry` bevelled tiles, dynamic canvas letter textures, `PCFSoftShadowMap` lighting, raycasting, and damped animations |
| **[Vite](https://vite.dev/)** | Fast local development server and optimized production bundling |
| **[Lucide React](https://lucide.dev/)** | Crisp vector icons for the HUD, skin picker, and controls |
| **Web Audio API** | Zero-asset synthesized sound effects for tile slides, shuffles, and victory |
| **[Vercel](https://vercel.com/)** | Static production hosting configured via `vercel.json` |

---

## 3. How to Play It Locally

Make sure you have **Node.js** (v18 or newer) and **npm** installed.

```bash
# 1. Clone the repository
git clone https://github.com/thamizhchelvan/3d-alphabet-slide.git

# 2. Navigate into the project directory
cd 3d-alphabet-slide

# 3. Install dependencies
npm install

# 4. Start the local development server
npm run dev
```

Open the local URL printed in the terminal (typically `http://localhost:5173`).

To create a production build:

```bash
npm run build
```

---

## 4. How to Play Online

You can play the live deployed version right in your browser on Vercel:

👉 **[Play Alphabet Slide 3D Online — https://3d-alphabet-slide.vercel.app/](https://3d-alphabet-slide.vercel.app/)**

---

*Inspired by [15 Puzzle Online](https://kalam.games/game/number-slide/).*
