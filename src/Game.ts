import {
  Application,
  Container,
  Graphics,
  Text,
  Sprite,
  Texture,
  Rectangle,
  FederatedPointerEvent,
  DisplacementFilter,
} from 'pixi.js';
import { Board, CellState } from './Board';
import { CONFIG, DEV_MODE } from './config';
import gsap from 'gsap';
import { sound } from '@pixi/sound';

const { cols: COLS, rows: ROWS, mines: MINES, movingMines: MOVING_MINES, distortionMines: DISTORTION_MINES, shields: SHIELDS, magnets: MAGNETS } = CONFIG;
const GAP = 5;

const NUMBER_COLORS: Record<number, number> = {
  1: 0x4fc3f7,
  2: 0x81c784,
  3: 0xe57373,
  4: 0xba68c8,
  5: 0xff8a65,
  6: 0x4dd0e1,
  7: 0xf06292,
  8: 0x90a4ae,
};

export class Game {
  private app: Application;
  private board: Board;
  private gameLogo!: Sprite;
  private gridContainer: Container;
  private sprites: Sprite[][] = [];
  private cellSize: number;
  private textures = new Map<string, Texture>();
  private mineCountText: Text;
  private timerText: Text;
  private statusText: Text;
  private shieldText: Text;
  private distortionMineText: Text;
  private magnetText: Text;
  private tooltipContainer!: Container;
  private tooltipBg!: Graphics;
  private tooltipText!: Text;
  private tooltipTween: gsap.core.Tween | null = null;
  private lastTooltipKey = '';
  private magnetCursor = '';
  private startTime = 0;
  private timerRunning = false;
  private lastDisplayedSecond = -1;
  private countdownActive = false;
  private countdownRemaining = 0;
  private countdownLastTick = 0;
  private countdownPaused = false;
  private muteText: Text;
  private muted = false;

  constructor(app: Application) {
    this.app = app;
    this.board = new Board(COLS, ROWS, MINES, MOVING_MINES, DISTORTION_MINES, SHIELDS, MAGNETS);

    const padding = 20;
    const headerHeight = 50;
    const availW = app.screen.width - (padding * 3);
    const availH = app.screen.height - padding - (headerHeight * 1.5);
    this.cellSize = Math.max(8, Math.min(30, Math.floor(Math.min(availW / COLS, availH / ROWS))));

    this.generateTextures();
    this.magnetCursor = this.createEmojiCursor('🧲', 32);

    this.gameLogo = Sprite.from('logo_small');
    this.gameLogo.anchor.set(0.5, 0.5);
    this.gameLogo.scale.set(0.6, 0.6);
    app.stage.addChild(this.gameLogo);

    // Mine counter
    this.mineCountText = new Text({
      text: `💣 ${MINES}`,
      style: { fontSize: 18, fill: 0xffffff, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
    });
    this.mineCountText.anchor.set(0, 0.5);
    app.stage.addChild(this.mineCountText);

    // Timer
    this.timerText = new Text({
      text: '⏱ 0:00',
      style: { fontSize: 18, fill: 0xffffff, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
    });
    this.timerText.anchor.set(1, 0.5);
    app.stage.addChild(this.timerText);

    // Mute button
    this.muteText = new Text({
      text: '🔊',
      style: { fontSize: 23, fill: 0xffffff, trim: true },
    });
    this.muteText.anchor.set(0, 0.5);
    this.muteText.eventMode = 'static';
    this.muteText.cursor = 'pointer';
    this.muteText.on('pointerdown', () => {
      this.muted = !this.muted;
      if (this.muted) {
        sound.muteAll();
        this.muteText.text = '🔇';
      } else {
        sound.unmuteAll();
        this.muteText.text = '🔊';
      }
    });
    app.stage.addChild(this.muteText);

    // Status emoji (reset button)
    this.statusText = new Text({
      text: '😀',
      style: { fontSize: 40, fill: 0xffffff, trim: true },
    });
    this.statusText.anchor.set(0.5, 0.5);
    this.statusText.eventMode = 'static';
    this.statusText.cursor = 'pointer';
    this.statusText.on('pointerdown', () => {
      if (this.board.gameOver || this.timerRunning) {
        sound.play('start', { volume: 0.5 });
        this.reset();
      }
    });
    app.stage.addChild(this.statusText);

    // Grid container
    this.gridContainer = new Container();
    app.stage.addChild(this.gridContainer);

    // Distortion mine indicator
    this.distortionMineText = new Text({
      text: `🌀 0/${DISTORTION_MINES}`,
      style: { fontSize: 18, fill: 0xd6bcfa, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
    });
    this.distortionMineText.anchor.set(0, 0.5);
    app.stage.addChild(this.distortionMineText);

    // Magnet indicator
    this.magnetText = new Text({
      text: `🧲 0/${MAGNETS}`,
      style: { fontSize: 18, fill: 0xf6ad55, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
    });
    this.magnetText.anchor.set(0.5, 0.5);
    app.stage.addChild(this.magnetText);

    // Shield indicator
    this.shieldText = new Text({
      text: `🛡️ 0/${SHIELDS}`,
      style: { fontSize: 18, fill: 0x63b3ed, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
    });
    this.shieldText.anchor.set(1, 0.5);
    app.stage.addChild(this.shieldText);

    this.createGrid();
    this.setupInput();
    this.createTooltip();
    this.setupTooltipEvents();
    if (DEV_MODE) this.board.devInit();
    this.updateView();
    this.layout();

    window.addEventListener('resize', () => this.layout());

    sound.play('theme', { volume: 0.5, loop: true });

    app.ticker.add(() => this.updateTimer());
  }

  private createTooltip() {
    this.tooltipContainer = new Container();
    this.tooltipContainer.alpha = 0;
    this.tooltipContainer.visible = false;

    this.tooltipBg = new Graphics();
    this.tooltipContainer.addChild(this.tooltipBg);

    this.tooltipText = new Text({
      text: '',
      style: { fontSize: 12, fill: 0xffffff, fontFamily: 'monospace', wordWrap: true, wordWrapWidth: 200 },
    });
    this.tooltipText.position.set(8, 6);
    this.tooltipContainer.addChild(this.tooltipText);

    this.app.stage.addChild(this.tooltipContainer);
  }

  private layout() {
    const gridWidth = COLS * this.cellSize;
    const gridHeight = ROWS * this.cellSize;
    const headerHeight = 50;
    const footerHeight = 30;
    const totalHeight = headerHeight + gridHeight + footerHeight;

    const gridOffsetX = Math.floor((this.app.screen.width - gridWidth) / 2);
    const gridOffsetY = Math.floor((this.app.screen.height - totalHeight) / 2) + headerHeight;

    const headerY = gridOffsetY - headerHeight + 25;

    this.mineCountText.position.set(gridOffsetX, headerY);
    this.timerText.position.set(gridOffsetX + gridWidth - 5, headerY);
    this.statusText.position.set(gridOffsetX + (gridWidth / 2) - 2, headerY - 5);
    this.muteText.position.set(gridOffsetX + gridWidth + 7, gridOffsetY + 13);
    this.gameLogo.position.set(gridOffsetX + (gridWidth / 2) - 5, headerY - 95);

    this.gridContainer.position.set(gridOffsetX, gridOffsetY);

    const footerY = gridOffsetY + gridHeight + 20;
    this.distortionMineText.position.set(gridOffsetX, footerY);
    this.magnetText.position.set(gridOffsetX + (gridWidth / 2) - 2, footerY);
    this.shieldText.position.set(gridOffsetX + gridWidth - 5, footerY);
  }

  private showTooltip(text: string, globalX: number, globalY: number) {
    if (this.lastTooltipKey === text && this.tooltipContainer.visible) return;
    this.lastTooltipKey = text;

    this.tooltipText.text = text;

    this.tooltipBg.clear();
    const pw = this.tooltipText.width + 16;
    const ph = this.tooltipText.height + 12;
    this.tooltipBg.roundRect(0, 0, pw, ph, 4).fill({ color: 0x1a202c, alpha: 0.95 });
    this.tooltipBg.roundRect(0, 0, pw, ph, 4).stroke({ width: 1, color: 0x4a5568 });

    // Position above the target, clamp to screen
    let tx = globalX;
    let ty = globalY - ph - 6;
    if (tx + pw > this.app.screen.width) tx = this.app.screen.width - pw - 4;
    if (tx < 4) tx = 4;
    if (ty < 4) ty = globalY + 20;
    this.tooltipContainer.position.set(tx, ty);

    this.tooltipContainer.visible = true;
    if (this.tooltipTween) this.tooltipTween.kill();
    this.tooltipTween = gsap.to(this.tooltipContainer, { alpha: 1, duration: 0.15, ease: 'power2.out' });
  }

  private hideTooltip() {
    if (!this.tooltipContainer.visible) return;
    this.lastTooltipKey = '';
    if (this.tooltipTween) this.tooltipTween.kill();
    this.tooltipTween = gsap.to(this.tooltipContainer, {
      alpha: 0,
      duration: 0.15,
      ease: 'power2.in',
      onComplete: () => { this.tooltipContainer.visible = false; },
    });
  }

  private setupTooltipEvents() {
    // Shield indicator tooltip
    this.shieldText.eventMode = 'static';
    this.shieldText.on('pointerover', (e: FederatedPointerEvent) => {
      this.showTooltip('Shield: absorbs one mine hit. During countdown, collecting gives +15s.', e.global.x, e.global.y);
    });
    this.shieldText.on('pointerout', () => this.hideTooltip());

    // Distortion mine indicator tooltip
    this.distortionMineText.eventMode = 'static';
    this.distortionMineText.on('pointerover', (e: FederatedPointerEvent) => {
      this.showTooltip('Distortion Mine: starts a 30s countdown & confuses nearby cells. Second trigger: -5s. Correct moves: +3s (+5s in confused area).', e.global.x, e.global.y);
    });
    this.distortionMineText.on('pointerout', () => this.hideTooltip());

    // Magnet indicator tooltip
    this.magnetText.eventMode = 'static';
    this.magnetText.on('pointerover', (e: FederatedPointerEvent) => {
      this.showTooltip('Magnetic Pulse: scans 3x3 area and pins a hidden mine. Pauses countdown until next click.', e.global.x, e.global.y);
    });
    this.magnetText.on('pointerout', () => this.hideTooltip());

    // Grid cell tooltips (shield & confused cells)
    this.gridContainer.on('pointermove', (e: FederatedPointerEvent) => {
      const local = this.gridContainer.toLocal(e.global);
      const cx = Math.floor(local.x / this.cellSize);
      const cy = Math.floor(local.y / this.cellSize);
      if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) {
        this.hideTooltip();
        return;
      }
      const cell = this.board.cells[cy][cx];
      if (cell.state === CellState.Hidden && cell.magnetMarked) {
        this.showTooltip('Magnet Marked: a mine is pinned here and cannot be moved.', e.global.x, e.global.y);
      } else if (cell.state === CellState.Revealed && cell.mine && cell.distortion) {
        this.showTooltip('Distortion Mine: not a real mine. Started countdown & confused nearby cells.', e.global.x, e.global.y);
      } else if (cell.state === CellState.Revealed && cell.shield) {
        this.showTooltip('Shield: collected on reveal, absorbs one mine hit. +15s during countdown.', e.global.x, e.global.y);
      } else if (cell.state === CellState.Revealed && cell.magnet) {
        this.showTooltip('Magnet: scans 3x3 area and pins a mine. Pauses countdown until next click.', e.global.x, e.global.y);
      } else if (cell.state === CellState.Revealed && cell.confused) {
        this.showTooltip('Confused: scrambled by a Distortion Mine. Correct moves here give +5s instead of +3s.', e.global.x, e.global.y);
      } else {
        this.hideTooltip();
      }
    });
    this.gridContainer.on('pointerleave', () => this.hideTooltip());
  }

  private generateTextures() {
    const cs = this.cellSize;
    const inner = cs - GAP;
    const r = Math.max(1, Math.floor(cs / 8));

    // Hidden cell
    {
      const g = new Graphics();
      g.roundRect(0, 0, inner, inner, r).fill(0x4a5568);
      g.rect(0, 0, inner, 2).fill({ color: 0x718096, alpha: 0.4 });
      g.rect(0, 0, 2, inner).fill({ color: 0x718096, alpha: 0.4 });
      this.textures.set('hidden', this.app.renderer.generateTexture(g));
      g.destroy();
    }

    // Revealed empty
    {
      const g = new Graphics();
      g.roundRect(0, 0, inner, inner, r).fill(0x2d3748);
      this.textures.set('revealed', this.app.renderer.generateTexture(g));
      g.destroy();
    }

    // Flag
    {
      const g = new Graphics();
      g.roundRect(0, 0, inner, inner, r).fill(0x4a5568);
      const poleX = inner * 0.4;
      g.moveTo(poleX, inner * 0.2).lineTo(poleX, inner * 0.8).stroke({ width: 2, color: 0xcccccc });
      g.poly([poleX, inner * 0.2, poleX + inner * 0.35, inner * 0.35, poleX, inner * 0.5]).fill(0xe53e3e);
      this.textures.set('flag', this.app.renderer.generateTexture(g));
      g.destroy();
    }

    // Mine
    {
      const g = new Graphics();
      g.roundRect(0, 0, inner, inner, r).fill(0x742a2a);
      g.circle(inner / 2, inner / 2, inner * 0.3).fill(0x1a1a2e);
      g.circle(inner * 0.4, inner * 0.4, inner * 0.08).fill(0x999999);
      this.textures.set('mine', this.app.renderer.generateTexture(g));
      g.destroy();
    }

    // Number cells 1-8
    for (let n = 1; n <= 8; n++) {
      const container = new Container();
      const bg = new Graphics();
      bg.roundRect(0, 0, inner, inner, r).fill(0x2d3748);
      container.addChild(bg);

      const text = new Text({
        text: String(n),
        style: {
          fontSize: Math.max(8, Math.floor(inner * 0.7)),
          fill: NUMBER_COLORS[n],
          fontFamily: 'monospace',
          fontWeight: 'bold',
        },
      });
      text.anchor.set(0.5);
      text.position.set(inner / 2, inner / 2);
      container.addChild(text);

      this.textures.set(`num${n}`, this.app.renderer.generateTexture(container));
      container.destroy({ children: true });
    }

    // Confused cell (revealed but shows "?")
    {
      const container = new Container();
      const bg = new Graphics();
      bg.roundRect(0, 0, inner, inner, r).fill(0x3d2e5c);
      container.addChild(bg);

      const text = new Text({
        text: '?',
        style: {
          fontSize: Math.max(8, Math.floor(inner * 0.7)),
          fill: 0xd6bcfa,
          fontFamily: 'monospace',
          fontWeight: 'bold',
        },
      });
      text.anchor.set(0.5);
      text.position.set(inner / 2, inner / 2);
      container.addChild(text);

      this.textures.set('confused', this.app.renderer.generateTexture(container));
      container.destroy({ children: true });
    }

    // Distortion mine (shown on game over)
    {
      const g = new Graphics();
      g.roundRect(0, 0, inner, inner, r).fill(0x553c7a);
      g.circle(inner / 2, inner / 2, inner * 0.3).fill(0x2d1f4e);
      g.circle(inner * 0.4, inner * 0.4, inner * 0.08).fill(0xd6bcfa);
      this.textures.set('distortionMine', this.app.renderer.generateTexture(g));
      g.destroy();
    }

    // Shield pickup (shown on game over for uncollected shields)
    {
      const container = new Container();
      const bg = new Graphics();
      bg.roundRect(0, 0, inner, inner, r).fill(0x1a3a5c);
      container.addChild(bg);

      const text = new Text({
        text: '🛡️',
        style: {
          fontSize: Math.max(6, Math.floor(inner * 0.6)),
          fill: 0x63b3ed,
          fontFamily: 'monospace',
        },
      });
      text.anchor.set(0.5);
      text.position.set(inner / 2, inner / 2);
      container.addChild(text);

      this.textures.set('shield', this.app.renderer.generateTexture(container));
      container.destroy({ children: true });
    }

    // Magnet pickup
    {
      const container = new Container();
      const bg = new Graphics();
      bg.roundRect(0, 0, inner, inner, r).fill(0x747854);
      container.addChild(bg);

      const text = new Text({
        text: '🧲',
        style: {
          fontSize: Math.max(6, Math.floor(inner * 0.6)),
          fill: 0xf6ad55,
          fontFamily: 'monospace',
        },
      });
      text.anchor.set(0.5);
      text.position.set(inner / 2, inner / 2);
      container.addChild(text);

      this.textures.set('magnet', this.app.renderer.generateTexture(container));
      container.destroy({ children: true });
    }

    // Magnet-marked mine (shown as 🧲 on hidden cell)
    {
      const container = new Container();
      const bg = new Graphics();
      bg.roundRect(0, 0, inner, inner, r).fill(0x4a5568);
      bg.roundRect(1, 1, inner - 2, inner - 2, r).stroke({ width: 1, color: 0xf6ad55, alpha: 0.8 });
      container.addChild(bg);

      const text = new Text({
        text: '🧲',
        style: {
          fontSize: Math.max(6, Math.floor(inner * 0.5)),
          fill: 0xf6ad55,
          fontFamily: 'monospace',
        },
      });
      text.anchor.set(0.5);
      text.position.set(inner / 2, inner / 2);
      container.addChild(text);

      this.textures.set('magnetMarked', this.app.renderer.generateTexture(container));
      container.destroy({ children: true });
    }
  }

  private createGrid() {
    for (let y = 0; y < ROWS; y++) {
      this.sprites[y] = [];
      for (let x = 0; x < COLS; x++) {
        const sprite = new Sprite(this.textures.get('hidden')!);
        sprite.position.set(x * this.cellSize, y * this.cellSize);
        this.gridContainer.addChild(sprite);
        this.sprites[y][x] = sprite;
      }
    }
  }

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

      if (e.button === 0) {
        const cell = this.board.cells[cy][cx];
        const wasConfused = cell.confused;

        // Resume countdown if paused by magnet
        if (this.countdownPaused) {
          this.countdownPaused = false;
          this.countdownLastTick = Date.now();
        }

        if (cell.state === CellState.Revealed && cell.adjacentMines > 0) {
          this.handleResult(this.board.chordReveal(cx, cy), wasConfused);
        } else {
          if (!this.timerRunning && !this.board.gameOver) {
            this.startTime = Date.now();
            this.timerRunning = true;
          }
          this.handleResult(this.board.reveal(cx, cy, true), wasConfused);
        }
      } else if (e.button === 2) {
        this.board.toggleFlag(cx, cy);
        this.updateView();
      }
    });
  }

  private addCountdownTime(seconds: number) {
    this.countdownRemaining = Math.max(0, this.countdownRemaining + seconds);
  }

  private handleResult(result: string, wasConfused = false) {
    if (result === 'mine') {
      this.timerRunning = false;
      this.statusText.text = '💀';
      this.updateView();
      if (this.countdownActive) {
        sound.stop('countdown');
      }
      sound.play('explosion', { volume: 0.5 });
      const origX = this.gridContainer.x;
      gsap.to(this.gridContainer, {
        x: origX + 6,
        duration: 0.04,
        repeat: 7,
        yoyo: true,
        ease: 'power1.inOut',
        onComplete: () => {
          this.gridContainer.x = origX;
        },
      });
    } else if (result === 'distortion') {
      if (!this.countdownActive) {
        this.countdownActive = true;
        this.countdownRemaining = 30;
        this.countdownLastTick = Date.now();
        sound.play('countdown', { volume: 0.05, loop: true, speed: 0.335 });
        sound.pause('theme');
        this.gameLogo.filters = [new DisplacementFilter(this.gameLogo)];
      } else {
        this.addCountdownTime(-5);
      }
      this.updateView();
      sound.play('glitch', { volume: 0.5 });
      // Small purple flash to indicate something weird happened
      const origY = this.gridContainer.y;
      gsap.to(this.gridContainer, {
        y: origY + 3,
        duration: 0.06,
        repeat: 3,
        yoyo: true,
        ease: 'power1.inOut',
        onComplete: () => {
          this.gridContainer.y = origY;
        },
      });
    } else if (result === 'win') {
      sound.stop('countdown');
      sound.resume('theme');
      this.timerRunning = false;
      this.statusText.text = '🎉';
      this.updateView();
      sound.play('win', { volume: 0.5 });
      gsap.fromTo(
        this.gridContainer.scale,
        { x: 1, y: 1 },
        { x: 1.02, y: 1.02, duration: 0.3, repeat: 1, yoyo: true, ease: 'power2.out' },
      );
    } else if (result === 'shield') {
      if (this.countdownActive) this.addCountdownTime(15);
      this.updateView();
      sound.play('collect', { volume: 0.5 });
      // Quick blue pulse to indicate shield collected
      const origScale = { x: this.gridContainer.scale.x, y: this.gridContainer.scale.y };
      gsap.to(this.gridContainer.scale, {
        x: origScale.x * 1.005,
        y: origScale.y * 1.005,
        duration: 0.12,
        yoyo: true,
        repeat: 1,
        ease: 'power2.out',
      });
    } else if (result === 'shielded') {
      this.updateView();
      sound.play('shield', { volume: 0.5 });
      // Blue shake to indicate shield saved you
      const origX = this.gridContainer.x;
      gsap.to(this.gridContainer, {
        x: origX + 4,
        duration: 0.05,
        repeat: 5,
        yoyo: true,
        ease: 'power1.inOut',
        onComplete: () => {
          this.gridContainer.x = origX;
        },
      });
    } else if (result === 'magnet') {
      if (this.countdownActive) this.countdownPaused = true;
      this.updateView();
      sound.play('collect', { volume: 0.5 });
      // Orange pulse to indicate magnet collected
      const origScale = { x: this.gridContainer.scale.x, y: this.gridContainer.scale.y };
      gsap.to(this.gridContainer.scale, {
        x: origScale.x * 1.005,
        y: origScale.y * 1.005,
        duration: 0.12,
        yoyo: true,
        repeat: 1,
        ease: 'power2.out',
      });
    } else if (result === 'magnetPulse') {
      this.updateView();
      sound.play('radar', { volume: 0.5, speed: 1.5 });
      // Quick shake to indicate magnetic scan
      const origX = this.gridContainer.x;
      gsap.to(this.gridContainer, {
        x: origX + 3,
        duration: 0.04,
        repeat: 3,
        yoyo: true,
        ease: 'power1.inOut',
        onComplete: () => {
          this.gridContainer.x = origX;
        },
      });
    } else if (result === 'safe') {
      sound.play('reveal', { volume: 0.5 });
      if (this.countdownActive) this.addCountdownTime(wasConfused ? 5 : 3);
      this.updateView();
    } else {
      this.updateView();
    }
  }

  private updateView() {
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = this.board.cells[y][x];
        const sprite = this.sprites[y][x];

        const showContent = DEV_MODE || cell.state === CellState.Revealed;

        if (!showContent && cell.magnetMarked) {
          sprite.texture = this.textures.get('magnetMarked')!;
        } else if (!showContent && cell.state === CellState.Flagged) {
          sprite.texture = this.textures.get('flag')!;
        } else if (!showContent) {
          sprite.texture = this.textures.get('hidden')!;
        } else if (cell.mine && cell.distortion) {
          sprite.texture = this.textures.get('distortionMine')!;
        } else if (cell.mine) {
          sprite.texture = this.textures.get('mine')!;
        } else if (cell.shield) {
          sprite.texture = this.textures.get('shield')!;
        } else if (cell.magnet) {
          sprite.texture = this.textures.get('magnet')!;
        } else if (cell.confused) {
          sprite.texture = this.textures.get('confused')!;
        } else if (cell.adjacentMines > 0) {
          sprite.texture = this.textures.get(`num${cell.adjacentMines}`)!;
        } else {
          sprite.texture = this.textures.get('revealed')!;
        }
      }
    }

    const remaining = this.board.mineCount - this.board.flagCount;
    this.mineCountText.text = `💣 ${remaining}`;
    this.shieldText.text = `🛡️ ${this.board.collectedShields}/${SHIELDS}`;
    this.magnetText.text = `🧲 ${this.board.collectedMagnets}/${MAGNETS}`;
    this.distortionMineText.text = `🌀 ${this.board.triggeredDistortions}/${DISTORTION_MINES}`;

    // Change cursor when magnet is active
    this.gridContainer.cursor = this.board.magnetActive ? this.magnetCursor : 'pointer';
  }

  private createEmojiCursor(emoji: string, size: number): string {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.font = `${size - 4}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, size / 2, size / 2);
    return `url(${canvas.toDataURL()}) ${size / 2} ${size / 2}, crosshair`;
  }

  private updateTimer() {
    if (!this.timerRunning) return;

    if (this.countdownActive && !this.countdownPaused) {
      const now = Date.now();
      const delta = (now - this.countdownLastTick) / 1000;
      this.countdownLastTick = now;
      this.countdownRemaining = Math.max(0, this.countdownRemaining - delta);

      if (this.countdownRemaining <= 0) {
        sound.stop('countdown');
        sound.resume('theme');
        this.countdownRemaining = 0;
        this.timerRunning = false;
        this.board.triggerGameOver();
        this.statusText.text = '💀';
        this.updateView();
        sound.play('explosion', { volume: 0.5 });
        const origX = this.gridContainer.x;
        gsap.to(this.gridContainer, {
          x: origX + 6, duration: 0.04, repeat: 7, yoyo: true, ease: 'power1.inOut',
          onComplete: () => { this.gridContainer.x = origX; },
        });
        return;
      }

      const remaining = Math.ceil(this.countdownRemaining);
      if (remaining !== this.lastDisplayedSecond) {
        this.lastDisplayedSecond = remaining;
        const mins = Math.floor(remaining / 60);
        const secs = String(remaining % 60).padStart(2, '0');
        this.timerText.text = `⏳ ${mins}:${secs}`;
        if (remaining <= 10) {
          this.timerText.style.fill = 0xe53e3e;
        } else {
          this.timerText.style.fill = 0xf6ad55;
        }
      }
    } else if (!this.countdownActive) {
      const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
      if (elapsed !== this.lastDisplayedSecond) {
        this.lastDisplayedSecond = elapsed;
        const mins = Math.floor(elapsed / 60);
        const secs = String(elapsed % 60).padStart(2, '0');
        this.timerText.text = `⏱ ${mins}:${secs}`;
      }
    }
  }

  private reset() {
    if (this.countdownActive) {
      sound.stop('countdown');
      sound.resume('theme');
    }
    this.board.reset();
    if (DEV_MODE) this.board.devInit();
    this.timerRunning = false;
    this.startTime = 0;
    this.lastDisplayedSecond = -1;
    this.countdownActive = false;
    this.countdownRemaining = 0;
    this.countdownPaused = false;
    this.timerText.style.fill = 0xffffff;
    this.timerText.text = '⏱ 0:00';
    this.statusText.text = '😀';
    this.mineCountText.text = `💣 ${MINES}`;
    this.shieldText.text = `🛡️ 0/${SHIELDS}`;
    this.magnetText.text = `🧲 0/${MAGNETS}`;
    this.distortionMineText.text = `🌀 0/${DISTORTION_MINES}`;
    this.updateView();
  }
}
