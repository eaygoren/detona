import {
  Application,
  Container,
  Graphics,
  Text,
  Sprite,
  Texture,
  Rectangle,
  FederatedPointerEvent,
} from 'pixi.js';
import { Board, CellState } from './Board';
import { CONFIG } from './config';
import gsap from 'gsap';

const { cols: COLS, rows: ROWS, mines: MINES, movingMines: MOVING_MINES, fakeMines: FAKE_MINES, shields: SHIELDS } = CONFIG;
const GAP = 3;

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
  private gridContainer: Container;
  private sprites: Sprite[][] = [];
  private cellSize: number;
  private textures = new Map<string, Texture>();
  private mineCountText: Text;
  private timerText: Text;
  private statusText: Text;
  private shieldText: Text;
  private startTime = 0;
  private timerRunning = false;
  private lastDisplayedSecond = -1;

  constructor(app: Application) {
    this.app = app;
    this.board = new Board(COLS, ROWS, MINES, MOVING_MINES, FAKE_MINES, SHIELDS);

    const padding = 20;
    const headerHeight = 50;
    const availW = app.screen.width - padding * 2;
    const availH = app.screen.height - padding - headerHeight;
    this.cellSize = Math.max(8, Math.min(20, Math.floor(Math.min(availW / COLS, availH / ROWS))));

    this.generateTextures();

    const gridWidth = COLS * this.cellSize;
    const gridOffsetX = Math.floor((app.screen.width - gridWidth) / 2);
    const gridOffsetY = headerHeight + 10;

    // Mine counter
    this.mineCountText = new Text({
      text: `💣 ${MINES}`,
      style: { fontSize: 18, fill: 0xffffff, fontFamily: 'monospace', fontWeight: 'bold' },
    });
    this.mineCountText.anchor.set(0, 0.5);
    this.mineCountText.position.set(gridOffsetX, 35);
    app.stage.addChild(this.mineCountText);

    // Shield indicator
    this.shieldText = new Text({
      text: `🛡 0/${SHIELDS}`,
      style: { fontSize: 18, fill: 0x63b3ed, fontFamily: 'monospace', fontWeight: 'bold' },
    });
    this.shieldText.anchor.set(1, 0.5);
    this.shieldText.position.set(gridOffsetX + gridWidth, 260);
    app.stage.addChild(this.shieldText);

    // Timer
    this.timerText = new Text({
      text: '⏱ 0:00',
      style: { fontSize: 18, fill: 0xffffff, fontFamily: 'monospace', fontWeight: 'bold' },
    });
    this.timerText.anchor.set(1, 0.5);
    this.timerText.position.set(gridOffsetX + gridWidth, 35);
    app.stage.addChild(this.timerText);

    // Status emoji (reset button)
    this.statusText = new Text({
      text: '😀',
      style: { fontSize: 28, fill: 0xffffff },
    });
    this.statusText.anchor.set(0.5, 0.5);
    this.statusText.position.set(app.screen.width / 2, 35);
    this.statusText.eventMode = 'static';
    this.statusText.cursor = 'pointer';
    this.statusText.on('pointerdown', () => this.reset());
    app.stage.addChild(this.statusText);

    // Grid container
    this.gridContainer = new Container();
    this.gridContainer.position.set(gridOffsetX, gridOffsetY);
    app.stage.addChild(this.gridContainer);

    this.createGrid();
    this.setupInput();

    app.ticker.add(() => this.updateTimer());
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

    // Fake mine (shown on game over)
    {
      const g = new Graphics();
      g.roundRect(0, 0, inner, inner, r).fill(0x553c7a);
      g.circle(inner / 2, inner / 2, inner * 0.3).fill(0x2d1f4e);
      g.circle(inner * 0.4, inner * 0.4, inner * 0.08).fill(0xd6bcfa);
      this.textures.set('fakeMine', this.app.renderer.generateTexture(g));
      g.destroy();
    }

    // Shield pickup (shown on game over for uncollected shields)
    {
      const container = new Container();
      const bg = new Graphics();
      bg.roundRect(0, 0, inner, inner, r).fill(0x1a3a5c);
      container.addChild(bg);

      const text = new Text({
        text: '🛡',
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

        if (cell.state === CellState.Revealed && cell.adjacentMines > 0) {
          this.handleResult(this.board.chordReveal(cx, cy));
        } else {
          if (!this.timerRunning && !this.board.gameOver) {
            this.startTime = Date.now();
            this.timerRunning = true;
          }
          this.handleResult(this.board.reveal(cx, cy, true));
        }
      } else if (e.button === 2) {
        this.board.toggleFlag(cx, cy);
        this.updateView();
      }
    });
  }

  private handleResult(result: string) {
    if (result === 'mine') {
      this.timerRunning = false;
      this.statusText.text = '💀';
      this.updateView();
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
    } else if (result === 'fake') {
      this.updateView();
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
      this.timerRunning = false;
      this.statusText.text = '🎉';
      this.updateView();
      gsap.fromTo(
        this.gridContainer.scale,
        { x: 1, y: 1 },
        { x: 1.02, y: 1.02, duration: 0.3, repeat: 1, yoyo: true, ease: 'power2.out' },
      );
    } else if (result === 'shield') {
      this.updateView();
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
    } else {
      this.updateView();
    }
  }

  private updateView() {
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = this.board.cells[y][x];
        const sprite = this.sprites[y][x];

        if (cell.state === CellState.Hidden) {
          sprite.texture = this.textures.get('hidden')!;
        } else if (cell.state === CellState.Flagged) {
          sprite.texture = this.textures.get('flag')!;
        } else if (cell.mine && cell.fake) {
          sprite.texture = this.textures.get('fakeMine')!;
        } else if (cell.mine) {
          sprite.texture = this.textures.get('mine')!;
        } else if (cell.shield) {
          sprite.texture = this.textures.get('shield')!;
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
    this.shieldText.text = `🛡 ${this.board.collectedShields}/${SHIELDS}`;
  }

  private updateTimer() {
    if (!this.timerRunning) return;
    const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
    if (elapsed !== this.lastDisplayedSecond) {
      this.lastDisplayedSecond = elapsed;
      const mins = Math.floor(elapsed / 60);
      const secs = String(elapsed % 60).padStart(2, '0');
      this.timerText.text = `⏱ ${mins}:${secs}`;
    }
  }

  private reset() {
    this.board.reset();
    this.timerRunning = false;
    this.startTime = 0;
    this.lastDisplayedSecond = -1;
    this.timerText.text = '⏱ 0:00';
    this.statusText.text = '😀';
    this.mineCountText.text = `💣 ${MINES}`;
    this.shieldText.text = `🛡 0/${SHIELDS}`;
    this.updateView();
  }
}
