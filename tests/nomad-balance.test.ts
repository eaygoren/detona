import { describe, it, expect } from 'vitest';
import { NOMAD_PRESETS } from '../src/config/presets';
import { connected } from '../src/game/nomad/BoardValidator';
import { CAMP_COST, CAMP_RESERVE } from '../src/game/nomad/Supplies';
import { CellState } from '../src/types/game';
import { simulate, startRound } from './balance/expedition';

const full = import.meta.env.MODE === 'balance';
const samples = full ? 10_000 : 8;
const runs = full ? 100 : 1;
const seedAt = (index: number) => Math.imul(index + 1, 0x9e3779b1) >>> 0;
const round = (value: number) => +value.toFixed(3);

function timings(values: number[]) {
    values.sort((a, b) => a - b);
    return [0.5, 0.95, 0.99].map(p => round(values[Math.ceil(values.length * p) - 1]));
}

for (const config of Object.values(NOMAD_PRESETS)) {
    describe('Nomad balance · ' + config.preset, () => {
        it('checks placements, walkable terrain, camps and long routes', () => {
            const generation: number[] = [];
            const routes: number[] = [];
            let span = 0, visible = 0, camps = 0;
            const quadrants = [0, 0, 0, 0];
            const side = config.cols;
            const mid = Math.floor(side / 2);
            for (let i = 0; i < samples; i++) {
                const seed = seedAt(i);
                const start = performance.now();
                const game = startRound(config, seed);
                generation.push(performance.now() - start);
                const { board } = game;
                const mode = board.nomad!;
                const origin = mode.position!;
                const check = (condition: boolean, rule: string) => {
                    if (!condition) throw new Error(config.preset + ' seed ' + seed + ' failed ' + rule);
                };
                check(connected(board), 'connectivity');
                check(board.cells[origin.y][origin.x].adjacentMines === 0, 'opening');
                check(board.tunnelPairs.length === config.tunnels, 'tunnel count');
                board.tunnelPairs.forEach(([a, b], index) => {
                    check(board.cells[a.y][a.x].tunnel === index + 1 && board.cells[b.y][b.x].tunnel === index + 1,
                        'tunnel endpoints');
                    const distance = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
                    check(distance > 0, 'distinct endpoints');
                    span += distance;
                });
                let mines = 0, shields = 0, magnets = 0, crystals = 0, portals = 0, fuzzy = 0;
                for (let y = 0; y < side; y++) {
                    for (let x = 0; x < side; x++) {
                        const c = board.cells[y][x];
                        check(+c.mine + +c.shield + +c.magnet + Number(!!c.tunnel) + Number(!!c.crystal) <= 1, 'overlap');
                        if (c.mine) mines++;
                        if (c.shield) shields++;
                        if (c.magnet) magnets++;
                        if (c.tunnel) portals++;
                        if (c.fuzzy) fuzzy++;
                        if (c.crystal) {
                            crystals++;
                            if (c.state === CellState.Revealed) visible++;
                            quadrants[(y < mid ? 0 : 2) + (x < mid ? 0 : 1)]++;
                        }
                    }
                }
                check(mines === config.mines && shields === config.shields && magnets === config.magnets &&
                    crystals === config.expedition.crystals && portals === config.tunnels * 2 &&
                    fuzzy === config.fuzzyZoneSize ** 2, 'inventory');
                if (mode.canCamp) {
                    check(game.act('camp', origin)?.result === 'nomadCamp' &&
                        board.cells[origin.y][origin.x].campReserve === CAMP_RESERVE &&
                        mode.stamina === config.stamina - CAMP_COST && !mode.canCamp, 'camp placement');
                    camps++;
                }
                // For timing only, expose all safe cells on a subset of boards.
                if (i % 10 === 0) {
                    const safe = board.collectCells(c => !c.mine);
                    for (const p of safe) board.cells[p.y][p.x].state = CellState.Revealed;
                    const target = origin.y < mid ? safe[safe.length - 1] : safe[0];
                    const t = performance.now();
                    const route = mode.route(target);
                    routes.push(performance.now() - t);
                    check(!!route, 'long route');
                }
            }
            if (full) console.log({ samples, quadrants, visible: round(visible / samples), camps,
                meanTunnelSpan: round(span / (samples * config.tunnels)), generationMs: timings(generation), routeMs: timings(routes) });
        }, 180_000);

        for (const chords of [false, true]) {
            it('balances stamina ' + (chords ? 'with' : 'without') + ' chords', () => {
                const outcomes = Array.from({ length: runs }, (_, i) => simulate(startRound(config, seedAt(i)), chords));
                const mean = (key: Exclude<keyof typeof outcomes[number], 'won'>) =>
                    round(outcomes.reduce((sum, result) => sum + result[key], 0) / runs);
                for (const result of outcomes) {
                    expect(result.remaining).toBe(config.stamina - result.spent + result.recovered + result.refunded);
                }
                if (chords) expect(outcomes.some(result => result.won)).toBe(true);
                if (full) console.log({ runs, chords, wins: outcomes.filter(r => r.won).length,
                    spent: mean('spent'), crystals: mean('recovered'), refunds: mean('refunded'), remaining: mean('remaining'),
                    walks: mean('walks'), teleports: mean('teleports') });
            }, 180_000);
        }
    });
}
