import { Grid } from '../../../../game/board/Grid';
import { advanceMutation, MUTATION_START } from '../../../../game/mechanics/MutationZone';
import { CAMP_RESERVE } from '../../../../game/nomad/Supplies';
import { CellState } from '../../../../types/game';
import { tileFor } from '../../../board/CellView';

// # covered, . open, * hidden mine, F flagged mine, f empty flag, M pinned mine.
const symbols: Record<string, string> = {
    '#': 'hidden', '*': 'hidden', F: 'flag', f: 'flag', M: 'marked', D: 'distortion',
    '?': 'confused', U: 'magnet', S: 'shield', C: 'crystal', K: 'campfire', T: 'tunnel1',
};

function excerpt(rows: string[]) {
    const grid = new Grid(rows[0].length, rows.length, Math.random);
    rows.forEach((row, y) => [...row].forEach((key, x) => {
        grid.cells[y][x].mine = '*FMD'.includes(key);
    }));
    grid.calculateNumbers();
    return grid;
}

function tilesFor(grid: Grid, rows: string[]) {
    return rows.map((row, y) => [...row].map((key, x) => {
        if (key !== '.' && key !== '+' && key !== '-') return symbols[key];
        const cell = grid.cells[y][x];
        cell.state = CellState.Revealed;
        if (key !== '.') {
            cell.fuzzy = true;
            cell.fuzzyOffset = key === '+' ? 1 : -1;
        }
        return tileFor(cell, false);
    }));
}

export function field(...rows: string[]) {
    return tilesFor(excerpt(rows), rows);
}

/** Only the terrain needed by pathfinding, sight and the map. No game session. */
export function terrain(tiles: readonly (readonly string[])[]) {
    const grid = new Grid(tiles[0].length, tiles.length, Math.random);
    const portals = [];
    for (const [y, row] of tiles.entries()) {
        for (const [x, tile] of row.entries()) {
            const cell = grid.cells[y][x];
            if (tile === 'hidden') continue;
            cell.state = tile === 'flag' ? CellState.Flagged : CellState.Revealed;
            if (tile === 'crystal') cell.crystal = true;
            if (tile === 'campfire') cell.campReserve = CAMP_RESERVE;
            if (tile === 'tunnel1') {
                cell.tunnel = 1;
                portals.push({ x, y });
            }
        }
    }
    if (portals.length === 2) grid.tunnelPairs.push([portals[0], portals[1]]);
    return grid;
}

export function mutationField(center: number, rows: string[]) {
    const grid = excerpt(rows);
    // Supply a single eligible origin before drawing the other clues. The game defines the radius.
    grid.cells[Math.floor(center / grid.width)][center % grid.width].state = CellState.Revealed;
    const zone = advanceMutation(grid, MUTATION_START, null);
    if (!zone) throw new Error('A mutation example needs a safe center');
    const neighbors: number[] = [];
    grid.forEachNeighbor(zone.x, zone.y, (x, y) => neighbors.push(y * grid.width + x));
    const safe = grid.cells[zone.y][zone.x].adjacentSafe;
    return { tiles: tilesFor(grid, rows), zone, neighbors, safe };
}
