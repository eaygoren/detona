import { devModeEnabled } from '../../dev/devMode';
import { NomadAvatar } from '../../effects/NomadAvatar';
import type { Board } from '../../game/board/Board';
import type { GameConfig, Position } from '../../types/game';
import { element } from '../dom';
import { cellHint, paintTile, tileFor } from './CellView';
import { animateReveal, isReveal } from './CellReveal';
import { NomadOverlay } from './NomadOverlay';
import { Minimap } from './Minimap';

export class BoardView {
    readonly viewport = element('div', 'viewport');
    readonly camera = element('div', 'camera');
    readonly grid = element('div', 'board');
    readonly avatar = element('span', 'avatar');
    readonly explorer?: NomadAvatar;
    readonly minimap?: Minimap;
    readonly size: number;
    private readonly tiles: HTMLElement[] = [];
    private readonly appearance: string[] = [];
    private readonly decorations: string[] = [];
    private readonly preview = new Set<HTMLElement>();
    private readonly overlay?: NomadOverlay;
    private showingHidden = false;

    constructor(root: HTMLElement, readonly config: GameConfig, readonly signal: AbortSignal,
        readonly effectsEnabled: boolean) {
        const { cols, rows, mode } = config;
        // Preserve Hard's previous 640px vertical slot under the mobile HUD.
        // Desktop Classic computes its square and cell pitch in CSS.
        const height = config.preset === 'large' ? 640 : 985;
        // Nomad scales the entire scene, including its avatar and clues, with the camera.
        this.size = mode === 'nomad' ? 40 : Math.max(10, Math.min(40, Math.floor(Math.min(1860 / cols, height / rows))));
        root.style.setProperty('--cols', String(cols));
        root.style.setProperty('--step', this.size + 'px');
        root.style.setProperty('--radius', Math.floor(this.size / 8) + 'px');
        root.style.setProperty('--board-width', cols * this.size + 'px');
        root.style.setProperty('--board-height', rows * this.size + 'px');
        this.viewport.append(this.camera);
        this.camera.append(this.grid);
        for (let i = 0; i < rows * cols; i++) {
            const cell = element('button', 'cell');
            cell.dataset.index = String(i);
            cell.setAttribute('aria-label', `Cell ${i % cols + 1}, ${Math.floor(i / cols) + 1}`);
            cell.tabIndex = -1;
            const tile = element('span', 'tile');
            this.tiles.push(tile);
            cell.append(tile);
            this.grid.append(cell);
        }
        root.append(this.viewport);
        if (mode === 'nomad') {
            this.overlay = new NomadOverlay(this.grid, this.avatar, this.tiles, this.size, cols);
            this.minimap = new Minimap(root);
            this.explorer = new NomadAvatar(this.avatar, signal);
            this.avatar.hidden = true;
            this.grid.append(this.avatar);
        }
    }

    point(target: EventTarget | null): Position | null {
        if (!(target instanceof HTMLElement)) return null;
        const value = target.closest<HTMLElement>('.cell')?.dataset.index;
        if (value === undefined) return null;
        const index = Number(value);
        return { x: index % this.config.cols, y: Math.floor(index / this.config.cols) };
    }

    center({ x, y }: Position) {
        return { x: (x + 0.5) * this.size, y: (y + 0.5) * this.size };
    }

    tileAt({ x, y }: Position) {
        return this.tiles[y * this.config.cols + x];
    }

    hint(board: Board, target: Position) {
        return this.overlay?.hint(board, target) ?? cellHint(board.cells[target.y][target.x], false);
    }

    render(board: Board, teleporting: boolean, origin?: Position) {
        const showHidden = import.meta.env.DEV && board.status !== 'ready' && devModeEnabled();
        const visibilityChanged = this.showingHidden !== showHidden;
        this.showingHidden = showHidden;
        const revealFrom = this.effectsEnabled && origin && board.status !== 'lost' && !showHidden && !visibilityChanged &&
            !matchMedia('(prefers-reduced-motion: reduce)').matches
            ? origin.y * board.width + origin.x : undefined;
        this.grid.classList.toggle('scanning', board.magnetActive);
        this.grid.classList.toggle('targeting', teleporting);
        if (!board.magnetActive) this.showPreview(null);
        for (let y = 0; y < board.height; y++) {
            for (let x = 0; x < board.width; x++) {
                const index = y * board.width + x;
                const cell = board.cells[y][x];
                const tile = tileFor(cell, showHidden);
                const previous = this.appearance[index];
                if (previous !== tile) {
                    const node = this.tiles[index];
                    paintTile(node, tile);
                    if (revealFrom !== undefined && isReveal(previous, tile)) {
                        animateReveal(node, revealFrom, index, board.width);
                    }
                    if (this.effectsEnabled && !visibilityChanged && previous &&
                        /^(normal|mutated|fuzzy)[1-8]$/.test(previous) && !board.gameOver) {
                        node.animate([{ filter: 'sepia(1) saturate(5) hue-rotate(315deg)' }, { filter: 'none' }], 600);
                    }
                    this.appearance[index] = tile;
                }
                const classes = this.decorate(board, x, y);
                if (this.decorations[index] !== classes) {
                    this.tiles[index].parentElement!.className = classes;
                    this.decorations[index] = classes;
                }
            }
        }
        if (board.nomad) {
            this.overlay?.render(board, showHidden);
            if (this.effectsEnabled) this.explorer?.setActive(board.status === 'playing' && !this.avatar.hidden);
            this.minimap?.draw(board, teleporting, showHidden);
        }
    }

    private decorate(board: Board, x: number, y: number) {
        const cell = board.cells[y][x];
        const { nomad, mutationZone, fuzzyZone } = board;
        let classes = 'cell';
        const zone = cell.mutated ? mutationZone : cell.fuzzy ? fuzzyZone : null;
        if (zone) {
            const radius = 'radius' in zone ? zone.radius : 0;
            const size = 'size' in zone ? zone.size : 2 * radius + 1;
            const left = zone.x - radius;
            const top = zone.y - radius;
            classes += cell.mutated ? ' zone mutation-zone' : ' zone fuzzy-zone';
            if (x === Math.max(0, left)) classes += ' edge-left';
            if (x === Math.min(board.width, left + size) - 1) classes += ' edge-right';
            if (y === Math.max(0, top)) classes += ' edge-top';
            if (y === Math.min(board.height, top + size) - 1) classes += ' edge-bottom';
        }
        if (nomad && this.overlay) classes += this.overlay.decorate(nomad, cell, x, y);
        return classes;
    }

    updateFog(position: Position | null) {
        this.overlay?.updateFog(position);
    }

    showPreview(center: Position | null) {
        for (const node of this.preview) node.removeAttribute('data-preview');
        this.preview.clear();
        if (!center) return;
        const { rows, cols } = this.config;
        for (let y = Math.max(0, center.y - 1); y <= Math.min(rows - 1, center.y + 1); y++) {
            for (let x = Math.max(0, center.x - 1); x <= Math.min(cols - 1, center.x + 1); x++) {
                const node = this.tiles[y * cols + x].parentElement!;
                node.dataset.preview = x === center.x && y === center.y ? 'center' : 'neighbor';
                this.preview.add(node);
            }
        }
    }
}
