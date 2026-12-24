import type { Board } from '../../game/board/Board';
import type { NomadMode } from '../../game/modes/NomadMode';
import type { Exploration, Sight } from '../../game/nomad/Exploration';
import { CAMP_RESERVE, CRYSTAL_GAIN } from '../../game/nomad/Supplies';
import { CellState, type Cell, type Position } from '../../types/game';
import { element } from '../dom';
import { cellHint, clueValue } from './CellView';

export function needsAvatarOffset(cell?: Cell) {
    if (!cell) return false;
    return cell.campReserve !== undefined || !!(cell.tunnel || cell.shield || cell.magnet || clueValue(cell));
}

/** Only pass a cell at rest or on arrival. The explorer walks in the center of the marker. */
export function placeAvatar(avatar: HTMLElement, position: Position, cols: number, cell?: Cell) {
    avatar.classList.toggle('at-top', position.y === 0);
    avatar.classList.toggle('at-left', position.x === 0);
    avatar.classList.toggle('at-right', position.x === cols - 1);
    avatar.classList.toggle('offset', needsAvatarOffset(cell));
}

/** Keeps Nomad decorations separate from the shared tile renderer. */
export class NomadOverlay {
    private readonly links: HTMLElement[] = [];
    private readonly fog: Sight[] = [];
    private exploration?: Exploration;

    constructor(private readonly grid: HTMLElement, private readonly avatar: HTMLElement,
        private readonly tiles: HTMLElement[], private readonly size: number, private readonly cols: number) {}

    hint(board: Board, { x, y }: Position) {
        const cell = board.cells[y][x];
        const mode = board.nomad!;
        const sight = this.fog[y * this.cols + x];
        if (sight === 'unknown' || sight === 'memory') return '';
        if (!board.gameOver && cell.state === CellState.Revealed) {
            if (cell.campReserve !== undefined) return `Campfire · ${cell.campReserve}/${CAMP_RESERVE} stamina left · +1 sight here`;
            if (cell.crystal) return `Energy Crystal · Visit to gain up to ${CRYSTAL_GAIN} stamina`;
            if (mode.standingAt(x, y)) {
                if (cell.tunnel) return 'Use the tunnel for free. Use Chord to open neighbors instead.';
                if (board.canChord(x, y)) return cell.fuzzy && !cell.mutated
                    ? 'Risky chord! This number may be off by one.' : 'Click to chord and recover stamina.';
            }
        }
        const onTrail = mode.trail.some(p => x === p.x && y === p.y);
        return cellHint(cell, onTrail);
    }

    decorate(nomad: NomadMode, cell: Cell, x: number, y: number) {
        if (cell.tunnel || cell.shield || cell.magnet || cell.crystal || cell.campReserve !== undefined) {
            const node = this.tiles[y * this.cols + x];
            const value = cell.state === CellState.Revealed && !cell.mine ? clueValue(cell) : 0;
            if (value) node.dataset.clue = String(value);
            else delete node.dataset.clue;
        }
        let classes = cell.campReserve === 0 ? ' spent-camp' : '';
        if (nomad.position) {
            if (cell.state === CellState.Hidden && nomad.adjacent(x, y)) classes += ' adjacent';
            const index = nomad.trail.findIndex(point => point.x === x && point.y === y);
            if (index >= 0) classes += ' trail trail-' + (nomad.trail.length - index);
        }
        return classes;
    }

    render(board: Board, debug: boolean) {
        const { position, trail } = board.nomad!;
        this.exploration = debug || board.gameOver ? undefined : board.nomad!.exploration;
        this.updateFog(position);
        if (!position) return;
        placeAvatar(this.avatar, position, this.cols, board.cells[position.y][position.x]);
        while (this.links.length > trail.length) this.links.pop()!.remove();
        trail.forEach((from, index) => {
            const to = trail[index + 1] ?? position;
            if (!this.links[index]) {
                this.links[index] = element('span', 'trail-link');
                this.grid.append(this.links[index]);
            }
            const link = this.links[index];
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            link.style.left = (from.x + 0.75) * this.size + 'px';
            link.style.top = (from.y + 0.75) * this.size + 'px';
            link.style.width = Math.hypot(dx, dy) * this.size + 'px';
            link.style.rotate = Math.atan2(dy, dx) + 'rad';
            link.style.opacity = String(0.6 / (trail.length - index));
        });
    }

    updateFog(position: Position | null) {
        const cols = this.cols;
        this.tiles.forEach((tile, index) => {
            const sight = this.exploration?.sight(index % cols, Math.floor(index / cols), position) ?? 'clear';
            if (this.fog[index] !== sight) {
                tile.parentElement!.dataset.sight = sight;
                this.fog[index] = sight;
            }
        });
    }
}
