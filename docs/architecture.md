# Detona architecture

## Ownership

| Module | Responsibility |
| --- | --- |
| `src/main.ts` and `src/app/` | Start services, scale the stage, switch screens and coordinate a round. |
| `src/game/` | Resolve commands, advance the timer and implement game rules. This layer runs in Node without a browser, sound or Tauri. |
| `src/config/` and `src/types/` | Define difficulty presets, achievement metadata and shared data types. |
| `src/ui/` and `src/styles/` | Build menus, HUD and board elements. Translate pointer and keyboard input into commands. |
| `src/effects/` | Own feedback animations and track GSAP timelines. |
| `src/services/` | Play audio through Howler, track achievements and manage saved profiles. PlatformService isolates desktop calls. |
| `src/core/` | Provide the typed event bus and disposable scopes. |

## A turn

1. `BoardInput` maps pointer events on the grid to a cell and action. The Nomad minimap and T key use the same controller.
2. `GameController` sends the action to `GameEngine.act`. The engine checks the countdown before accepting input. A rejected command returns `null`.
3. `Board` generates mines at the first reveal and coordinates the mechanics. `Grid` owns the cells, flood fill and neighbor counts. Only a direct reveal grants a pickup. `NomadMode` owns route cost, trail, portals and teleport charges.
4. The engine updates `GameTimer`, emits typed events for achievements and returns an outcome to the controller. A 100 ms interval checks for timeouts between turns. The clock uses timestamps so frame rate does not determine elapsed time.
5. The controller selects audio and animations. `BoardView` retains one button per cell and updates changed appearances and decorations. CSS Grid places the buttons. The small Nomad overview uses a 2D canvas. Camera movement transforms the board as a group.

## Classic flags

Flags belong to cells. Classic mine movement and Insight placement consider both hidden and flagged cells. Movement changes only mine occupancy and recalculates clues. Magnet marks and distortion mines remain stationary. Reveal, flood fill and chord still skip flagged cells. For manual Classic flags, the achievement service uses the cell index to match a removal to the original guess even when the mine has moved.

## Nomad rules

- `game/nomad/BoardValidator` checks eight-way connectivity at generation and before committing an Insight mine. Large boards get up to four shuffled samples before incremental placement. Classic uses its original placement and Insight routines.
- `game/nomad/Tunnels` pairs distinct safe endpoints across shuffled quadrants. Each additional pair consumes unused endpoints. The board and both maps use the same one-based pair IDs.
- `game/nomad/Pathfinding` uses multi-source Dijkstra with the current position and free return trail as starting points. It minimizes stamina, then distance. Each route stores its step costs and a separate retraced prefix. Free downwind steps still extend the trail.
- `Wind` owns direction and turn count. The engine advances it after committing a valid action. Preview, pathfinding and execution share one direction for the entire route.
- `Supplies` handles placement, the finite camp reserve and capped recovery. Planning calls its read-only gain function. Arriving commits that gain once. The map and fog share `Exploration.radius`. `ExpeditionPanel` sends a camp command through the same controller as the other tools.
- `GameEngine` resolves a walk only for a different cell. `Board.canChord` limits Nomad chords to the occupied cell. The explicit chord action lets the player stay on a portal.
- `NomadControls` translates tools and handles last-stamina confirmation before committing a walk. `NomadOverlay` draws trail links, fog and clues on special cells. Camera, controls and animations share the round lifetime.
- `NomadMode.planWalk` supplies the same route and affordability status to the engine, the last-stamina warning and `NomadNavigation`. `RoutePreview` draws temporary SVG segments. The retraced prefix is explicit so energy costs can evolve independently of the trail.
- `Exploration` records visited areas when the avatar changes position. Looking up visibility, animating the camera and toggling Dev Mode are read-only. `MapRenderer` uses the same visibility model for both map sizes. `Minimap` owns selection and passes a confirmed teleport to the controller.

## Nomad layout

`bindNomadLayout` applies the input and orientation classes before measuring the viewport. `NomadDesktop` and `NomadMobile` reuse the round's map, zoom buttons, expedition kit and route summary. Each layout returns these nodes to the scene on removal. `NomadMobile` owns touch counters, hints and badges. `composePortrait` and `composeLandscape` arrange them around the board. Shared board and meter styles live in `nomad-panels.css`, touch styles in `nomad-mobile.css` and placement in each layout's stylesheet.

`StaminaMeter` reads the same walk plan as the overlay. Portrait shows projected stamina in the route summary. Landscape shows it beside the current stamina in the left panel.

`NomadFeedback` passes the fill animation returned by `Burst.animate` to `StaminaMeter.trackFill`. A new route preview cancels only that fill so the forecast starts at the committed stamina value. Finishing or cancelling an older animation leaves its replacement intact. The preview never needs to query the DOM for active animations.

Each Nomad layout owns a `StaminaMeter` and a `WindArrow`. The stamina rail clips the fill and forecasts while the recovery glow sits outside the clip. The wind SVG and its glow share one rotating parent. Keep both light shapes static in `nomad-feedback.css` and animate their opacity and scale. The meter burst owns the recovery pulse. `WindArrow.cancel()` stops the turn and its pulse together on resize, reduced motion or disposal.

`RouteSummary` edits changing text in place. `RoutePreview` keeps one target marker and reuses line elements until the preview clears. This avoids invalidating the board's styles on each change of route length. Equal forecasts can still have different destinations, so the route and minimap always follow the current target.

`NomadNavigation` prevents the default action of a cancelable `touchmove` while handling a route drag on the grid. This keeps a fast swipe from swallowing the next tap. The map continues to use a single click handler and respects the movement lock.

`GameEngine.act` reports committed stamina costs and gains separately in `Outcome.energy`. `NomadMode` records pickups in route order, including crystals collected at full capacity. Chord returns the actual refund and the neighboring cells it opened. The counter shows the final value immediately.

`NomadFeedback` plays pickups at intermediate steps of `Camera.walk` and at the destination after rendering. It mounts the signed amounts, measures the HUD, viewport and source cells together, then starts animations. Each arrival samples the current camera transform. A layout change can replace the meter.

`NomadParticles` anchors sparks to the cell, wind to the viewport and energy transfers to the active meter. It shares normalized curves across rounds. The first reveal schedules idle preparation of the current round's detached particles. An early pickup can run synchronously. `ParticlePool` limits retained nodes and allows temporary overflow. `Burst` releases each node once, including when resize, round disposal or reduced motion cancels an animation before its finish event. Effects leave input timing unchanged. With reduced motion the live values, wind direction and low stamina color remain visible.

Keep notification layout on `#app` as CSS custom properties. Selectors like `#app:has(...) .toast` caused Chrome to recalculate styles for the whole board on particle insertion and removal. Nomad fills the viewport without a transform, so it sets `--notifications-position: fixed` to keep the slide outside document overflow. Classic and menus retain absolute positioning relative to the app. The shared toast keeps the same animation, live region, queue and lifetime. The feedback browser suite checks the camp notification, overlapping bursts, reuse and cancellation on desktop and touch.

`Camera` animates the focus point in board coordinates. All layouts use `frameBoard` to fit the square including the leading tile gap, clamp zoom at the edges and provide matching minimap bounds. The board starts at 1×. On the first reveal, `desktopZoom` and `mobileZoom` apply the relevant preset unless the player already chose a zoom or Fit. Desktop zooms in over 450 ms on Hard and Nightmare, or immediately with reduced motion. Mobile applies its own scale immediately. Manual choices are separate for desktop and mobile and survive rotation. Resizing reprojects the focus point without interrupting a walk.

`NomadAvatar` draws the explorer inside the camera's position marker. The board imports the local `nomad.svg` as markup to move individual parts. Menus still use the static icon. The first reveal anchors the marker immediately. `NomadLanding` lowers the explorer for 168 ms and animates dust and recovery for another 152 ms while the camera follows its own timeline. A new movement can interrupt the landing. A subsequent move to a newly opened cell triggers a 200 ms hop, and a walk follows the existing route timeline. The avatar's pose never commits a move or releases the input lock. Its GSAP ticker stops on round disposal, at rest after game over, or when reduced motion is enabled.

`animateWarp` runs after the engine commits a teleport or tunnel crossing. At 108 ms into Teleport or 150 ms into Tunnel, the explorer disappears, the camera snaps to the destination and the controller renders the board there. Input unlocks at 300 ms or 450 ms respectively. Two temporary canvases anchor the light effects to the endpoint cells. Round disposal and reduced motion clear the effects. Reduced motion keeps the same input timing.

During a walk, `placeAvatar` centers the 37 px explorer at every step. At the last step it checks the destination cell after pickups. A remaining clue, tunnel, camp, shield or magnet moves the explorer to the corner at 24 px. The 100 ms size change starts at physical arrival and never delays input. If a short walk goes straight into a tunnel, the spiral picks up the current size and position at the entrance. The exit is rendered at the normal crossing time.

## Nomad round summary

`NomadMode` owns an `ExpeditionStats` instance per round. Only committed routes count as walks. Tailwind and retraced steps count as free. Camp construction is part of stamina spent. `Supplies` tracks actual recovery by source after applying the capacity limit. Shield pickups count even after use.

`Board.lose` captures progress and the fatal mine before revealing the grid. The final safe area reflects mines added by Insight or removed by shields. `GameEngine` attaches a frozen report to the terminal Nomad outcome. The report is independent of profile storage and is discarded on restart.

`ExpeditionSummary` waits for finite end effects and checks the round's abort signal before opening. Review keeps the same report and uses a separate camera target. It cannot move the avatar or commit a game action.

## Achievements

`AchievementService` handles shared rules, duplicate suppression, persistence and Prodigy. It registers `NomadAchievementService` once on the same event bus. The latter evaluates committed pickups, individual walks, successful tunnel crossings, Nomad victories and the final expedition report. The round ledger tracks distinct tunnel IDs separately from total trips. Downwind steps exclude the free retraced prefix. No preview or UI action awards progress.

Add Nomad awards to `NomadAchievementId` and `NOMAD_ACHIEVEMENTS`. The combined catalogue drives the menu and Prodigy requirements. The Nomad controller subscribes to new unlocks for the lifetime of its round, including general awards. The report remains read-only when reopened.

## How to Play

Add topics in `src/ui/menus/guide/general.ts` or in a group in `nomad.ts`. Each topic has a registered icon, a summary, labeled instructions and a tip. Use a shared string for common instructions or supply desktop and touch variants for actions. Read balance values from the rule modules and presets.

`HowToPlay.ts` keeps one selection per group for the open guide. Both the narrow portrait accordion and the two-pane layout use the same detail renderer. Changing orientation preserves the selected topic. The main menu owns the resize listener through its screen scope.

Set `scope` on General topics to `both` or `classic` for the mode label. The Nomad categories already identify their mode. To add a walkthrough, attach an array of `ExampleScene` objects to the topic's `examples` property. Each step describes the complete board, highlighted indices, counters and caption. Keep row and column counts constant within a scene.

Keep device-specific input instructions in the article. Every walkthrough uses the same captions on desktop and touch. Describe the action or result visible in the current step, including the cost or recovery when it matters. Use the final frame for the takeaway. When a scenario illustrates an exception, show it on the board and compare the result with the game rule in a test.

The shared examples live in `examples/shared.ts`. The helpers in `examples/field.ts` use a temporary `Grid` to calculate clues. For a mutation, provide the center index and board rows to `mutationField`. The game determines the zone radius, safe count and neighbors. Rendering uses `paintTile` without a game session, board input, event bus or profile access.

Nomad scenes are grouped in `examples/navigation.ts`, `survival.ts` and `exploration.ts`. Re-export new scenes through `examples/nomad.ts`. A `journey` snapshot stores the explorer's cell and trail indices in visit order. Each walking step spans one neighboring cell. Mark a jump with `warp` so the explorer disappears at the source and reappears at the destination. `ExampleJourney` animates consecutive snapshots using cell-relative coordinates. Rewinding, restarting and reduced motion render the destination directly.

`ExampleNavigation` uses the same map and route renderers as the game. The examples supply their own terrain, sight history and walk plans. Keep these independent of the active round. For a map step, `highlight` marks landmarks and `selected` identifies the teleport candidate. The tests in `tests/nomad-guide-examples.test.ts` check every topic and compare routes, costs, pickups and chords with a separate test board.

### Visual feedback in examples

Use `highlight` for cells to inspect and `cue` for their meaning. Gold marks a target, red warns of danger, purple identifies special actions and turquoise traces a free return. A neutral outline calls attention to a detail. The mint frame follows the explorer. Route previews retain the game's cost colors.

Set `actionCell` on the resulting step for a direct reveal, flag, chord or scan. A walk or teleport already identifies its destination through `journey`. `ExampleFeedback` uses this information to place one tap ring and start the shared reveal wave. A tunnel exit, a moving mine or a chain opening another cell does not generate a second tap.

`ExampleEffects` attaches transient effects to the current board snapshot. Keep new effects inside the board or counters so the player can pause them together. Only consecutive forward steps receive a previous snapshot. Verify cue and counter behavior in `tests/guide-feedback.test.ts`.

### Example playback

`GuideExamples` owns one inline player or touch dialog. Choose a step's `pace` when writing its scene. A normal explanation gets 2400 ms by default. Use `movement` for a simple action (1800 ms), `complex` for a rule with several effects (3200 ms) and `calculation` for arithmetic (3600 ms). The final snapshot stays visible until the reader navigates or replays.

`ExamplePlayer` owns the single step timer and tracks elapsed time across pauses. `ExampleProgress` animates the active step's fill using the remaining time. Selecting a step pauses playback. On desktop, Space toggles playback and the left and right arrow keys step through the example. Keep these bindings scoped to the open example so guide tabs retain their own arrow navigation. Reduced motion starts in manual mode and uses static indicators.

Dispose the player, progress animation and listeners on topic change, menu exit or screen disposal. Tests in `tests/guide-examples.test.ts` cover playback timing and compare the examples against game rules, including countdown changes.

### Guide browser checks

Run `npm run test:guide` with Node.js 20+ and Chrome installed. For Edge in PowerShell, set `$env:GUIDE_BROWSER = 'msedge'` first. The command builds the app, serves it on a temporary loopback port and uses Playwright Core with an isolated browser context for each test. The development preview can stay open.

The layout checks in `tests/browser/guide-layout.mjs` visit each topic, scenario and step with reduced motion enabled. They check overflow, button placement, step indicators and phone margins. Edit the viewport list in `tests/browser/guide.mjs` to reproduce a new screen size. The interaction checks cover keyboard navigation, switching scenarios, motion preferences, tab visibility, focus, touch rotation and replay. Each path ends by starting a game and opening the center cell.

Browser emulation covers layout and input handling. Check physical safe areas and touch comfort on a device before release.

## Lifetime and saves

`Services` and notifications live for the application lifetime. `ScreenManager` disposes the current screen before mounting the next. `GameScreen` also creates a fresh `Scope` and engine per round. Register listeners with its abort signal and release intervals and animations in `onDispose`. Keep game rules independent of animation callbacks.

`StorageService` merges older desktop profiles with defaults and serializes snapshots in write order. Await `flush()` before quitting or resetting a profile. Keep existing achievement IDs and storage keys stable. Use a throwaway application identifier when testing destructive actions in Tauri.

### Logo assets

The menu, credits and game header use [game_logo.svg](../public/assets/images/game_logo.svg). The opening animation and credits share [black-hope.svg](../src/ui/splash/black-hope.svg). Keep the Black Hope path IDs and transforms intact because `LogoGeometry` samples them for the animation.

Run `npm run export:logo` after changes to the studio artwork or motion. It records the logo layer as a transparent, self-contained [animated SVG](../src/ui/splash/black-hope-animated.svg) that plays once and holds the original mark. Use `npm run export:logo -- --check` with the same Chrome version to check the export. The game renders the logo and viewport-sized star field together on a shared clock. The standalone export stays out of the production bundle.

### Menu background and visual effects

`MainMenu` mounts a single `MenuRoute` outside the scaled desktop stage. The terrain and markers are painted when the viewport changes. CSS moves the terrain, dashes and beacons. Page navigation retains the layer and dims it for the guide and achievements. Disposing the menu removes the entire layer before a round starts.

`effectsEnabled` defaults to true. Settings and profile resets emit `effectsChanged`, and `main.ts` reflects the preference on the document for CSS and menu controls. A round reads the setting once. When disabled, skip feedback allocation and use immediate camera and Insight completion paths. Keep the engine responsible for movement, stamina costs and pickups. Notifications still expire when CSS animations are disabled.

Run `npm run test:qa -- effects` to check rotation, menu lifetime, sound independence, instant actions and re-enabling effects.

## Extending the game

- For a new icon, put a standalone SVG in `public/assets/icons/` with `viewBox="0 0 64 64"` and a 32 × 32 px intrinsic size. Register its filename stem and accessible label in `src/config/icons.ts`. Use `icon()` for decorative artwork and `iconLabel()` for changing counters. The magnet cursor shares the board icon and uses a centered hotspot at (16, 16).
- For a new difficulty, update the preset configuration, labels, win statistics and achievement rules. Update the preset tables in the README.
- For a new mechanic, add the rule under `game/mechanics`, call it from the board or engine and cover it with a seeded board and an injected clock. Keep presentation in `CellView`, the HUD, CSS and effects.
- For a new screen, return a `Screen` function and register any global handlers with its scope.

## Verification

Run `npm test` and `npm run build`. Before a desktop release, also run `npm run tauri:build`.

- Check all six presets, first-click safety, flags and restart. Verify the 50 x 50 layout at the target resolution.
- In Nomad, walk, retrace, zoom, enter a tunnel, press T and teleport. Restart and confirm a single key press toggles targeting once.
- Trigger a countdown, hit a mine and leave immediately. Restart during Insight and return to the menu. Check for lingering sound, animation or console errors.
- Verify the guide, credits, settings, achievement cards and dialogs. Restart the desktop app to verify preference persistence.
