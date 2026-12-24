import type { Grid } from '../board/Grid';
import { CellState, type Position } from '../../types/game';

export type Sight = 'clear' | 'dim' | 'faint' | 'memory' | 'unknown';
export const SIGHT_RADIUS = 3;

/** Round-local map memory. Only actual visits expand it, never camera or preview updates. */
export class Exploration {
    private readonly seen: Uint8Array;

    constructor(private readonly grid: Grid) {
        this.seen = new Uint8Array(grid.width * grid.height);
    }

    radius(position: Position) {
        return SIGHT_RADIUS + (this.grid.cells[position.y][position.x].campReserve !== undefined ? 1 : 0);
    }

    visit(position: Position) {
        const { width, height } = this.grid;
        const range = this.radius(position) + 2;
        const left = Math.max(0, position.x - range);
        const right = Math.min(width, position.x + range + 1);
        for (let y = Math.max(0, position.y - range); y <= Math.min(height - 1, position.y + range); y++) {
            this.seen.fill(1, y * width + left, y * width + right);
        }
    }

    sight(x: number, y: number, position: Position | null): Sight {
        if (!position) return 'clear';
        const distance = Math.max(Math.abs(x - position.x), Math.abs(y - position.y));
        const radius = this.radius(position);
        if (distance <= radius) return 'clear';
        if (distance === radius + 1) return 'dim';
        if (distance === radius + 2) return 'faint';
        const cell = this.grid.cells[y][x];
        // A flood or a tunnel may open a distant cell before we have walked there.
        const known = this.seen[y * this.grid.width + x] || cell.state !== CellState.Hidden || cell.magnetMarked;
        return known ? 'memory' : 'unknown';
    }
}
