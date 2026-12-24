import type { Position } from '../../types/game';
import type { Board } from '../../game/board/Board';
import type { WalkPlan } from '../../game/modes/NomadMode';
import { element } from '../dom';
import { icon } from '../icon';
import { isMobileView } from '../viewport';
import { drawMap } from './MapRenderer';

export function mapTarget(x: number, y: number, cols: number, rows: number): Position | null {
    if (!(x >= 0 && x < 1 && y >= 0 && y < 1)) return null;
    return { x: Math.floor(x * cols), y: Math.floor(y * rows) };
}

export class Minimap {
    readonly node = element('canvas', 'minimap');
    readonly panel = element('div', 'nomad-map');
    private readonly frame = element('span', 'map-frame');
    private readonly expand = element('button', 'map-expand');
    private readonly dialog = element('dialog', 'map-dialog');
    private readonly large = element('canvas', 'map-detail');
    private readonly note = element('p');
    private readonly go = element('button', 'map-teleport');
    private board?: Board;
    private selected: Position | null = null;
    private debug = false;

    constructor(root: HTMLElement) {
        this.node.width = this.node.height = 384;
        this.node.setAttribute('aria-label', 'Minimap');
        this.expand.setAttribute('aria-label', 'Expand map');
        this.expand.title = 'Expand map (M)';
        this.expand.append(element('span'));
        this.frame.hidden = true;
        this.panel.append(this.node, this.frame, this.expand);
        this.dialog.setAttribute('aria-label', 'Expedition map');
        const heading = element('h2', '', 'Expedition map');
        heading.prepend(icon('compass'), ' ');
        this.large.width = this.large.height = 1024;
        this.large.setAttribute('aria-label', 'Choose a revealed teleport destination');
        this.note.setAttribute('role', 'status');
        const legend = element('div', 'map-legend');
        for (const label of ['You', 'Open', 'Flag', 'Tunnel', 'Crystal', 'Camp']) {
            legend.append(element('span', '', label));
        }
        const close = element('button', 'map-close', 'Close');
        close.addEventListener('click', () => this.dialog.close());
        const actions = element('div', 'map-actions');
        actions.append(close, this.go);
        this.dialog.append(heading, this.large, legend, this.note, actions);
        root.append(this.panel, this.dialog);
    }

    private target(canvas: HTMLCanvasElement, event: MouseEvent) {
        if (!this.board) return null;
        const rect = canvas.getBoundingClientRect();
        return mapTarget((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height,
            this.board.width, this.board.height);
    }

    bind(teleport: (target: Position) => void, busy: () => boolean, signal: AbortSignal) {
        const open = () => {
            if (busy() || !this.board || this.dialog.open) return;
            this.selected = null;
            this.dialog.showModal();
            this.detail();
        };
        this.expand.addEventListener('click', open, { signal });
        window.addEventListener('keydown', event => {
            if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.key.toLowerCase() !== 'm') return;
            if (this.dialog.open) this.dialog.close();
            else open();
        }, { signal });
        this.node.addEventListener('click', event => {
            if (isMobileView()) return open();
            const target = this.target(this.node, event);
            if (target && !busy()) teleport(target);
        }, { signal });
        this.large.addEventListener('click', event => {
            this.selected = this.target(this.large, event);
            this.detail();
        }, { signal });
        this.go.addEventListener('click', () => {
            if (!this.selected || busy() || this.go.disabled) return;
            this.dialog.close();
            teleport(this.selected);
        }, { signal });
        signal.addEventListener('abort', () => this.dialog.close(), { once: true });
    }

    get expanded() { return this.dialog.open; }

    /** Camera bounds in fractions of the full board, independent of canvas resolution. */
    setFrame(x: number, y: number, zoom: number) {
        this.frame.hidden = zoom <= 1;
        if (this.frame.hidden) return;
        this.frame.style.width = 100 / zoom + '%';
        this.frame.style.left = x * 100 + '%';
        this.frame.style.top = y * 100 + '%';
    }

    private detail() {
        const board = this.board!;
        const mode = board.nomad!;
        drawMap(this.large, board, null, this.selected, this.debug);
        this.go.disabled = board.gameOver || !this.selected || !mode.canTeleport(this.selected);
        this.go.replaceChildren(icon('vortex'), ' Teleport · ' + mode.charges);
        if (board.gameOver) this.note.textContent = 'Expedition ended';
        else if (!mode.position) this.note.textContent = 'Reveal a cell to start exploring';
        else if (!mode.charges) this.note.textContent = 'No teleports left';
        else if (!this.selected) this.note.textContent = 'Select an open cell to teleport';
        else if (this.go.disabled) this.note.textContent = 'Choose a different open cell';
        else this.note.textContent = `Column ${this.selected.x + 1} · Row ${this.selected.y + 1} · 1 charge`;
    }

    draw(board: Board, teleporting: boolean, debug: boolean) {
        this.board = board;
        this.debug = debug;
        this.node.classList.toggle('targeting', teleporting);
        this.preview(null);
        if (this.dialog.open) this.detail();
    }

    preview(plan: WalkPlan | null) {
        if (this.board) drawMap(this.node, this.board, plan, null, this.debug);
    }
}
