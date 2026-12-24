import { GameEngine } from '../../src/game/GameEngine';
import { EventBus } from '../../src/core/EventBus';
import { CellState, type GameConfig, type Position } from '../../src/types/game';
import type { Board } from '../../src/game/board/Board';

export function startRound(config: GameConfig, seed: number) {
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const game = new GameEngine(config, new EventBus(), random);
    game.act('open', { x: Math.floor(random() * config.cols), y: Math.floor(random() * config.rows) });
    return game;
}

function hiddenNeighbors(board: Board, point: Position) {
    const safe: Position[] = [];
    const mines: Position[] = [];
    board.forEachNeighbor(point.x, point.y, (x, y) => {
        const cell = board.cells[y][x];
        if (cell.state === CellState.Hidden) (cell.mine ? mines : safe).push({ x, y });
    });
    return { safe, mines };
}

// Search outward in rings, stopping as soon as a usable frontier is found.
function* frontier(board: Board, origin: Position) {
    for (let r = 1; r < Math.max(board.width, board.height); r++) {
        for (let y = origin.y - r; y <= origin.y + r; y++) {
            for (let x = origin.x - r; x <= origin.x + r; x++) {
                if (Math.max(Math.abs(x - origin.x), Math.abs(y - origin.y)) !== r) continue;
                if (board.cells[y]?.[x]?.state !== CellState.Revealed) continue;
                if (hiddenNeighbors(board, { x, y }).safe.length) yield { x, y };
            }
        }
    }
}

/** Knows mines to isolate travel costs. This is a policy comparison, not a human win-rate predictor. */
export function simulate(game: GameEngine, useChords: boolean) {
    const { board } = game;
    const mode = board.nomad!;
    let spent = 0;
    let refunded = 0;
    let walks = 0;
    const limit = board.width * board.height * 3;
    for (let turn = 0; turn < limit && !board.gameOver; turn++) {
        const here = mode.position!;
        const { safe, mines } = hiddenNeighbors(board, here);
        if (safe.length) {
            const cell = board.cells[here.y][here.x];
            if (useChords && (!cell.fuzzy || cell.mutated) && cell.adjacentMines) {
                for (const p of mines) game.act('flag', p);
                if (board.canChord(here.x, here.y)) {
                    const before = mode.stamina;
                    game.act('chord', here);
                    refunded += mode.stamina - before;
                    continue;
                }
            }
            game.act('open', safe[0]);
            continue;
        }
        let nearest: Position | undefined;
        let plan;
        for (const target of frontier(board, here)) {
            nearest ??= target;
            const candidate = mode.planWalk(target);
            if (candidate?.state === 'ready') {
                plan = candidate;
                break;
            }
        }
        if (mode.charges && nearest && (!plan || plan.route.cost >= 6)) {
            game.act('teleport', nearest);
        } else if (plan) {
            const before = mode.stamina;
            const move = game.act('open', plan.target);
            if (mode.stamina !== before - plan.route.cost + plan.recovered) throw new Error('Incorrect walk forecast');
            // Return for free when walking onto a tunnel carried us away from the frontier.
            if (move?.result === 'nomadTunnel') game.act('open', mode.position!);
            spent += plan.route.cost;
            walks++;
        } else {
            break;
        }
    }
    return { won: board.status === 'won', spent, refunded, walks, recovered: mode.supplies.restored,
        remaining: mode.stamina, teleports: board.config.teleports! - mode.charges };
}
