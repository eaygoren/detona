import { Application, Container, Graphics, Rectangle, Sprite, Text, Texture, FederatedPointerEvent } from 'pixi.js';
import { Board } from './board';
import { CellState, DEV_MODE } from './shared';
import type { GameConfig as GameConfigType } from './shared';
import { TextureManager } from './rendering';
import { HUD, TooltipManager } from './ui';
import { AnimationManager, DistortionEffect } from './effects';
import { sound } from '@pixi/sound';
import gsap from 'gsap';
import { GameConfig } from './config';
import { Broadcast } from './utils/Broadcast';
import { defaultTextStyle, EVENTS } from './shared/constants';

export class Game {
  private app: Application;
  private config: GameConfigType;
  private broadcast: Broadcast;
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
  private nomadMoving = false;
  private zoneOverlay: Graphics;
  private magnetPreviewOverlay: Graphics;
  private magnetPreviewCell: { x: number; y: number } | null = null;
  private tickerFn: (() => void) | null = null;
  private onBack: (() => void) | null = null;
  private backBtn: Container;
  private layoutFn: () => void;

  private startTime = 0;
  private timerRunning = false;
  private lastDisplayedSecond = -1;
  private countdownState = {
    active: false,
    remaining: 0,
    lastTick: 0,
    paused: false,
  };

  // ── Nomad state ────────────────────────────────────────
  private isNomadMode: boolean;
  private nomadZoom = 1.0;
  private avatarSprite: Text | null = null;
  private nomadOverlay: Graphics | null = null;
  private minimap: Graphics | null = null;
  private minimapSize = 150;
  private teleportMode = false;
  private gridMask: Graphics | null = null;

  constructor(app: Application, config: GameConfigType) {
    this.app = app;
    this.config = config;
    this.isNomadMode = config.mode === 'nomad';
    this.broadcast = Broadcast.getInstance();
    const { cols, rows } = config;
    this.board = new Board(cols, rows, config.mines, config.movingMines, config.distortionMines, config.shields, config.magnets, config.insights, config.mutationZone, this.isNomadMode, config.teleports ?? 0, config.stamina ?? 0, config.tunnels ?? 0, config.fuzzyZoneSize ?? 0);

    const padding = 20;
    const headerHeight = 50;
    const availW = GameConfig.REFERENCE_RESOLUTION.width - (padding * 3);
    const availH = GameConfig.REFERENCE_RESOLUTION.height - padding - (headerHeight * 1.5);
    this.cellSize = Math.max(10, Math.min(40, Math.floor(Math.min(availW / cols, availH / rows))));

    this.textures = TextureManager.generateTextures(app, this.cellSize);
    this.magnetCursor = TextureManager.createEmojiCursor('🧲', 32);

    this.hud = new HUD(app, config, () => this.tryReset());
    this.distortion = new DistortionEffect(app.stage);

    this.gridContainer = new Container();
    this.gridContainer.label = 'GridContainer';
    app.stage.addChild(this.gridContainer);

    this.sprites = TextureManager.createGridSprites(rows, cols, this.cellSize, this.gridContainer, this.textures);

    this.zoneOverlay = new Graphics();
    this.zoneOverlay.label = 'ZoneOverlay';
    this.zoneOverlay.position.set(-1.5, -1.5);
    this.gridContainer.addChild(this.zoneOverlay);

    this.magnetPreviewOverlay = new Graphics();
    this.magnetPreviewOverlay.label = 'MagnetPreviewOverlay';
    this.magnetPreviewOverlay.position.set(-1.5, -1.5);
    this.gridContainer.addChild(this.magnetPreviewOverlay);

    // Nomad visuals
    if (this.isNomadMode) {
      // Mask to prevent zoomed grid from covering HUD
      this.gridMask = new Graphics();
      this.gridMask.label = 'GridMask';
      app.stage.addChild(this.gridMask);
      this.gridContainer.mask = this.gridMask;

      this.nomadOverlay = new Graphics();
      this.nomadOverlay.label = 'NomadOverlay';
      this.nomadOverlay.position.set(-1.5, -1.5);
      this.gridContainer.addChild(this.nomadOverlay);

      const avatarTextStyle = defaultTextStyle.clone();
      avatarTextStyle.fontSize = Math.floor(this.cellSize * 0.7);
      this.avatarSprite = new Text({
        text: '🧭',
        style: avatarTextStyle,
      });
      this.avatarSprite.anchor.set(0.5, 0.5);
      this.avatarSprite.label = 'NomadAvatar';
      this.avatarSprite.visible = false;
      this.gridContainer.addChild(this.avatarSprite);

      this.minimap = new Graphics();
      this.minimap.label = 'Minimap';
      this.minimap.eventMode = 'static';
      this.minimap.cursor = 'pointer';
      this.minimap.on('pointerdown', (e: FederatedPointerEvent) => this.handleMinimapClick(e));
      app.stage.addChild(this.minimap);
    }

    this.backBtn = this.createBackButton();
    this.backBtn.label = 'BackButton';
    app.stage.addChild(this.backBtn);

    this.tooltip = new TooltipManager(app);
    this.tooltip.setupEvents(this.hud, this.gridContainer, this.board, this.cellSize, cols, rows);

    this.setupInput();

    if (DEV_MODE) this.board.devInit();
    this.updateView();
    sound.stop("menu");
    sound.play('theme', { volume: 0.5, loop: true });
    this.broadcast.emit(EVENTS.GAME_STARTED, config.mines);
    this.layout();
    this.layoutFn = () => this.layout();
    this.broadcast.on(EVENTS.SCREEN_RESIZED, this.layoutFn);
    this.tickerFn = () => this.updateTimer();
    app.ticker.add(this.tickerFn);
  }

  // ── Layout ─────────────────────────────────────────────

  private layout() {
    const { cols, rows } = this.config;
    const gridWidth = cols * this.cellSize;
    const gridHeight = rows * this.cellSize;
    const headerHeight = 50;
    const footerHeight = 30;
    const totalHeight = headerHeight + gridHeight + footerHeight;

    const gridOffsetX = Math.floor(GameConfig.REFERENCE_RESOLUTION.width / 2) - Math.floor(gridWidth / 2);
    const gridOffsetY = Math.floor(GameConfig.REFERENCE_RESOLUTION.height / 2) - Math.floor(totalHeight / 2) + (headerHeight * 1.5) + footerHeight;
    const headerY = gridOffsetY - headerHeight + 25;

    if (this.isNomadMode) {
      // Nomad: camera follows avatar, pivot-based zoom
      const screenCenterX = GameConfig.REFERENCE_RESOLUTION.width / 2;
      const screenCenterY = GameConfig.REFERENCE_RESOLUTION.height / 2 + 25;
      this.gridContainer.position.set(screenCenterX, screenCenterY);
      this.updateNomadCamera(false);

      // Update grid mask to clip between HUD top and bottom bands
      if (this.gridMask) {
        const maskTop = 65;
        const maskBottom = GameConfig.REFERENCE_RESOLUTION.height - 45;
        const maskLeft = 160;
        const maskRight = GameConfig.REFERENCE_RESOLUTION.width - 190;
        this.gridMask.clear();
        this.gridMask.rect(maskLeft, maskTop, maskRight - maskLeft, maskBottom - maskTop)
          .fill({ color: "#ffffff" });
      }

      // Minimap position
      if (this.minimap) {
        this.minimap.position.set(
          GameConfig.REFERENCE_RESOLUTION.width - this.minimapSize - 35,
          120,
        );
      }
    } else {
      this.gridContainer.position.set(gridOffsetX, gridOffsetY);
    }

    this.hud.layout(gridWidth, gridHeight, gridOffsetX, gridOffsetY, headerY, this.isNomadMode);

    if (this.isNomadMode) {
      this.backBtn.position.set(30, 70);
    } else {
      this.backBtn.position.set(gridOffsetX, headerY - 90);
    }
  }

  // ── Nomad Camera & Visuals ──────────────────────────────

  private updateNomadCamera(animate = true) {
    if (!this.isNomadMode) return;
    const pos = this.board.nomadPos;
    const cs = this.cellSize;

    if (pos) {
      const targetX = pos.x * cs + cs / 2;
      const targetY = pos.y * cs + cs / 2;

      if (animate) {
        gsap.to(this.gridContainer.pivot, {
          x: targetX, y: targetY,
          duration: 0.2, ease: 'power2.out',
        });
      } else {
        this.gridContainer.pivot.set(targetX, targetY);
      }
    } else {
      // Before first click: center on board
      const { cols, rows } = this.config;
      this.gridContainer.pivot.set((cols * cs) / 2, (rows * cs) / 2);
    }

    const targetScale = this.nomadZoom;
    if (animate) {
      gsap.to(this.gridContainer.scale, {
        x: targetScale, y: targetScale,
        duration: 0.2, ease: 'power2.out',
      });
    } else {
      this.gridContainer.scale.set(targetScale, targetScale);
    }
  }

  private updateAvatarSprite() {
    if (!this.avatarSprite || !this.isNomadMode) return;
    const pos = this.board.nomadPos;
    if (!pos) {
      this.avatarSprite.visible = false;
      return;
    }
    this.avatarSprite.visible = true;
    const cs = this.cellSize;
    const targetX = pos.x * cs + cs / 2 - 1.5;
    const targetY = pos.y * cs + cs / 2 - 1.5;

    gsap.to(this.avatarSprite, {
      x: targetX, y: targetY,
      duration: 0.2, ease: 'power2.out',
    });
  }

  private updateNomadOverlay() {
    if (!this.nomadOverlay || !this.isNomadMode) return;
    this.nomadOverlay.clear();
    const pos = this.board.nomadPos;
    if (!pos) return;

    const cs = this.cellSize;
    const { cols, rows } = this.config;

    // Highlight adjacent cells
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = pos.x + dx;
        const ny = pos.y + dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
        const cell = this.board.cells[ny][nx];
        if (cell.state === CellState.Hidden) {
          this.nomadOverlay.roundRect(nx * cs + 1, ny * cs + 1, cs - 2, cs - 2, 5)
            .stroke({ width: 1.5, color: "#7bff00", alpha: 0.6 });
        }
      }
    }

    // Trail markers (bottom-right corner, purple)
    const trail = this.board.trail;
    const trailLen = trail.length;
    for (let i = 0; i < trailLen; i++) {
      const t = trail[i];
      const age = trailLen - i; // 1 = newest, trailLen = oldest
      const alpha = age === 1 ? 0.8 : age === 2 ? 0.5 : 0.25;
      const dotX = t.x * cs + cs - cs * 0.2;
      const dotY = t.y * cs + cs - cs * 0.2;
      const r = Math.max(2, cs * 0.08);
      this.nomadOverlay.circle(dotX, dotY, r).fill({ color: "#a78bfa", alpha });
    }
  }

  private updateNomadFog() {
    if (!this.isNomadMode) return;
    const pos = this.board.nomadPos;
    const { cols, rows } = this.config;
    const maxVisible = 3;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const sprite = this.sprites[y][x];
        if (!pos) {
          sprite.alpha = 1;
          continue;
        }
        const dist = Math.max(Math.abs(x - pos.x), Math.abs(y - pos.y));
        if (dist <= maxVisible) {
          sprite.alpha = 1;
        } else {
          sprite.alpha = Math.max(0.08, 1 - (dist - maxVisible) * 0.25);
        }
      }
    }
  }

  private animateNomadPath(path: { x: number; y: number }[]) {
    if (!this.avatarSprite || path.length === 0) return;
    this.nomadMoving = true;

    const cs = this.cellSize;
    // Speed: faster for longer paths (cap per-step duration)
    const stepDuration = Math.max(0.04, Math.min(0.1, 0.6 / path.length));

    // Snapshot trail before walking — these cells are free
    const trailSnapshot = new Set(this.board.trail.map(p => `${p.x},${p.y}`));
    const startPos = this.board.nomadPos;

    const tl = gsap.timeline({
      onComplete: () => {
        this.nomadMoving = false;

        // Build trail from the walked path: start + all steps except last (destination)
        // Then take the last TRAIL_MAX entries
        const visited: { x: number; y: number }[] = [];
        if (startPos) visited.push(startPos);
        for (let i = 0; i < path.length - 1; i++) visited.push(path[i]);
        this.board.clearTrails();
        const trailStart = Math.max(0, visited.length - 3);
        for (let i = trailStart; i < visited.length; i++) {
          this.board.pushTrail(visited[i].x, visited[i].y);
        }

        this.updateNomadOverlay();
        this.updateMinimap();

        // Update stamina display
        if (this.board.staminaMax > 0) {
          this.hud.updateNomadStamina(this.board.stamina);

          // Stamina depleted = game over
          if (this.board.stamina <= 0) {
            this.timerRunning = false;
            this.board.triggerGameOver();
            this.hud.statusText.text = '💀';
            this.updateView();
            sound.play('explosion', { volume: 0.5 });
            const origX = this.gridContainer.x;
            gsap.to(this.gridContainer, {
              x: origX + 6, duration: 0.04, repeat: 7, yoyo: true, ease: 'power1.inOut',
              onComplete: () => { this.gridContainer.x = origX; },
            });
            return;
          }
        }

        // Check if landed on a tunnel
        if (path.length > 0) {
          const finalPos = path[path.length - 1];
          const finalCell = this.board.cells[finalPos.y][finalPos.x];
          if (finalCell.tunnel > 0) {
            const partner = this.board.getTunnelPartner(finalPos.x, finalPos.y);
            if (partner && this.board.cells[partner.y][partner.x].state === CellState.Revealed) {
              this.board.nomadTunnelTravel(partner.x, partner.y);
              this.broadcast.emit(EVENTS.TUNNEL_USED);
              this.playTunnelAnimation(partner);
            }
          }
        }
      },
    });

    path.forEach((step, i) => {
      const tx = step.x * cs + cs / 2 - 1.5;
      const ty = step.y * cs + cs / 2 - 1.5;

      tl.call(() => {
        // Move board state each step — trail steps are free
        const isFree = trailSnapshot.has(`${step.x},${step.y}`);
        this.board.nomadMove(step.x, step.y, isFree);
        this.updateNomadFog();
      }, [], i * stepDuration);

      // Animate avatar position
      tl.to(this.avatarSprite!, {
        x: tx, y: ty,
        duration: stepDuration,
        ease: 'none',
      }, i * stepDuration);

      // Animate camera pivot smoothly
      tl.to(this.gridContainer.pivot, {
        x: step.x * cs + cs / 2,
        y: step.y * cs + cs / 2,
        duration: stepDuration,
        ease: 'none',
      }, i * stepDuration);
    });

    // Only add settle effects for longer paths
    if (path.length > 2) {
      tl.to(this.gridContainer.scale, {
        x: this.nomadZoom, y: this.nomadZoom,
        duration: 0.12, ease: 'power2.out',
      }, '>-0.05');

      tl.fromTo(this.avatarSprite.scale, { x: 1.1, y: 0.95 }, {
        x: 1, y: 1,
        duration: 0.1, ease: 'back.out(1.5)',
      }, '>-0.06');
    }
  }

  private updateMinimap() {
    if (!this.minimap || !this.isNomadMode) return;
    this.minimap.clear();

    const { cols, rows } = this.config;
    const size = this.minimapSize;
    const cellW = size / cols;
    const cellH = size / rows;

    // Background
    this.minimap.rect(0, 0, size, size).fill({ color: "#0f0f23", alpha: 0.85 });
    this.minimap.rect(0, 0, size, size).stroke({ width: 1, color: "#4a5568" });

    // Cells
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const cell = this.board.cells[y][x];
        let color = "#2d3748"; // hidden
        let alpha = 0.3;
        if (cell.state === CellState.Revealed) {
          color = cell.mine ? "#e53e3e" : "#4a5568";
          alpha = 0.8;
        } else if (cell.state === CellState.Flagged) {
          color = "#e53e3e";
          alpha = 0.6;
        }
        this.minimap.rect(x * cellW, y * cellH, cellW - 0.5, cellH - 0.5)
          .fill({ color, alpha });
      }
    }

    // Avatar position
    const pos = this.board.nomadPos;
    if (pos) {
      const ax = pos.x * cellW + cellW / 2;
      const ay = pos.y * cellH + cellH / 2;
      const r = Math.max(2, Math.min(cellW, cellH) * 0.8);
      this.minimap.circle(ax, ay, r).fill({ color: "#4fc3f7", alpha: 1 });
    }

    // Tunnel portals on minimap
    const tunnelColors = ["#00bfff", "#ff6b35"];
    this.board.tunnelPairs.forEach((pair, idx) => {
      const color = tunnelColors[idx] ?? "#00bfff";
      for (const p of pair) {
        const cell = this.board.cells[p.y][p.x];
        if (cell.state === CellState.Revealed) {
          this.minimap!.rect(p.x * cellW, p.y * cellH, cellW - 0.5, cellH - 0.5)
            .fill({ color, alpha: 0.9 });
        }
      }
    });

    // Fuzzy zone outline on minimap
    const fuzzy = this.board.fuzzyZone;
    if (fuzzy) {
      this.minimap.rect(fuzzy.x * cellW, fuzzy.y * cellH, fuzzy.size * cellW, fuzzy.size * cellH)
        .stroke({ width: 1, color: "#ff8800", alpha: 0.5 });
    }

    // Teleport mode indicator
    if (this.teleportMode) {
      this.minimap.rect(0, 0, size, size).stroke({ width: 2, color: "#a78bfa", alpha: 0.8 });
    }
  }

  private handleMinimapClick(e: FederatedPointerEvent) {
    if (!this.minimap || !this.isNomadMode || this.board.gameOver) return;
    const local = this.minimap.toLocal(e.global);
    const { cols, rows } = this.config;
    const cellW = this.minimapSize / cols;
    const cellH = this.minimapSize / rows;
    const cx = Math.floor(local.x / cellW);
    const cy = Math.floor(local.y / cellH);
    if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;

    // Minimap click = teleport
    if (this.board.teleportCharges > 0) {
      const result = this.board.nomadTeleport(cx, cy);
      if (result === 'nomadTeleport') {
        this.playTeleportAnimation();
        this.updateNomadCamera();
        this.updateView();
        this.updateAvatarSprite();
      }
    }
  }

  private playTeleportAnimation() {
    if (!this.avatarSprite) return;
    // Quick flash effect
    gsap.fromTo(this.avatarSprite, { alpha: 0.2 }, {
      alpha: 1, duration: 0.3, ease: 'power2.out',
    });
    gsap.fromTo(this.avatarSprite.scale, { x: 0.3, y: 0.3 }, {
      x: 1, y: 1, duration: 0.3, ease: 'back.out(1.7)',
    });
    sound.play('teleport', { volume: 0.4 });
  }

  private playTunnelAnimation(dest: { x: number; y: number }) {
    if (!this.avatarSprite) return;
    const cs = this.cellSize;

    gsap.to(this.avatarSprite, {
      alpha: 0, duration: 0.15, ease: 'power2.in',
      onComplete: () => {
        this.avatarSprite!.x = dest.x * cs + cs / 2 - 1.5;
        this.avatarSprite!.y = dest.y * cs + cs / 2 - 1.5;
        gsap.to(this.avatarSprite!, { alpha: 1, duration: 0.2, ease: 'power2.out' });
        gsap.fromTo(this.avatarSprite!.scale, { x: 0.3, y: 0.3 }, {
          x: 1, y: 1, duration: 0.25, ease: 'back.out(1.7)',
        });
        this.updateNomadCamera();
        this.updateNomadFog();
        this.updateNomadOverlay();
        this.updateMinimap();
      },
    });
    sound.play('tunnel', { volume: 0.5 });
  }

  // ── Input ──────────────────────────────────────────────

  private setupInput() {
    const { cols, rows } = this.config;
    const gridW = cols * this.cellSize;
    const gridH = rows * this.cellSize;

    this.gridContainer.eventMode = 'static';
    this.gridContainer.hitArea = new Rectangle(0, 0, gridW, gridH);
    this.gridContainer.cursor = 'pointer';

    this.gridContainer.on('pointermove', (e: FederatedPointerEvent) => {
      if (!this.board.magnetActive || this.board.gameOver) {
        this.clearMagnetPreview();
        return;
      }
      const local = this.gridContainer.toLocal(e.global);
      const cx = Math.floor(local.x / this.cellSize);
      const cy = Math.floor(local.y / this.cellSize);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) {
        this.clearMagnetPreview();
        return;
      }
      this.drawMagnetPreview(cx, cy);
    });

    this.gridContainer.on('pointerout', () => {
      this.clearMagnetPreview();
    });

    // Nomad: mouse wheel zoom
    if (this.isNomadMode) {
      this.gridContainer.on('wheel', (e: WheelEvent) => {
        const delta = e.deltaY > 0 ? -0.2 : 0.2;
        this.nomadZoom = Math.max(1.0, Math.min(3.5, this.nomadZoom + delta));
        this.updateNomadCamera();
      });

      // T key = teleport mode toggle
      const keyHandler = (e: KeyboardEvent) => {
        if (e.key === 't' || e.key === 'T') {
          if (this.board.teleportCharges > 0 && !this.board.gameOver) {
            this.teleportMode = !this.teleportMode;
            this.gridContainer.cursor = this.teleportMode ? 'crosshair' : 'pointer';
            this.updateMinimap();
          }
        }
      };
      window.addEventListener('keydown', keyHandler);
      // Store for cleanup
      (this as any)._nomadKeyHandler = keyHandler;
    }

    this.gridContainer.on('pointerdown', (e: FederatedPointerEvent) => {
      const local = this.gridContainer.toLocal(e.global);
      const cx = Math.floor(local.x / this.cellSize);
      const cy = Math.floor(local.y / this.cellSize);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;

      if (this.insightLocked || this.nomadMoving) return;
      if (this.board.gameOver) return;

      // Nomad: teleport mode — left click on revealed cell
      if (this.isNomadMode && this.teleportMode && e.button === 0) {
        if (this.board.teleportCharges > 0) {
          const result = this.board.nomadTeleport(cx, cy);
          if (result === 'nomadTeleport') {
            this.teleportMode = false;
            this.gridContainer.cursor = 'pointer';
            this.playTeleportAnimation();
            this.updateNomadCamera();
            this.updateView();
            this.updateAvatarSprite();
          }
        }
        return;
      }

      // Nomad: left click on revealed cell = move avatar (free)
      if (this.isNomadMode && e.button === 0) {
        const cell = this.board.cells[cy][cx];
        if (cell.state === CellState.Revealed && !this.nomadMoving) {
          // Click on current tunnel cell = travel back through it
          const pos = this.board.nomadPos;
          if (pos && cx === pos.x && cy === pos.y && cell.tunnel > 0) {
            const partner = this.board.getTunnelPartner(cx, cy);
            if (partner) {
              this.board.nomadTunnelTravel(partner.x, partner.y);
              this.board.revealTunnelPartner(cx, cy);
              this.playTunnelAnimation(partner);
              this.updateView();
              return;
            }
          }

          // If target is on the trail, retrace trail in reverse (all free)
          const trail = this.board.trail;
          const trailIdx = trail.findIndex(p => p.x === cx && p.y === cy);
          if (trailIdx !== -1) {
            // Walk back along trail: from newest (end) to the target index
            const retracePath: { x: number; y: number }[] = [];
            for (let i = trail.length - 1; i >= trailIdx; i--) {
              retracePath.push(trail[i]);
            }
            if (retracePath.length > 0) {
              this.animateNomadPath(retracePath);
              return;
            }
          }

          const path = this.board.nomadFindPath(cx, cy);
          if (path.length > 0) {
            // Check stamina — trail steps are free
            if (this.board.staminaMax > 0) {
              const paidSteps = path.filter(s => !this.board.isOnTrail(s.x, s.y)).length;
              if (paidSteps > this.board.stamina) {
                gsap.fromTo(this.hud.staminaText, { alpha: 0.3 }, { alpha: 1, duration: 0.15, repeat: 3, yoyo: true });
                return;
              }
            }
            this.animateNomadPath(path);
            return;
          }
        }
      }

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
        const clickedWasMutated = cell.mutated;

        const prevZoneRadiusInsight = this.board.mutationZone?.radius ?? -1;
        const result = this.board.insightReveal(cx, cy);

        if (clickedWasMutated && this.board.cells[cy][cx].state === CellState.Revealed) {
          this.broadcast.emit(EVENTS.MUTATION_CELLS_REVEALED, 1);
        }

        this.broadcast.emit(EVENTS.INSIGHT_USED);
        if (result === 'win') {
          this.timerRunning = false;
          this.emitGameWon();
        }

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

            // Nomad: update after insight
            if (this.isNomadMode) {
              this.updateNomadCamera();
              this.updateAvatarSprite();
              this.updateNomadOverlay();
              this.updateNomadFog();
              this.updateMinimap();
            }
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
        const clickedWasMutated = cell.mutated;
        const clickedWasHidden = cell.state === CellState.Hidden;

        let result: string;
        if (cell.state === CellState.Revealed && cell.adjacentMines > 0) {
          const revBefore = this.isNomadMode && this.board.staminaMax > 0 ? this.board.countRevealedCells() : 0;
          result = this.board.chordReveal(cx, cy);
          if (this.isNomadMode && this.board.staminaMax > 0) {
            const newlyRevealed = this.board.countRevealedCells() - revBefore;
            if (newlyRevealed > 0) {
              this.board.addStamina(newlyRevealed);
              this.hud.updateNomadStamina(this.board.stamina);
            }
          }
        } else {
          if (!this.timerRunning && !this.board.gameOver) {
            this.startTime = Date.now();
            this.timerRunning = true;
          }
          result = this.board.reveal(cx, cy, true);
        }

        if (clickedWasHidden && clickedWasMutated && this.board.cells[cy][cx].state === CellState.Revealed) {
          this.broadcast.emit(EVENTS.MUTATION_CELLS_REVEALED, 1);
        }

        if (result === 'mine' || result === 'win') this.timerRunning = false;

        if (result === 'mine') this.broadcast.emit(EVENTS.MINE_HIT);
        else if (result === 'shielded') this.broadcast.emit(EVENTS.SHIELD_USED);
        else if (result === 'distortion') this.broadcast.emit(EVENTS.DISTORTION_HIT);
        else if (result === 'magnetPulse') this.broadcast.emit(EVENTS.MAGNET_USED);
        else if (result === 'win') this.emitGameWon();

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
          AnimationManager.showMinePopup(this.app.stage, this.hud.mineCountText.position, '-1', "#63b3ed");
        }

        this.flashChangedNumbers(snapshot);

        // Nomad: update camera/avatar/fog after reveal
        if (this.isNomadMode) {
          this.updateNomadCamera();
          this.updateAvatarSprite();
          this.updateNomadOverlay();
          this.updateNomadFog();
          this.updateMinimap();
        }
      } else if (e.button === 2) {
        const cell = this.board.cells[cy][cx];
        const wasFlagged = cell.state === CellState.Flagged;
        const isMine = cell.mine;
        this.board.toggleFlag(cx, cy);
        const nowFlagged = cell.state === CellState.Flagged;
        if (wasFlagged !== nowFlagged) {
          this.broadcast.emit(EVENTS.FLAG_PLACED, { isFlagging: nowFlagged, isMine });
        }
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
        this.broadcast.emit(EVENTS.DISTORTION_TIMEOUT);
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
          this.hud.timerText.style.fill = "#e53e3e";
          AnimationManager.shake(this.hud.timerText, 2, 0.05, -1);
        } else {
          this.hud.timerText.style.fill = "#f6ad55";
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
    TextureManager.updateGridSprites(this.config.rows, this.config.cols, DEV_MODE, this.board.cells, this.sprites, this.textures);
    this.hud.update(this.board, this.config);
    this.gridContainer.cursor = this.board.magnetActive ? this.magnetCursor : (this.teleportMode ? 'crosshair' : 'pointer');
    this.drawZoneOverlay();
    if (!this.board.magnetActive) this.clearMagnetPreview();

    if (this.isNomadMode) {
      this.hud.updateNomadTeleports(this.board.teleportCharges);
      if (this.board.staminaMax > 0) this.hud.updateNomadStamina(this.board.stamina);
      this.updateAvatarSprite();
      this.updateNomadOverlay();
      this.updateNomadFog();
      this.updateMinimap();
    }
  }

  private drawZoneOverlay() {
    this.zoneOverlay.clear();

    const cs = this.cellSize;

    // Mutation zone overlay
    const zone = this.board.mutationZone;
    if (zone) {
      const { cx, cy, radius } = zone;
      const x0 = Math.max(0, cx - radius);
      const y0 = Math.max(0, cy - radius);
      const x1 = Math.min(this.config.cols - 1, cx + radius);
      const y1 = Math.min(this.config.rows - 1, cy + radius);

      const px = x0 * cs;
      const py = y0 * cs;
      const pw = (x1 - x0 + 1) * cs;
      const ph = (y1 - y0 + 1) * cs;

      this.zoneOverlay.rect(px, py, pw, ph).fill({ color: "#00ff00", alpha: 0.06 });

      const dashLen = 4;
      const gapLen = 3;
      const drawDashedLine = (sx: number, sy: number, ex: number, ey: number, color: string) => {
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
            .stroke({ width: 1.5, color, alpha: 0.7 });
          d = segEnd + gapLen;
        }
      };

      drawDashedLine(px, py, px + pw, py, "#66ff66");
      drawDashedLine(px + pw, py, px + pw, py + ph, "#66ff66");
      drawDashedLine(px + pw, py + ph, px, py + ph, "#66ff66");
      drawDashedLine(px, py + ph, px, py, "#66ff66");
    }

    // Fuzzy zone overlay — clip around mutation zone if they overlap
    const fuzzy = this.board.fuzzyZone;
    if (fuzzy) {
      const fx0 = fuzzy.x;
      const fy0 = fuzzy.y;
      const fx1 = fuzzy.x + fuzzy.size - 1;
      const fy1 = fuzzy.y + fuzzy.size - 1;

      // Determine mutation zone bounds in cell coords (if active)
      let mx0 = -1, my0 = -1, mx1 = -1, my1 = -1;
      if (zone) {
        mx0 = Math.max(0, zone.cx - zone.radius);
        my0 = Math.max(0, zone.cy - zone.radius);
        mx1 = Math.min(this.config.cols - 1, zone.cx + zone.radius);
        my1 = Math.min(this.config.rows - 1, zone.cy + zone.radius);
      }

      // Draw fuzzy fill per-cell, skipping mutation zone cells
      for (let y = fy0; y <= fy1; y++) {
        for (let x = fx0; x <= fx1; x++) {
          if (zone && x >= mx0 && x <= mx1 && y >= my0 && y <= my1) continue;
          this.zoneOverlay.rect(x * cs, y * cs, cs, cs).fill({ color: "#ff8800", alpha: 0.06 });
        }
      }

      // Draw fuzzy border segments, skipping edges that lie inside mutation zone
      const dashLen = 4;
      const gapLen = 3;
      const drawFuzzyDash = (sx: number, sy: number, ex: number, ey: number) => {
        const dx = ex - sx;
        const dy = ey - sy;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len === 0) return;
        const ux = dx / len;
        const uy = dy / len;
        let d = 0;
        while (d < len) {
          const segEnd = Math.min(d + dashLen, len);
          this.zoneOverlay.moveTo(sx + ux * d, sy + uy * d)
            .lineTo(sx + ux * segEnd, sy + uy * segEnd)
            .stroke({ width: 1.5, color: "#ff8800", alpha: 0.7 });
          d = segEnd + gapLen;
        }
      };

      const fpx = fx0 * cs;
      const fpy = fy0 * cs;
      const fpx1 = (fx1 + 1) * cs;
      const fpy1 = (fy1 + 1) * cs;

      // Top edge: draw segments of cells whose top edge is on fuzzy boundary and NOT inside mutation
      for (let x = fx0; x <= fx1; x++) {
        if (zone && x >= mx0 && x <= mx1 && fy0 >= my0 && fy0 <= my1) continue;
        drawFuzzyDash(x * cs, fpy, (x + 1) * cs, fpy);
      }
      // Bottom edge
      for (let x = fx0; x <= fx1; x++) {
        if (zone && x >= mx0 && x <= mx1 && fy1 >= my0 && fy1 <= my1) continue;
        drawFuzzyDash(x * cs, fpy1, (x + 1) * cs, fpy1);
      }
      // Left edge
      for (let y = fy0; y <= fy1; y++) {
        if (zone && fx0 >= mx0 && fx0 <= mx1 && y >= my0 && y <= my1) continue;
        drawFuzzyDash(fpx, y * cs, fpx, (y + 1) * cs);
      }
      // Right edge
      for (let y = fy0; y <= fy1; y++) {
        if (zone && fx1 >= mx0 && fx1 <= mx1 && y >= my0 && y <= my1) continue;
        drawFuzzyDash(fpx1, y * cs, fpx1, (y + 1) * cs);
      }
    }
  }

  private drawMagnetPreview(cx: number, cy: number) {
    if (this.magnetPreviewCell?.x === cx && this.magnetPreviewCell?.y === cy) return;
    this.magnetPreviewCell = { x: cx, y: cy };
    this.magnetPreviewOverlay.clear();

    const cs = this.cellSize;
    const x0 = Math.max(0, cx - 1);
    const y0 = Math.max(0, cy - 1);
    const x1 = Math.min(this.config.cols - 1, cx + 1);
    const y1 = Math.min(this.config.rows - 1, cy + 1);

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const isCenter = x === cx && y === cy;
        const px = x * cs;
        const py = y * cs;
        this.magnetPreviewOverlay
          .roundRect(px + 1, py + 1, cs - 2, cs - 2, 4)
          .fill({ color: isCenter ? "#5ad6ff" : "#2bb8e6", alpha: isCenter ? 0.22 : 0.14 })
          .stroke({ width: isCenter ? 2 : 1, color: isCenter ? "#99f0ff" : "#66d9ff", alpha: 0.75 });
      }
    }
  }

  private clearMagnetPreview() {
    this.magnetPreviewCell = null;
    this.magnetPreviewOverlay.clear();
  }

  private flashChangedNumbers(snapshot: Map<string, number>) {
    const changed: Sprite[] = [];
    for (let y = 0; y < this.config.rows; y++) {
      for (let x = 0; x < this.config.cols; x++) {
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

  private emitGameWon() {
    if (!this.config.preset) return;
    const duration = this.startTime > 0 ? (Date.now() - this.startTime) / 1000 : 0;
    this.broadcast.emit(EVENTS.GAME_WON, {
      preset: this.config.preset,
      duration,
      flagsPlaced: 0,
      incorrectFlags: 0,
      wonDuringDistortion: this.countdownState.active,
      isNomad: this.isNomadMode,
    });
  }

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
    this.nomadMoving = false;
    this.startTime = 0;
    this.lastDisplayedSecond = -1;
    this.countdownState = { active: false, remaining: 0, lastTick: 0, paused: false };
    this.hud.reset(this.config);
    this.distortion.deactivate(this.hud.gameLogo);
    gsap.killTweensOf(this.hud.staminaText);
    this.hud.staminaText.alpha = 1;
    this.broadcast.emit(EVENTS.GAME_STARTED, this.config.mines);

    // Nomad reset
    if (this.isNomadMode) {
      this.nomadZoom = 1.0;
      this.teleportMode = false;
      this.gridContainer.cursor = 'pointer';
      if (this.avatarSprite) this.avatarSprite.visible = false;
      this.updateNomadCamera(false);
      this.updateNomadOverlay();
      this.updateNomadFog();
      this.updateMinimap();
    }

    this.updateView();
  }

  // ── Back Button ────────────────────────────────────────

  private createBackButton(): Container {
    const btn = new Container();
    btn.eventMode = 'static';
    btn.cursor = 'pointer';

    const bg = new Graphics();
    bg.roundRect(0, 0, 50, 40, 10).fill({ color: "#1a202c", alpha: 0.85 });
    bg.roundRect(0, 0, 50, 40, 10).stroke({ width: 1.5, color: "#88c080" });
    btn.addChild(bg);

    const arrow = new Text({
      text: '←',
      style: { fontSize: 20, fill: "#cccccc", fontFamily: 'monospace', fontWeight: 'bold' },
    });
    arrow.anchor.set(0.5, 0.5);
    arrow.position.set(25, 20);
    arrow.alpha = 0.8;
    btn.addChild(arrow);

    const fullText = ' Back to Menu';
    const charTexts: Text[] = [];
    let offsetX = 42;
    for (const ch of fullText) {
      const t = new Text({
        text: ch,
        style: { fontSize: 20, fill: "#cccccc", fontFamily: 'monospace', fontWeight: 'bold' },
      });
      t.anchor.set(0, 0.5);
      t.position.set(offsetX, 20);
      t.alpha = 0;
      btn.addChild(t);
      charTexts.push(t);
      offsetX += ch === ' ' ? 8 : 12;
    }

    const expandedWidth = offsetX + 22;
    let hoverTl: gsap.core.Timeline | null = null;
    const bgState = { w: 50 };

    const redrawBg = () => {
      bg.clear();
      bg.roundRect(0, 0, bgState.w, 40, 10).fill({ color: "#1a202c", alpha: 0.85 });
      bg.roundRect(0, 0, bgState.w, 40, 10).stroke({ width: 1.5, color: "#88c080" });
    };

    btn.on('pointerover', () => {
      sound.play('ui-hover', { volume: 0.5 });
      if (hoverTl) hoverTl.kill();
      hoverTl = gsap.timeline();
      hoverTl.to(bgState, { w: expandedWidth, duration: 0.35, ease: 'power2.out', onUpdate: redrawBg }, 0);
      hoverTl.to(arrow, { alpha: 1, duration: 0.15 }, 0);
      hoverTl.to(bg, { tint: "#2d3748", duration: 0.15 }, 0);
      charTexts.forEach((t, i) => {
        hoverTl!.to(t, { alpha: 1, duration: 0.08 }, 0.05 + i * 0.025);
      });
    });

    btn.on('pointerout', () => {
      if (hoverTl) hoverTl.kill();
      hoverTl = gsap.timeline();
      charTexts.slice().reverse().forEach((t, i) => {
        hoverTl!.to(t, { alpha: 0, duration: 0.06 }, i * 0.02);
      });
      const collapseStart = charTexts.length * 0.02;
      hoverTl.to(bgState, { w: 50, duration: 0.1, ease: 'power2.in', onUpdate: redrawBg }, collapseStart);
      hoverTl.to(arrow, { alpha: 0.8, duration: 0.15 }, collapseStart);
      hoverTl.to(bg, { tint: "#ffffff", duration: 0.15 }, collapseStart);
    });

    btn.on('pointerdown', () => {
      sound.play('ui-click', { volume: 0.25 });
      sound.play('ui-close', { volume: 0.5 });
      btn.interactive = false;
      this.goBack();
    });
    return btn;
  }

  public setOnBack(cb: () => void) {
    this.onBack = cb;
  }

  private goBack() {
    if (this.onBack) this.onBack();
  }

  public destroy() {
    if (this.tickerFn) this.app.ticker.remove(this.tickerFn);
    if (this.countdownState.active) sound.stop('countdown');
    sound.stop('theme');
    this.hud.destroy();
    this.broadcast.off(EVENTS.SCREEN_RESIZED, this.layoutFn);
    gsap.killTweensOf('*');

    while (this.app.stage.children.length > 0) {
      this.app.stage.children[0].destroy({ children: true });
    }
  }
}
