import type { Position } from '../../types/game';
import type { Grid } from '../board/Grid';

/** Each two pairs cover all four quadrants. The next two use different links. */
export function placeTunnels(grid: Grid, count: number) {
    const midX = Math.floor(grid.width / 2);
    const midY = Math.floor(grid.height / 2);
    const quadrants: Position[][] = [[], [], [], []];
    for (let y = 0; y < grid.height; y++) {
        for (let x = 0; x < grid.width; x++) {
            const cell = grid.cells[y][x];
            if (cell.mine || cell.shield || cell.magnet) continue;
            quadrants[(y < midY ? 0 : 2) + (x < midX ? 0 : 1)].push({ x, y });
        }
    }
    for (const quadrant of quadrants) grid.shuffle(quadrant);
    grid.shuffle(quadrants);
    const [a, b, c, d] = quadrants;
    const links = [[a, b], [c, d], [a, c], [b, d]];
    for (let i = 0; i < count; i++) {
        const [first, second] = links[i % links.length];
        const entry = first.shift();
        const exit = second.shift();
        if (!entry || !exit) throw new RangeError('Not enough safe cells for Nomad tunnels');
        grid.cells[entry.y][entry.x].tunnel = i + 1;
        grid.cells[exit.y][exit.x].tunnel = i + 1;
        grid.tunnelPairs.push([entry, exit]);
    }
}
