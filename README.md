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
| 🧬 **Mutation Zone** | Appears after 15 moves (Normal+). Numbers show safe neighbor count instead of mine count. Grows every 5 moves (max 9×9). |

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

### Classic Mode
| Preset | Grid | Mines | Moving | Distortion | Shields | Magnets | Insights | Mutation |
|--------|------|-------|--------|------------|---------|---------|----------|----------|
| Easy | 9×9 | 10 | 1 | 1 | 1 | 1 | 1 | — |
| Normal | 16×16 | 40 | 2 | 2 | 2 | 2 | 2 | ✓ |
| Hard | 30×16 | 99 | 3 | 3 | 3 | 3 | 3 | ✓ |
| Nightmare | 50×50 | 500 | 5 | 5 | 5 | 5 | 5 | ✓ |

### Nomad Mode 🧭
Move an avatar across the board. You can only reveal cells adjacent to your avatar — click revealed cells to walk via BFS pathfinding. The camera follows the avatar with mouse-wheel zoom (1.0×–3.5×) and a fog of war limits sight to a 3-cell radius. A minimap shows the bigger picture; click it (or press **T**) to teleport with a limited number of charges.

**Sub-mechanics:**
- ⚡ **Stamina** — Each step costs 1. Chord reveals refund +1 per newly revealed cell (cap: starting × 2). Run out and it's game over.
- 🕳️ **Tunnel Portals** — Linked pairs scattered on the board. Walk onto (or click) a portal to teleport to its partner for free.
- 🎲 **Fuzzy Zone** — A random region where shown numbers are off by ±1. Mutation zones override fuzzy visuals where they overlap.
- 👣 **Trail** — Your last 3 steps are marked; walking back along the trail costs 0 stamina.

| Preset | Grid | Mines | Stamina | Teleports | Tunnels | Fuzzy | Shields | Magnets | Insights | Mutation |
|--------|------|-------|---------|-----------|---------|-------|---------|---------|----------|----------|
| Easy | 9×9 | 10 | 15 | 5 | 2 | 3×3 | 1 | 1 | 1 | — |
| Normal | 16×16 | 40 | 25 | 5 | 2 | 4×4 | 2 | 2 | 2 | ✓ |

## Setup

```bash
npm install
```
```bash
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
