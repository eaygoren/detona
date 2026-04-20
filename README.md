# Detona 💣

A Minesweeper variant with dynamic mechanics, power-ups, and countdown system built with PixiJS.

## How to Play

- **Left click** — Reveal a cell
- **Right click** — Toggle flag
- **Middle click** — Use Insight (if available)
- **Left click on numbered cell** — Chord reveal (when adjacent mines are fully flagged)
- **Click the emoji** — Reset the game

## Mechanics

### Mines
| Type | Description |
|------|-------------|
| 💣 **Mine** | Classic mine. Hit one and it's game over. |
| 🚀 **Moving Mine** | Relocates to a new hidden cell after each move. |
| 💥 **Distortion Mine** | Not a real mine — triggers a 30s countdown and confuses nearby cells. |

### Power-ups
| Type | Description |
|------|-------------|
| 🛡️ **Shield** | Absorbs one mine hit. Grants +15s during countdown. |
| 🧲 **Magnetic Pulse** | Scans 3×3 area on your next click, pins a hidden mine in place. Pauses countdown. |
| 👁️ **Insight** | Middle-click to peek at a cell: auto-flags mines, reveals safe cells. Adds +1 random mine per use. |

### Special Zones
| Type | Description |
|------|-------------|
| ❓ **Confused Cell** | Created by distortion explosions. Correct moves here grant +5s instead of +3s. |
| 🧬 **Mutation Zone** | Appears after 15 moves. Numbers show safe neighbor count instead of mine count. Grows every 5 moves. |

### Countdown Timer ⏳
Activated when a distortion mine is triggered.

| Event | Effect |
|-------|--------|
| Safe reveal | +3s |
| Confused cell reveal | +5s |
| Shield collected | +15s |
| Second distortion hit | -5s |
| Magnet collected | Pauses until next click |
| Timer reaches 0 | Game over |

## Presets

| Preset | Grid | Mines | Moving | Distortion | Shields | Magnets | Insights |
|--------|------|-------|--------|------------|---------|---------|----------|
| Small | 9×9 | 10 | 1 | 1 | 1 | 1 | 1 |
| Medium | 16×16 | 40 | 2 | 2 | 2 | 2 | 2 |
| Large | 30×16 | 99 | 3 | 3 | 3 | 3 | 3 |
| Massive | 50×50 | 500 | 5 | 5 | 5 | 5 | 5 |

## Setup

```bash
npm install
npm run dev
```

## Build

Build the standalone executable:

```bash
npm run tauri:build
```

Output: `releases/Detona.exe`

> Requires [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) (Rust, WebView2, etc.)

> Rust setup: [`requirements/rustup-init.exe`](requirements/)

## Tech Stack

**[PixiJS](https://pixijs.com/) · [TypeScript](https://www.typescriptlang.org/) · [GSAP](https://gsap.com/) · [@pixi/sound](https://pixijs.io/sound/examples/) · [Vite](https://vite.dev/) · [Tauri](https://v2.tauri.app/)**
