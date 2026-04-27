import { Application, Container, Graphics, Text, FederatedPointerEvent } from 'pixi.js';
import { CellState } from '../shared';
import { Board } from '../board';
import { HUD } from './HUD';
import gsap from 'gsap';
import { defaultTextStyle } from '../shared/constants';

export class TooltipManager {
    private container: Container;
    private bg: Graphics;
    private text: Text;
    private tween: gsap.core.Tween | null = null;
    private lastKey = '';

    constructor(app: Application) {
        this.container = new Container();
        this.container.label = 'TooltipContainer';
        this.container.alpha = 0;
        this.container.visible = false;

        this.bg = new Graphics();
        this.bg.label = 'TooltipBackground';
        this.container.addChild(this.bg);

        const textStyle = defaultTextStyle.clone();
        textStyle.wordWrap = true;
        textStyle.wordWrapWidth = 400;
        this.text = new Text({
            text: '',
            style: textStyle
        });
        this.text.label = 'TooltipText';
        this.text.position.set(10, 10);
        this.container.addChild(this.text);

        app.stage.addChild(this.container);
    }

    public show(text: string, globalX: number, globalY: number, isCellTooltip = false) {
        if (this.lastKey === text && this.container.visible) return;
        this.lastKey = text;

        this.text.text = text;

        this.bg.clear();
        const pw = this.text.width + 20;
        const ph = this.text.height + 20;
        this.bg.roundRect(0, 0, pw, ph, 10).fill({ color: 0x1a202c, alpha: 0.95 });
        this.bg.roundRect(0, 0, pw, ph, 10).stroke({ width: 1, color: 0x4a5568 });

        const offsetX = isCellTooltip ? ((pw / 2) + 5) : (pw / 2);
        const offsetY = isCellTooltip ? ((ph / 2)) : (ph + 30);
        let tx = globalX - offsetX;
        let ty = globalY - offsetY;
        this.container.position.set(tx, ty);

        this.container.visible = true;
        if (this.tween) this.tween.kill();
        this.tween = gsap.to(this.container, { alpha: 1, duration: 0.15, ease: 'power2.out' });
    }

    public hide() {
        if (!this.container.visible) return;
        this.lastKey = '';
        if (this.tween) this.tween.kill();
        this.tween = gsap.to(this.container, {
            alpha: 0,
            duration: 0.15,
            ease: 'power2.in',
            onComplete: () => { this.container.visible = false; },
        });
    }

    public setupEvents(
        hud: HUD,
        gridContainer: Container,
        board: Board,
        cellSize: number,
        cols: number, rows: number,
    ) {
        // Indicator tooltips
        hud.shieldText.eventMode = 'static';
        hud.shieldText.on('pointerover', () => {
            this.show('Shield: absorbs one mine hit. During countdown, collecting gives +15s.', hud.shieldText.position.x, hud.shieldText.position.y);
        });
        hud.shieldText.on('pointerout', () => this.hide());

        hud.distortionMineText.eventMode = 'static';
        hud.distortionMineText.on('pointerover', () => {
            this.show('Distortion Mine: starts a 30s countdown & confuses nearby cells. Second trigger: -5s. Correct moves: +3s (+5s in confused area).', hud.distortionMineText.position.x, hud.distortionMineText.position.y);
        });
        hud.distortionMineText.on('pointerout', () => this.hide());

        hud.magnetText.eventMode = 'static';
        hud.magnetText.on('pointerover', () => {
            this.show('Magnetic Pulse: scans 3x3 area and pins a hidden mine. Pauses countdown until next click.', hud.magnetText.position.x, hud.magnetText.position.y);
        });
        hud.magnetText.on('pointerout', () => this.hide());

        hud.insightText.eventMode = 'static';
        hud.insightText.on('pointerover', () => {
            this.show('Insight: middle-click to reveal a hidden cell. If it\'s a mine, it gets auto-flagged. Each use adds +1 random mine to the board.', hud.insightText.position.x, hud.insightText.position.y);
        });
        hud.insightText.on('pointerout', () => this.hide());

        hud.movingMineText.eventMode = 'static';
        hud.movingMineText.on('pointerover', () => {
            this.show(`Moving Mines: after each move, ${board.movingMineCount} mine(s) shuffle to new hidden cells.`, hud.movingMineText.position.x, hud.movingMineText.position.y);
        });
        hud.movingMineText.on('pointerout', () => this.hide());

        hud.mutationZoneText.eventMode = 'static';
        hud.mutationZoneText.on('pointerover', () => {
            this.show('Mutation Zone: activates after 15 moves. Numbers inside show safe neighbor count instead of mine count in 3x3 area. Grows every 5 moves. Maximum: 9x9.', hud.mutationZoneText.position.x, hud.mutationZoneText.position.y);
        });
        hud.mutationZoneText.on('pointerout', () => this.hide());

        hud.teleportText.eventMode = 'static';
        hud.teleportText.on('pointerover', () => {
            this.show('Teleport: press T to enter teleport mode, then click any revealed cell to warp there. Limited charges. Also works via minimap click.', hud.teleportText.position.x, hud.teleportText.position.y);
        });
        hud.teleportText.on('pointerout', () => this.hide());

        hud.staminaText.eventMode = 'static';
        hud.staminaText.on('pointerover', () => {
            this.show('Stamina: each move costs 1 stamina. Revealing cells is free. Chord reveals restore stamina equal to cells opened. Tunnels and teleport don\'t cost stamina. Reaches 0 = game over.', hud.staminaText.position.x, hud.staminaText.position.y);
        });
        hud.staminaText.on('pointerout', () => this.hide());

        // Grid cell tooltips
        gridContainer.on('pointermove', (e: FederatedPointerEvent) => {
            const local = gridContainer.toLocal(e.global);
            const cx = Math.floor(local.x / cellSize);
            const cy = Math.floor(local.y / cellSize);

            if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) {
                this.hide();
                return;
            }

            const cell = board.cells[cy][cx];
            const localPt = { x: cx * cellSize + cellSize / 2, y: cy * cellSize };
            const globalPt = gridContainer.toGlobal(localPt);
            const cellCenterX = globalPt.x;
            const cellTopY = globalPt.y;

            if (cell.state === CellState.Hidden && cell.magnetMarked) {
                this.show('Magnet Marked: a mine is pinned here and cannot be moved.', cellCenterX, cellTopY, true);
            } else if (cell.state === CellState.Revealed && cell.mine && cell.distortion) {
                this.show('Distortion Mine: not a real mine. Started countdown & confused nearby cells.', cellCenterX, cellTopY, true);
            } else if (cell.state === CellState.Revealed && cell.shield) {
                this.show('Shield: collected on reveal, absorbs one mine hit. +15s during countdown.', cellCenterX, cellTopY, true);
            } else if (cell.state === CellState.Revealed && cell.magnet) {
                this.show('Magnet: scans 3x3 area and pins a mine. Pauses countdown until next click.', cellCenterX, cellTopY, true);
            } else if (cell.state === CellState.Revealed && cell.confused) {
                this.show('Confused: scrambled by a Distortion Mine. Correct moves here give +5s instead of +3s.', cellCenterX, cellTopY, true);
            } else if (cell.state === CellState.Revealed && cell.mutated && !cell.mine) {
                this.show('Mutated: number shows safe neighbor count instead of mine count.', cellCenterX, cellTopY, true);
            } else if (cell.state === CellState.Revealed && cell.tunnel > 0) {
                this.show('Tunnel: walk here to warp to the matching portal. No stamina cost.', cellCenterX, cellTopY, true);
            } else if (cell.state === CellState.Revealed && cell.fuzzy && !cell.mine && cell.adjacentMines > 0) {
                this.show('Fuzzy Zone: numbers here are off by ±1. Chord at your own risk.', cellCenterX, cellTopY, true);
            } else if (cell.state === CellState.Revealed && board.isOnTrail(cx, cy)) {
                this.show('Trail: walk back here for free — no stamina cost.', cellCenterX, cellTopY, true);
            } else {
                this.hide();
            }
        });
        gridContainer.on('pointerleave', () => this.hide());
    }
}
