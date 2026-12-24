import { CellState } from '../../types/game';
import type { Grid } from '../board/Grid';

/** Walking alone must connect every safe cell, even with no charges left. */
export function connected(grid: Grid): boolean {
    const { width, height, cells } = grid;
    const seen = new Uint8Array(width * height);
    const queue: number[] = [];
    let safe = 0;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (cells[y][x].mine) continue;
            if (safe === 0) {
                queue.push(y * width + x);
                seen[queue[0]] = 1;
            }
            safe++;
        }
    }
    for (let i = 0; i < queue.length; i++) {
        const key = queue[i];
        grid.forEachNeighbor(key % width, Math.floor(key / width), (x, y) => {
            const next = y * width + x;
            if (seen[next] || cells[y][x].mine) return;
            queue.push(next);
            seen[next] = 1;
        });
    }
    return safe > 0 && safe === queue.length;
}

function tryMine(grid: Grid, x: number, y: number) {
    const cell = grid.cells[y][x];
    cell.mine = true;
    if (connected(grid)) return true;
    cell.mine = false;
    return false;
}

export function placeNomadMines(grid: Grid, count: number, startX: number, startY: number) {
    const candidates = grid.collectCells((_, x, y) => Math.abs(x - startX) > 1 || Math.abs(y - startY) > 1);
    // Large boards can require hundreds of full searches during incremental placement.
    // Try a bounded number of whole boards first, preserving the original small-board seeds.
    const attempts = count >= 100 ? 4 : 1;
    for (let i = 0; i < attempts; i++) {
        grid.shuffle(candidates);
        const sample = candidates.slice(0, count);
        for (const { x, y } of sample) grid.cells[y][x].mine = true;
        if (connected(grid)) return;
        for (const { x, y } of sample) grid.cells[y][x].mine = false;
    }
    while (count > 0) {
        const remaining = count;
        for (const { x, y } of candidates) {
            if (grid.cells[y][x].mine || !tryMine(grid, x, y)) continue;
            count--;
            if (count === 0) return;
        }
        if (count === remaining) throw new RangeError('No connected Nomad board for this mine count');
    }
}

export function addNomadMine(grid: Grid): boolean {
    const candidates = grid.collectCells(c =>
        c.state === CellState.Hidden && !c.mine && !c.tunnel && !c.shield && !c.magnet && !c.crystal);
    grid.shuffle(candidates);
    if (!candidates.some(({ x, y }) => tryMine(grid, x, y))) return false;
    grid.calculateNumbers();
    return true;
}
