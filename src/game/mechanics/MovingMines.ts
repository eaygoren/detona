import { CellState } from '../../types/game';
import type { Grid } from '../board/Grid';

export function moveMines(grid: Grid, count: number) {
    if (count === 0) return;

    // Classic flags belong to the square. They affect neither end of a move.
    const allMines = grid.collectCells(c =>
        c.mine && !c.distortion && !c.magnetMarked && c.state !== CellState.Revealed);

    if (allMines.length === 0) return;

    // Filter out isolated mines
    const eligible = allMines.filter(({ x, y }) => {
        let hasRevealedNeighbor = false;
        let allOnes = true;
        grid.forEachNeighbor(x, y, (nx, ny) => {
            const n = grid.cells[ny][nx];
            if (n.state === CellState.Revealed && !n.mine) {
                hasRevealedNeighbor = true;
                if (n.adjacentMines !== 1) allOnes = false;
            }
        });
        return !(hasRevealedNeighbor && allOnes);
    });

    if (eligible.length === 0) return;

    grid.shuffle(eligible);
    const toMove = eligible.slice(0, Math.min(count, eligible.length));

    const covered = grid.collectCells(c => !c.mine && c.state !== CellState.Revealed);
    const sparse = covered.filter(({ x, y }) => {
        let neighborMines = 0;
        grid.forEachNeighbor(x, y, (nx, ny) => {
            if (grid.cells[ny][nx].mine) neighborMines++;
        });
        return neighborMines < 3;
    });
    const candidates = sparse.length ? sparse : covered;
    if (candidates.length === 0) return;
    grid.shuffle(candidates);

    let ci = 0;
    for (let mi = 0; mi < toMove.length && ci < candidates.length; mi++) {
        const old = toMove[mi];
        const dest = candidates[ci++];
        grid.cells[old.y][old.x].mine = false;
        grid.cells[dest.y][dest.x].mine = true;
    }

    grid.calculateNumbers();
}
