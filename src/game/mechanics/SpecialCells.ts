import { CellState } from '../../types/game';
import type { Grid } from '../board/Grid';

export function triggerDistortionMine(grid: Grid, x: number, y: number): 'distortion' {
    const cell = grid.cells[y][x];
    cell.mine = false;
    cell.distortion = false;
    cell.state = CellState.Revealed;

    for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || nx >= grid.width || ny < 0 || ny >= grid.height) continue;
            const neighbor = grid.cells[ny][nx];
            if (neighbor.state === CellState.Hidden && !neighbor.mine) {
                neighbor.confused = true;
            }
        }
    }

    grid.calculateNumbers();
    return 'distortion';
}

export function triggerMagneticPulse(grid: Grid, x: number, y: number) {
    const mines: { x: number; y: number }[] = [];
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || nx >= grid.width || ny < 0 || ny >= grid.height) continue;
            const c = grid.cells[ny][nx];
            if (c.mine && c.state === CellState.Hidden && !c.magnetMarked) {
                mines.push({ x: nx, y: ny });
            }
        }
    }
    if (mines.length > 0) {
        const pick = mines[Math.floor(grid.random() * mines.length)];
        grid.cells[pick.y][pick.x].magnetMarked = true;
    }
}

/** Classic Insight can place a mine under a player's flag. Nomad uses its own validator. */
export function addRandomMine(grid: Grid, excludeX: number, excludeY: number) {
    const candidates = grid.collectCells((c, x, y) =>
        !c.mine && c.state !== CellState.Revealed &&
        !(x === excludeX && y === excludeY));
    if (candidates.length === 0) return false;
    grid.shuffle(candidates);
    const target = candidates[0];
    grid.cells[target.y][target.x].mine = true;
    grid.calculateNumbers();
    return true;
}
