import { Application, Container, Graphics, Rectangle, Sprite, Texture, FederatedPointerEvent } from 'pixi.js';
import { Board } from './board';
import { CellState, CONFIG, DEV_MODE } from './shared';
import { TextureManager } from './rendering';
import { HUD, TooltipManager } from './ui';
import { AnimationManager, DistortionEffect } from './effects';
import { sound } from '@pixi/sound';
import gsap from 'gsap';

const { cols: COLS, rows: ROWS } = CONFIG;

export class Game {
  private app: Application;
  private board: Board;
  private gridContainer: Container;
  private sprites: Sprite[][] = [];
  private cellSize: number;
  private textures: Map<string, Texture>;
  private hud: HUD;
  private tooltip: TooltipManager;
  private distortion: DistortionEffect;
  private magnetCursor: string;
  private insightLocked = false;
  private zoneOverlay: Graphics;

  private startTime = 0;
  private timerRunning = false;
  private lastDisplayedSecond = -1;
  private countdownState = {
    active: false,
    remaining: 0,
    lastTick: 0,
    paused: false,
  };

  constructor(app: Application) {
    this.app = app;
    this.board = new Board(COLS, ROWS, CONFIG.mines, CONFIG.movingMines, CONFIG.distortionMines, CONFIG.shields, CONFIG.magnets, CONFIG.insights, CONFIG.mutationZone);

    const padding = 20;
    const headerHeight = 50;
    const availW = app.screen.width - (padding * 3);
    const availH = app.screen.height - padding - (headerHeight * 1.5);
    this.cellSize = Math.max(8, Math.min(30, Math.floor(Math.min(availW / COLS, availH / ROWS))));

    this.textures = TextureManager.generateTextures(app, this.cellSize);
    this.magnetCursor = TextureManager.createEmojiCursor('🧲', 32);

    this.hud = new HUD(app, CONFIG, () => this.tryReset());
    this.distortion = new DistortionEffect(app.stage);

    this.gridContainer = new Container();
    this.gridContainer.label = 'GridContainer';
    app.stage.addChild(this.gridContainer);

    this.sprites = TextureManager.createGridSprites(ROWS, COLS, this.cellSize, this.gridContainer, this.textures);

    this.zoneOverlay = new Graphics();
    this.zoneOverlay.label = 'ZoneOverlay';
    this.zoneOverlay.position.set(-2.5, -2.5);
    this.gridContainer.addChild(this.zoneOverlay);

    this.tooltip = new TooltipManager(app);
    this.tooltip.setupEvents(this.hud, this.gridContainer, this.board, this.cellSize, COLS, ROWS);

    this.setupInput();

    if (DEV_MODE) this.board.devInit();
    this.updateView();
    this.layout();

    window.addEventListener('resize', () => this.layout());
    sound.play('theme', { volume: 0.5, loop: true });
    app.ticker.add(() => this.updateTimer());
  }

  // ── Layout ─────────────────────────────────────────────

  private layout() {
    const gridWidth = COLS * this.cellSize;
    const gridHeight = ROWS * this.cellSize;
    const headerHeight = 50;
    const footerHeight = 30;
    const totalHeight = headerHeight + gridHeight + footerHeight;

    const gridOffsetX = Math.floor((this.app.screen.width - gridWidth) / 2);
    const gridOffsetY = Math.floor((this.app.screen.height - totalHeight) / 2) + headerHeight;
    const headerY = gridOffsetY - headerHeight + 25;

    this.gridContainer.position.set(gridOffsetX, gridOffsetY);
    this.hud.layout(gridWidth, gridHeight, gridOffsetX, gridOffsetY, headerY);
  }

  // ── Input ──────────────────────────────────────────────

  private setupInput() {
    const gridW = COLS * this.cellSize;
    const gridH = ROWS * this.cellSize;

    this.gridContainer.eventMode = 'static';
    this.gridContainer.hitArea = new Rectangle(0, 0, gridW, gridH);
    this.gridContainer.cursor = 'pointer';

    this.gridContainer.on('pointerdown', (e: FederatedPointerEvent) => {
      const local = this.gridContainer.toLocal(e.global);
      const cx = Math.floor(local.x / this.cellSize);
      const cy = Math.floor(local.y / this.cellSize);
      if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) return;

      if (this.insightLocked) return;

      if (e.button === 1) {
        // Middle click — Insight
        if (this.board.insightCharges <= 0 || this.board.gameOver) return;
        const cell = this.board.cells[cy][cx];
        if (cell.state !== CellState.Hidden) return;

        if (!this.timerRunning && !this.board.gameOver) {
          this.startTime = Date.now();
          this.timerRunning = true;
        }

        this.insightLocked = true;

        const prevZoneRadiusInsight = this.board.mutationZone?.radius ?? -1;
        const result = this.board.insightReveal(cx, cy);

        if (result === 'win') this.timerRunning = false;

        // Play mutation sound on zone activation or growth from insight
        const curZoneRadiusInsight = this.board.mutationZone?.radius ?? -1;
        if (curZoneRadiusInsight >= 0 && curZoneRadiusInsight !== prevZoneRadiusInsight) {
          sound.play('mutation', { volume: 0.5, speed: 1.5 });
        }

        AnimationManager.playInsight(
          this.gridContainer, cx, cy, this.cellSize,
          result === 'insightMine',
          () => {
            this.insightLocked = false;
            AnimationManager.showMinePopup(this.app.stage, this.hud.mineCountText.position, '+1');
            sound.play(result === 'insightMine' ? 'radar' : 'reveal', { volume: 0.5 });

            if (result === 'win') {
              AnimationManager.playResult(
                'win', this.gridContainer, this.hud, this.distortion,
                this.countdownState,
                (s) => this.addCountdownTime(s),
                false,
                () => this.updateView(),
              );
            }

            this.updateView();
          },
        );
        return;
      }

      if (e.button === 0) {
        const cell = this.board.cells[cy][cx];
        const wasConfused = cell.confused;

        if (this.countdownState.paused) {
          this.countdownState.paused = false;
          this.countdownState.lastTick = Date.now();
        }

        const snapshot = this.board.snapshotRevealedNumbers();
        const prevZoneRadius = this.board.mutationZone?.radius ?? -1;

        let result: string;
        if (cell.state === CellState.Revealed && cell.adjacentMines > 0) {
          result = this.board.chordReveal(cx, cy);
        } else {
          if (!this.timerRunning && !this.board.gameOver) {
            this.startTime = Date.now();
            this.timerRunning = true;
          }
          result = this.board.reveal(cx, cy, true);
        }

        if (result === 'mine' || result === 'win') this.timerRunning = false;

        // Play mutation sound on zone activation or growth
        const curZoneRadius = this.board.mutationZone?.radius ?? -1;
        if (curZoneRadius >= 0 && curZoneRadius !== prevZoneRadius) {
          sound.play('mutation', { volume: 0.5, speed: 1.5 });
        }

        AnimationManager.playResult(
          result, this.gridContainer, this.hud, this.distortion,
          this.countdownState,
          (s) => this.addCountdownTime(s),
          wasConfused,
          () => this.updateView(),
        );

        if (result === 'shielded' || result === 'distortion') {
          AnimationManager.showMinePopup(this.app.stage, this.hud.mineCountText.position, '-1', 0x63b3ed);
        }

        this.flashChangedNumbers(snapshot);
      } else if (e.button === 2) {
        this.board.toggleFlag(cx, cy);
        this.updateView();
      }
    });
  }

  // ── Timer ──────────────────────────────────────────────

  private addCountdownTime(seconds: number) {
    this.countdownState.remaining = Math.max(0, this.countdownState.remaining + seconds);
  }

  private updateTimer() {
    if (!this.timerRunning) return;

    if (this.countdownState.active && !this.countdownState.paused) {
      const now = Date.now();
      const delta = (now - this.countdownState.lastTick) / 1000;
      this.countdownState.lastTick = now;
      this.countdownState.remaining = Math.max(0, this.countdownState.remaining - delta);

      if (this.countdownState.remaining <= 0) {
        sound.stop('countdown');
        sound.resume('theme');
        this.countdownState.remaining = 0;
        this.timerRunning = false;
        this.board.triggerGameOver();
        this.hud.statusText.text = '💀';
        AnimationManager.stop(this.hud.timerText);
        this.updateView();
        sound.play('explosion', { volume: 0.5 });
        const origX = this.gridContainer.x;
        gsap.to(this.gridContainer, {
          x: origX + 6, duration: 0.04, repeat: 7, yoyo: true, ease: 'power1.inOut',
          onComplete: () => { this.gridContainer.x = origX; },
        });
        return;
      }

      const remaining = Math.ceil(this.countdownState.remaining);
      if (remaining !== this.lastDisplayedSecond) {
        this.lastDisplayedSecond = remaining;
        const mins = Math.floor(remaining / 60);
        const secs = String(remaining % 60).padStart(2, '0');
        this.hud.timerText.text = `⏳ ${mins}:${secs}`;
        if (remaining <= 10) {
          this.hud.timerText.style.fill = 0xe53e3e;
          AnimationManager.shake(this.hud.timerText, 2, 0.05, -1);
        } else {
          this.hud.timerText.style.fill = 0xf6ad55;
          AnimationManager.stop(this.hud.timerText);
        }
      }
    } else if (!this.countdownState.active) {
      const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
      if (elapsed !== this.lastDisplayedSecond) {
        this.lastDisplayedSecond = elapsed;
        const mins = Math.floor(elapsed / 60);
        const secs = String(elapsed % 60).padStart(2, '0');
        this.hud.timerText.text = `⏱ ${mins}:${secs}`;
      }
    }
  }

  // ── View ───────────────────────────────────────────────

  private updateView() {
    TextureManager.updateGridSprites(ROWS, COLS, DEV_MODE, this.board.cells, this.sprites, this.textures);
    this.hud.update(this.board, CONFIG);
    this.gridContainer.cursor = this.board.magnetActive ? this.magnetCursor : 'pointer';
    this.drawZoneOverlay();
  }

  private drawZoneOverlay() {
    this.zoneOverlay.clear();
    const zone = this.board.mutationZone;
    if (!zone) return;

    const cs = this.cellSize;
    const { cx, cy, radius } = zone;
    const x0 = Math.max(0, cx - radius);
    const y0 = Math.max(0, cy - radius);
    const x1 = Math.min(COLS - 1, cx + radius);
    const y1 = Math.min(ROWS - 1, cy + radius);

    const px = x0 * cs;
    const py = y0 * cs;
    const pw = (x1 - x0 + 1) * cs;
    const ph = (y1 - y0 + 1) * cs;

    // Semi-transparent green overlay
    this.zoneOverlay.rect(px, py, pw, ph).fill({ color: 0x00ff00, alpha: 0.06 });

    // Dashed border
    const dashLen = 4;
    const gapLen = 3;
    const drawDashedLine = (sx: number, sy: number, ex: number, ey: number) => {
      const dx = ex - sx;
      const dy = ey - sy;
      const len = Math.sqrt(dx * dx + dy * dy);
      const ux = dx / len;
      const uy = dy / len;
      let d = 0;
      while (d < len) {
        const segEnd = Math.min(d + dashLen, len);
        this.zoneOverlay.moveTo(sx + ux * d, sy + uy * d)
          .lineTo(sx + ux * segEnd, sy + uy * segEnd)
          .stroke({ width: 1.5, color: 0x66ff66, alpha: 0.7 });
        d = segEnd + gapLen;
      }
    };

    drawDashedLine(px, py, px + pw, py);
    drawDashedLine(px + pw, py, px + pw, py + ph);
    drawDashedLine(px + pw, py + ph, px, py + ph);
    drawDashedLine(px, py + ph, px, py);
  }

  private flashChangedNumbers(snapshot: Map<string, number>) {
    const changed: Sprite[] = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = this.board.cells[y][x];
        if (cell.state !== CellState.Revealed || cell.mine) continue;
        const key = `${x},${y}`;
        const old = snapshot.get(key);
        if (old !== undefined && old !== cell.adjacentMines) {
          changed.push(this.sprites[y][x]);
        }
      }
    }
    if (changed.length > 0) {
      AnimationManager.flashSprites(changed, 0xff6b6b);
    }
  }

  // ── Reset ──────────────────────────────────────────────

  private tryReset() {
    if (this.board.gameOver || this.timerRunning) {
      sound.play('start', { volume: 0.5 });
      this.reset();
    }
  }

  private reset() {
    if (this.countdownState.active) {
      sound.stop('countdown');
      sound.resume('theme');
      AnimationManager.stop(this.hud.timerText);
    }
    this.board.reset();
    if (DEV_MODE) this.board.devInit();
    this.timerRunning = false;
    this.insightLocked = false;
    this.startTime = 0;
    this.lastDisplayedSecond = -1;
    this.countdownState = { active: false, remaining: 0, lastTick: 0, paused: false };
    this.hud.reset(CONFIG);
    this.distortion.deactivate(this.hud.gameLogo);
    this.updateView();
  }
}
