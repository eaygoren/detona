import { describe, expect, it } from 'vitest';
import { NOMAD_PRESETS, PRESETS } from '../src/config/presets';
import { EventBus } from '../src/core/EventBus';
import { GameEngine } from '../src/game/GameEngine';
import { addNomadMine } from '../src/game/nomad/BoardValidator';
import { stepCost } from '../src/game/nomad/Wind';
import { CellState } from '../src/types/game';
import { tileFor } from '../src/ui/board/CellView';

const p = (x: number, y = 0) => ({ x, y });
function random(seed: number) {
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function track() {
    const engine = new GameEngine(NOMAD_PRESETS.medium, new EventBus(), () => 0.3);
    const board = engine.board;
    const mode = board.nomad!;
    board.status = 'playing';
    mode.position = p(0);
    const row = board.cells[0];
    for (const cell of row) cell.state = CellState.Revealed;
    const walk = (x: number) => engine.act('open', p(x));
    return { engine, board, mode, row, walk };
}

describe('Nomad feedback', () => {
    it('reports each capped pickup in route order, separately from the cost', () => {
        const { row, mode, walk } = track();
        mode.stamina = 48;
        row[1].crystal = row[2].crystal = true;
        expect(walk(3)?.energy).toEqual({
            before: 48, spent: 3, gain: 4, chord: [],
            pickups: [
                { ...p(1), kind: 'crystal', gain: 3, depleted: false },
                { ...p(2), kind: 'crystal', gain: 1, depleted: false },
            ],
        });
        expect(mode.stamina).toBe(49);
        expect(walk(0)?.energy).toBeUndefined();
        expect(walk(1)?.energy?.pickups).toEqual([]);
    });

    it('keeps the crystal at full stamina in the effects without inventing a gain', () => {
        const { mode, row, engine, walk } = track();
        mode.stamina = mode.capacity;
        row[1].crystal = row[2].crystal = true;
        expect(engine.act('teleport', p(1))?.energy).toMatchObject({
            spent: 0, gain: 0, pickups: [{ ...p(1), kind: 'crystal', gain: 0 }],
        });
        expect(walk(2)?.energy).toMatchObject({ spent: 1, gain: 1 });
        expect(mode.stamina).toBe(mode.capacity);
    });

    it('distinguishes ignition, the last camp refill and an empty camp', () => {
        const { engine, row, walk } = track();
        expect(engine.act('camp', p(0))?.energy).toMatchObject({ spent: 3, gain: 0, pickups: [] });
        row[0].campReserve = 2;
        walk(1);
        expect(walk(0)?.energy).toMatchObject({
            spent: 0, gain: 2, pickups: [{ ...p(0), kind: 'camp', gain: 2, depleted: true }],
        });
        walk(1);
        expect(walk(0)?.energy).toBeUndefined();
    });

    it.each(['open', 'chord'] as const)('uses only newly opened neighbors and actual Chord credit via %s', action => {
        const { engine, board, mode } = track();
        mode.position = p(1);
        mode.stamina = 49;
        board.cells[1][0].mine = board.cells[2][1].mine = true;
        board.cells[1][0].state = CellState.Flagged;
        board.calculateNumbers();
        expect(engine.act(action, p(1))?.energy).toEqual({
            before: 49, spent: 0, gain: 1, pickups: [], chord: [p(1, 1), p(2, 1)],
        });
        expect(engine.act(action, p(1))).toBeNull();
    });
});

describe('Energy Crystal', () => {
    for (const preset of Object.values(NOMAD_PRESETS)) {
        it('places the configured crystals safely in ' + preset.preset, () => {
            for (let seed = 0; seed < 50; seed++) {
                const engine = new GameEngine(preset, new EventBus(), random(seed));
                const start = p(seed % preset.cols, seed % preset.rows);
                engine.act('open', start);
                const { board } = engine;
                const crystals = board.collectCells(c => !!c.crystal);
                expect(crystals).toHaveLength(preset.expedition.crystals);
                expect(board.nomad!.supplies.collected).toBe(0);
                addNomadMine(board);
                for (const { x, y } of crystals) {
                    const cell = board.cells[y][x];
                    expect(Math.max(Math.abs(x - start.x), Math.abs(y - start.y))).toBeGreaterThan(1);
                    expect(!!(cell.mine || cell.tunnel || cell.shield || cell.magnet)).toBe(false);
                }
            }
        });
    }

    it('collects a direct reveal once and respects the stamina cap', () => {
        const { mode, board, engine } = track();
        board.cells[1][0].crystal = true;
        board.cells[2][0].mine = true;
        board.calculateNumbers();
        mode.stamina = 48;
        expect(engine.act('open', p(0, 1))).toMatchObject({ crystals: 1, recovered: 2 });
        expect(mode.stamina).toBe(50);
        expect(board.cells[1][0].crystal).toBeUndefined();
        engine.act('open', p(0));
        engine.act('open', p(0, 1));
        expect(mode.supplies.collected).toBe(1);
    });

    it('shows flood discoveries and collects on arrival only', () => {
        const { board, mode, engine } = track();
        const cell = board.cells[1][1];
        cell.crystal = true;
        expect(tileFor(cell, false)).toBe('hidden');
        expect(tileFor(cell, true)).toBe('crystal');
        board.floodFill(0, 1);
        expect(tileFor(cell, false)).toBe('crystal');
        expect(mode.stamina).toBe(25);
        expect(engine.act('teleport', p(1, 1))).toMatchObject({ recovered: 5 });
        expect(mode.stamina).toBe(30);
        expect(tileFor(cell, false)).not.toBe('crystal');
    });

    it('previews mid-walk recovery without consuming it or borrowing from a later step', () => {
        const { mode, row, walk } = track();
        mode.stamina = 1;
        row[2].crystal = true;
        expect(mode.planWalk(p(3))?.state).toBe('short');
        expect(walk(3)?.result).toBe('noStamina');
        expect(mode.stamina).toBe(1);
        row[1].crystal = true;
        const plan = mode.planWalk(p(3));
        expect(plan).toMatchObject({ state: 'ready', recovered: 10, route: { cost: 3 } });
        expect(mode.supplies.collected).toBe(0);
        expect(walk(3)).toMatchObject({ crystals: 2, recovered: 10 });
        expect(mode.stamina).toBe(8);
    });
});

describe('Campfire', () => {
    it('requires a legal current cell, a spare kit and enough energy to survive', () => {
        const { engine, row, mode } = track();
        expect(engine.act('camp', p(1))).toBeNull();
        mode.stamina = 3;
        expect(engine.act('camp', p(0))).toBeNull();
        mode.stamina = 4;
        row[0].tunnel = 1;
        expect(engine.act('camp', p(0))).toBeNull();
        row[0].tunnel = 0;
        expect(engine.act('camp', p(0))?.result).toBe('nomadCamp');
        expect(mode.stamina).toBe(1);
        expect(mode.supplies.camps).toBe(1);
        mode.stamina = 20;
        expect(engine.act('camp', p(0))).toBeNull();
        engine.act('teleport', p(1));
        engine.act('camp', p(1));
        engine.act('teleport', p(2));
        expect(engine.act('camp', p(2))).toBeNull();
        expect(mode.supplies.camps).toBe(0);
    });

    it('boosts sight only at camp and restores at most six across repeated returns', () => {
        const { engine, row, mode, walk } = track();
        const sight = () => mode.exploration.sight(0, 4, mode.position);
        expect(sight()).toBe('dim');
        engine.act('camp', p(0));
        expect(sight()).toBe('clear');
        expect(row[0].campReserve).toBe(6);
        for (const gain of [2, 2, 2, 0]) {
            walk(1);
            expect(sight()).toBe('dim');
            const before = mode.stamina;
            expect(mode.planWalk(p(0))).toMatchObject({ recovered: gain, route: { cost: 0 } });
            walk(0);
            expect(mode.stamina).toBe(before + gain);
        }
        expect(row[0].campReserve).toBe(0);
        expect(sight()).toBe('clear');
    });

    it('keeps unused reserve when energy is near the cap', () => {
        const { engine, row, mode } = track();
        engine.act('camp', p(0));
        engine.act('teleport', p(2));
        mode.stamina = 49;
        expect(engine.act('teleport', p(0))?.recovered).toBe(1);
        expect(row[0].campReserve).toBe(5);
    });
});

describe('Wind', () => {
    it('distinguishes tailwind, headwind, crosswind and diagonal travel', () => {
        expect(stepCost(1, 0, 'East')).toBe(0);
        expect(stepCost(0, 1, 'North')).toBe(2);
        expect(stepCost(1, 0, 'South')).toBe(1);
        expect(stepCost(-1, 1, 'West')).toBe(1);
        expect(stepCost(-1, 0, null)).toBe(1);
    });

    it('uses the cheaper route and leaves a retraceable trail after free wind steps', () => {
        const { mode, board, walk } = track();
        mode.wind.advance();
        expect(mode.wind.direction).toBe('East');
        expect(mode.planWalk(p(4))?.route).toMatchObject({ cost: 0, retraced: 0, costs: [0, 0, 0, 0] });
        walk(4);
        expect(mode.trail).toEqual([p(1), p(2), p(3)]);
        expect(mode.stamina).toBe(25);
        walk(1);
        expect(mode.trail).toEqual([]);
        expect(mode.stamina).toBe(25);
        mode.position = p(4);
        board.cells[1][3].state = CellState.Revealed;
        expect(mode.route(p(2))).toMatchObject({ steps: [p(3, 1), p(2)], costs: [1, 1], cost: 2 });
        walk(2);
        expect(mode.stamina).toBe(23);
    });

    it('changes on the eighth committed action and never during a multi-step walk', () => {
        const { mode, engine, walk } = track();
        mode.wind.advance();
        const initial = mode.wind.direction;
        expect(initial).toBe('East');
        engine.act('flag', p(0, 1));
        engine.act('flag', p(0, 1));
        expect(engine.act('teleport', p(0))).toBeNull();
        expect(mode.wind.remaining).toBe(8);
        for (let i = 1; i <= 7; i++) walk(i);
        expect(mode.wind.remaining).toBe(1);
        expect(mode.planWalk(p(15))?.route?.cost).toBe(0);
        expect(walk(15)?.windChanged).toBe(true);
        expect(mode.stamina).toBe(25);
        expect(mode.wind.direction).not.toBe(initial);
        expect(mode.wind.remaining).toBe(8);
    });

    it('uses the preset wind interval, leaves Easy calm and never enables expeditions in Classic', () => {
        for (const preset of Object.values(NOMAD_PRESETS)) {
            const { board } = new GameEngine(preset, new EventBus(), random(1));
            board.reveal(3, 3);
            expect(board.nomad?.wind.remaining).toBe(preset.expedition.windInterval);
        }
        for (const preset of Object.values(PRESETS)) {
            const engine = new GameEngine(preset, new EventBus(), random(1));
            engine.act('open', p(3, 3));
            expect(engine.act('camp', p(3, 3))).toBeNull();
            expect(engine.board.nomad).toBeNull();
            expect(engine.board.collectCells(c => !!c.crystal || c.campReserve !== undefined)).toEqual([]);
        }
    });
});
