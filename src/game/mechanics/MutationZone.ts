import { CellState, type Position } from '../../types/game';
import type { Grid } from '../board/Grid';

export const MUTATION_START = 15;
const GROWTH_INTERVAL = 5;
const MAX_RADIUS = 4;

export interface MutationZone extends Position {
    radius: number;
}

export function advanceMutation(grid: Grid, moves: number, zone: MutationZone | null) {
    if (moves < MUTATION_START || (moves - MUTATION_START) % GROWTH_INTERVAL !== 0) return zone;
    if (zone && zone.radius >= MAX_RADIUS) return zone;
    if (!zone) {
        const revealed = grid.collectCells(cell => cell.state === CellState.Revealed && !cell.mine);
        if (!revealed.length) return null;
        grid.shuffle(revealed);
        zone = { ...revealed[0], radius: 1 };
    } else {
        zone = { ...zone, radius: zone.radius + 1 };
    }
    const { x, y, radius } = zone;
    for (let row = Math.max(0, y - radius); row <= Math.min(grid.height - 1, y + radius); row++) {
        for (let col = Math.max(0, x - radius); col <= Math.min(grid.width - 1, x + radius); col++) {
            grid.cells[row][col].mutated = true;
        }
    }
    return zone;
}
