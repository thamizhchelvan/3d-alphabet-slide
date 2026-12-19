# A–Z Slide — 3D Alphabet Sliding Puzzle

A tactile 3D **A–Z Alphabet Sliding Puzzle** built with **React**, **Vite**, and **Three.js**, inspired by [thamizhchelvan/3x3-puzzle](https://github.com/thamizhchelvan/3x3-puzzle).

## Features

- **A–Z Full Mode (6×5):** Arrange all 26 letters (**A–Z**) in order inside a balanced 6×5 3D tray with 3 fixed end-cap blocks and 1 empty slot.
- **Additional Grid Modes:** Also includes **A–O (4×4)** and **A–H (3×3)** for quick rounds.
- **6 Switchable Skins:**
  - **Obsidian Gold**
  - **Nordic Frost**
  - **Cyber Coral**
  - **Emerald Jade**
  - **Sunset Clay**
  - **Royal Amethyst**
- **Tactile 3D Board:** Bevelled `RoundedBoxGeometry` tiles, soft real-time shadows, hover-lift feedback, pointer-parallax tilt, and a celebratory 3D wave animation when solved.
- **Guaranteed Solvable Scrambles:** Generated via valid non-backtracking moves from the solved state.
- **Per-Mode Personal Bests & Web Audio:** Tracks best moves/time per mode in `localStorage` and synthesizes slide, shuffle, and win chimes via the Web Audio API.

## Local Development

```bash
npm install
npm run dev
```

## Deploy to Vercel (Free Plan)

This project is a 100% static Vite + React SPA (`vercel.json` included) and deploys directly to Vercel's free Hobby plan:

1. Push this folder to a GitHub/GitLab/Bitbucket repository and import it in [vercel.com](https://vercel.com) (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
2. Or deploy directly from the terminal with Vercel CLI:
   ```bash
   npx vercel
   ```
