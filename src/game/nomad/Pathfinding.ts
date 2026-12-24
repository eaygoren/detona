import { CellState, type Position } from '../../types/game';
import type { Grid } from '../board/Grid';
import { stepCost, type Direction } from './Wind';

export interface Route {
    steps: Position[];
    costs: number[];
    retraced: number;
    cost: number;
}

interface Visit {
    point: Position;
    parent?: Visit;
    cost: number;
    distance: number;
    retraced: number;
}

function compare(a: Visit, b: Visit) {
    return a.cost - b.cost || a.distance - b.distance;
}

/** Keep the cheapest visit at the end. Insert before ties so the oldest one wins. */
function enqueue(frontier: Visit[], visit: Visit) {
    let low = 0;
    let high = frontier.length;
    while (low < high) {
        const mid = (low + high) >>> 1;
        if (compare(frontier[mid], visit) > 0) low = mid + 1;
        else high = mid;
    }
    frontier.splice(low, 0, visit);
}

function reconstruct(end: Visit): Route {
    const steps: Position[] = [];
    const costs: number[] = [];
    for (let visit = end; visit.parent; visit = visit.parent) {
        steps.push(visit.point);
        costs.push(visit.cost - visit.parent.cost);
    }
    return { steps: steps.reverse(), costs: costs.reverse(), retraced: end.retraced, cost: end.cost };
}

/** Multi-source Dijkstra. The reverse trail is a free prefix. Tailwind steps are
 * also free, but create trail history instead of consuming it. */
export function findRoute(grid: Grid, start: Position, trail: Position[], target: Position,
    wind: Direction | null = null): Route | null {
    const key = ({ x, y }: Position) => y * grid.width + x;
    const goal = key(target);
    if (key(start) === goal) return null;

    let seed: Visit = { point: start, cost: 0, distance: 0, retraced: 0 };
    const frontier = [seed];
    const best = new Map([[key(start), seed]]);
    for (let i = trail.length - 1; i >= 0; i--) {
        seed = { point: trail[i], parent: seed, cost: 0, distance: seed.distance + 1, retraced: seed.retraced + 1 };
        best.set(key(seed.point), seed);
        enqueue(frontier, seed);
    }

    while (frontier.length) {
        const current = frontier.pop()!;
        const id = key(current.point);
        if (best.get(id) !== current) continue;
        if (id === goal) return reconstruct(current);
        grid.forEachNeighbor(current.point.x, current.point.y, (x, y) => {
            const cell = grid.cells[y][x];
            if (cell.mine || cell.state !== CellState.Revealed) return;
            const next = y * grid.width + x;
            const previous = best.get(next);
            if (previous && previous.distance === previous.retraced) return;
            const cost = current.cost + stepCost(x - current.point.x, y - current.point.y, wind);
            const visit: Visit = { point: { x, y }, parent: current, cost,
                distance: current.distance + 1, retraced: current.retraced };
            if (previous && compare(visit, previous) >= 0) return;
            best.set(next, visit);
            enqueue(frontier, visit);
        });
    }
    return null;
}
