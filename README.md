# Detona 💣

A Minesweeper variant built with HTML, CSS and TypeScript. Play in a browser or in the Tauri desktop app.

## How to Play

- **Left click** — Reveal a cell
- **Right click** — Toggle flag
- **Middle click** — Use Insight (if available)
- **Left click on a numbered cell** — In Classic, a chord opens the remaining neighbors when the flag count matches the clue. A misplaced flag can expose a mine. If all neighbors are open or flagged, the click does not count as a move.
- **Click the emoji** — Reset the game

## Mechanics

### Mines
| Type | Description |
|------|-------------|
| 💣 **Mine** | Classic mine. Hit one and it's game over. |
| 🚀 **Moving Mine** | In Classic, a mine can leave a flagged cell or move under a flag. Flags stay on their squares. Recheck nearby clues before a chord. |
| 💥 **Distortion Mine** | Triggers a 30s countdown and confuses nearby cells. |

### Power-ups
| Type | Description |
|------|-------------|
| 🛡️ **Shield** | Absorbs one mine hit. Grants +15s during countdown. |
| 🧲 **Magnetic Pulse** | Click the magnet directly to collect it. A chain reveal, chord or Insight grants no charge. The next scan pins a hidden mine in a 3×3 area. |
| 👁️ **Insight** | Middle-click to flag a mine or reveal a safe cell. Adds a mine elsewhere if possible. In Classic, the new mine can appear under a flag and auto-flagged mines can still move. |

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
| Magnet collected | Pauses until the next valid reveal or chord |
| Timer reaches 0 | Game over |

## Presets

### Classic Mode
| Preset | Grid | Mines | Moving | Distortion | Shields | Magnets | Insights | Mutation |
|--------|------|-------|--------|------------|---------|---------|----------|----------|
| Easy | 9×9 | 10 | 1 | 1 | 1 | 1 | 1 | — |
| Normal | 16×16 | 40 | 2 | 2 | 2 | 2 | 2 | ✓ |
| Hard | 25×25 | 125 | 3 | 3 | 3 | 3 | 3 | ✓ |
| Nightmare | 50×50 | 500 | 5 | 5 | 5 | 5 | 5 | ✓ |

Desktop Classic keeps the board centered between Power-ups and Field. On Nightmare, scroll over the board to zoom, hold **Space** and drag to pan, and press **0** to fit the entire board.

In mobile Classic, choose **Reveal** or **Flag** and tap a cell. Hold a covered cell in Reveal mode to toggle a flag. Tap an open number to chord. **Insight** applies to one valid target and then restores your previous tool. Tap a panel icon for details.

In landscape, stats and zoom controls sit to the left of the board, with the timer and tools on the right. Rotating the device keeps your selected tool, zoom and board position.

Pinch or use **−** and **+** to zoom, drag to pan, and tap the zoom value to fit the board. Easy and Normal start at 1×, Hard at 2×, and Nightmare at 5×.

### Nomad Mode 🧭
Reveal a starting cell, then open adjacent cells to advance for free. Select a revealed cell to walk there. The game chooses the route that spends the least stamina, breaking ties by distance. Use the mouse wheel or **− / +** to zoom. The camera follows the avatar and visibility fades beyond three cells.

Use **Reveal**, **Flag**, **Insight** and **Teleport** on the toolbar. Right-click flags, middle-click uses Insight and **T** toggles teleport targeting. Choose another revealed cell on the board while targeting, or click it directly on the desktop minimap. A successful warp costs one charge. Insight can add a mine only where it preserves a walking path to every safe cell and leaves tunnels and pickups intact.

- **Route preview** — With Reveal selected, hover over another open cell to see steps, stamina cost and free steps. Teal marks free steps, gold marks paid steps and red indicates a blocked or unaffordable destination. On touch screens, hold and slide across open cells to choose a route. Release to walk or slide off the board to cancel.
- **Exploration** — The first three rings are fully visible. Rings four and five grow dimmer. Beyond them, explored terrain remains as silhouettes. Walking records every step. Warping only reveals the area around your destination.
- **Expedition map** — Press **M**, click the expand button or tap the mobile minimap. Select an open cell and confirm with **Teleport**. Close the map to cancel. The small map shows your route, field of view, trail, flags and linked tunnel pairs.

**Sub-mechanics:**
- ⚡ **Stamina** — A step normally costs 1. A walk ending at zero after recovery requires confirmation and ends the round. Match the flags around your current cell and tap it or press **Chord** to open its remaining neighbors. Recover 1 per newly revealed cell up to twice your starting stamina.
- 🕳️ **Tunnel Portals** — Walk to a revealed portal to warp. Tap the portal under you to travel back or use **Chord** to stay there. Walking costs stamina, the crossing is free.
- 🎲 **Fuzzy Zone** — A random region where shown numbers are off by ±1. Mutation zones override fuzzy visuals where they overlap.
- 👣 **Trail** — Retrace up to three steps for free. Returning consumes those steps. Tunnels and teleports clear the trail.

| Preset | Grid | Mines | Stamina | Teleports | Tunnel pairs | Fuzzy | Shields | Magnets | Insights | Mutation |
|--------|------|-------|---------|-----------|---------|-------|---------|---------|----------|----------|
| Easy | 9×9 | 10 | 15 | 5 | 2 | 3×3 | 1 | 1 | 1 | — |
| Normal | 16×16 | 40 | 25 | 5 | 2 | 4×4 | 2 | 2 | 2 | ✓ |
| Hard | 25×25 | 125 | 40 | 4 | 3 | 5×5 | 3 | 3 | 3 | ✓ |
| Nightmare | 40×40 | 320 | 60 | 3 | 4 | 6×6 | 4 | 4 | 4 | ✓ |

Nomad starts with the whole board visible at 1×. After the first reveal, the camera follows your explorer at the zoom shown below. Choosing a zoom or selecting **Fit** before the first reveal overrides the automatic zoom. Select the zoom value between **−** and **+** to fit the whole board again.

| Device | Easy | Normal | Hard | Nightmare |
| --- | --- | --- | --- | --- |
| Desktop | 1× | 1× | 1.4× | 2.2× |
| Mobile | 1× | 1.6× | 2.4× | 3.4× |

#### Expedition kit

Open the expedition kit to check supplies or build a camp.

| Preset | Crystals | Camps | Wind changes every |
| --- | ---: | ---: | --- |
| Easy | 2 | 1 | Off |
| Normal | 3 | 2 | 8 turns |
| Hard | 5 | 2 | 7 turns |
| Nightmare | 8 | 3 | 6 turns |

- **Energy Crystal** — Gain up to 5 stamina on arrival. Opening a crystal directly collects it. A chain, chord or Insight reveals it for a later walk or teleport. Each crystal works once.
- **Campfire** — Choose **Build camp** on an ordinary open cell. Spend 3 stamina and one kit. Leave at least 1 stamina after building. Every return restores up to 2 from a reserve of 6. Standing at camp extends sight by one ring, even when its energy is spent.
- **Wind** — The arrow shows the free direction. Moving directly against it costs 2. Sideways and diagonal steps cost 1. Retracing remains free. A whole walk counts once. Flag changes and rejected inputs do not count.

Routes minimize the gross cost of steps, with recovery shown separately in parentheses. Each step must be affordable before collecting its reward. An arrival can rescue a walk at zero, but the player cannot borrow energy from a later cell.

#### Expedition summary

After a Nomad win, mine hit or exhaustion, review your journey, energy and supplies. Exploration measures the safe cells opened before the board was revealed. Steps count walks over open cells, including free retracing and downwind steps. Stamina spent includes camp construction.

Select **View Board** or press **Escape** to inspect the board. Select a cell to zoom in or recenter the view. The fatal mine has a gold outline. **Summary** reopens the same report, **Play Again** starts a fresh round at the same difficulty and **Menu** returns to the main menu.

The summary lists achievements earned during this expedition, including general awards. Hover, focus or tap an icon for the description. Use the arrows or swipe to browse longer lists.

#### Achievements

Open **Achievements** to track progress across **All** (33), **General** (22) and **Nomad** (11). Locked cards show a dimmed icon and hide their title and goal. Prodigy requires all 32 other achievements.

## Development

Run `npm ci` once. Choose one development command at a time. Tauri starts its own Vite server on the same port.

| Command | Result |
| --- | --- |
| `npm run dev` | Browser game at [localhost:8081](http://localhost:8081/) |
| `npm run balance:nomad` | [Nomad balance checks](docs/nomad-balance.md) on 40,000 seeded boards and 800 simulated runs |
| `npm run tauri:dev` | Desktop app with hot reload |
| `npm test` | Vitest regression tests |
| `npm run test:guide` | Build and check How to Play in headless Chrome on desktop, phone and tablet layouts |
| `npm run build` | Type-check the game and tests, then build the web app in `dist/` |
| `npm run export:logo` | Regenerate the standalone [animated Black Hope SVG](src/ui/splash/black-hope-animated.svg) from the splash renderer and [static mark](src/ui/splash/black-hope.svg) using Chrome |
| `npm run tauri:build` | Build the Windows app and NSIS installer and copy both to `releases/` |

The [guide browser checks](docs/architecture.md#guide-browser-checks) use Node.js 20 or later and an installed copy of Chrome. Set `GUIDE_BROWSER=msedge` to use Edge instead.

Desktop builds require the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). Keep any generated `WebView2Loader.dll` alongside `Detona.exe`.

Browser sessions keep the profile in memory. The desktop app saves sound and effects preferences, achievements and stats in `player-data.json`.

**Settings → Effects** controls visual effects independently of Sound. Turn it off for a static menu map and instant actions in Classic and Nomad. Timers, fog of war, route previews, warnings and achievements still work.

### Development preview

The Vite development server opens a preview toolbar above the game. **Desktop** starts at Full HD. **Mobile** starts at iPhone 15 in portrait. Switching presets or rotating the viewport preserves the active round. The dimensions show the game viewport in CSS pixels, even when the preview is scaled down to fit.

**Dev Mode** shows the contents of covered cells after the first reveal, including mines and pickups. It also clears Nomad fog while active. Toggle it off to restore the normal view without restarting the round.

**Fullscreen** uses the entire display where supported. Exit fullscreen to restore the selected preset. Device presets simulate viewport size only. Production builds open the game directly.

See the [architecture and testing guide](docs/architecture.md) for module boundaries, the turn lifecycle and the release checklist.

## Icon credits

Detona uses locally stored [SVG icons](public/assets/icons/). The board has dedicated designs for flags and both mine types. Other icons were redrawn with [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) as a visual reference. The original set is covered by the [MIT license](public/assets/icons/LICENSE.txt).
