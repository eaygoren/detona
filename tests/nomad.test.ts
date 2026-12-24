import { describe, expect, it } from 'vitest';
import { NOMAD_PRESETS, PRESETS } from '../src/config/presets';
import { EventBus } from '../src/core/EventBus';
import { GameEngine } from '../src/game/GameEngine';
import { Grid } from '../src/game/board/Grid';
import { addNomadMine, connected } from '../src/game/nomad/BoardValidator';
import { CellState } from '../src/types/game';

const point = (x: number, y = 0) => ({ x, y });
function seeded(seed: number) {
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function round() {
    const engine = new GameEngine({ ...NOMAD_PRESETS.small, mines: 1 }, new EventBus(), seeded(1));
    const board = engine.board;
    const mode = board.nomad!;
    board.status = 'playing';
    board.cells[1][1].mine = true;
    board.calculateNumbers();
    board.cells[0][0].state = CellState.Revealed;
    mode.position = point(0);
    const open = (x: number, y = 0) => engine.act('open', point(x, y));
    return { engine, board, mode, open };
}

describe('Nomad mine placement', () => {
    for (const config of Object.values(NOMAD_PRESETS)) {
        it('keeps ' + config.preset + ' connected before and after Insight', () => {
            for (const seed of [18, 20, 52, 75, 3657, 5146, ...Array.from({ length: 60 }, (_, i) => i)]) {
                const engine = new GameEngine(config, new EventBus(), seeded(seed));
                const board = engine.board;
                const start = point(seed % config.cols, Math.floor(seed / config.cols) % config.rows);
                engine.act('open', start);
                expect(connected(board)).toBe(true);
                expect(board.nomad!.trail).toEqual([]);
                expect(board.collectCells(c => c.mine)).toHaveLength(config.mines);
                expect(board.tunnelPairs).toHaveLength(config.tunnels);
                for (let i = 0; i < config.insights; i++) {
                    if (addNomadMine(board)) expect(connected(board)).toBe(true);
                    expect(board.collectCells(c => c.mine && !!(c.tunnel || c.shield || c.magnet))).toEqual([]);
                }
            }
        });
    }

    it('leaves the last bridge intact when no legal Insight placement exists', () => {
        const grid = new Grid(3, 1, seeded(42));
        grid.cells[0][0].state = CellState.Revealed;
        grid.cells[0][2].tunnel = 1;
        expect(addNomadMine(grid)).toBe(false);
        expect(grid.cells[0].some(c => c.mine)).toBe(false);
    });

    it('ends the round if Insight replaces the last safe target', () => {
        const { board, engine } = round();
        for (const row of board.cells) for (const cell of row) if (!cell.mine) cell.state = CellState.Revealed;
        board.cells[0][1].state = CellState.Hidden;
        expect(engine.act('insight', point(1, 1))?.result).toBe('win');
        expect(board.mineCount).toBe(2);
        expect(board.status).toBe('won');
    });
});

describe('Nomad travel', () => {
    for (const preset of [NOMAD_PRESETS.large, NOMAD_PRESETS.massive]) {
        it('uses every tunnel pair in ' + preset.preset + ' without consuming a teleport or stamina', () => {
            const engine = new GameEngine(preset, new EventBus(), seeded(13));
            engine.act('open', point(0));
            const { board } = engine;
            const mode = board.nomad!;
            for (const [a, b] of board.tunnelPairs) {
                board.floodFill(a.x, a.y);
                mode.position = a;
                expect(engine.act('open', a)?.result).toBe('nomadTunnel');
                expect(mode.position).toEqual(b);
                expect(engine.act('open', b)?.result).toBe('nomadTunnel');
                expect(mode.position).toEqual(a);
            }
            expect(mode.charges).toBe(preset.teleports);
            expect(mode.stamina).toBe(preset.stamina);
        });

        it('ends ' + preset.preset + ' on an unshielded mine and rejects later actions', () => {
            const engine = new GameEngine(preset, new EventBus(), seeded(13));
            engine.act('open', point(0));
            const { board } = engine;
            const edge = board.collectCells(c => c.state === CellState.Revealed && c.adjacentMines > 0)[0];
            expect(engine.act('teleport', edge)?.result).toBe('nomadTeleport');
            const mine = board.collectCells((c, x, y) => c.mine && board.nomad!.adjacent(x, y))[0];
            expect(engine.act('open', mine)?.result).toBe('mine');
            expect(board.status).toBe('lost');
            expect(engine.timer.running).toBe(false);
            expect(engine.act('teleport', point(0))).toBeNull();
        });
    }

    it('remembers three individual clicks, consumes the return path and charges for going forward again', () => {
        const { mode, board, open } = round();
        for (let x = 1; x <= 4; x++) {
            board.cells[0][x].state = CellState.Revealed;
            open(x);
        }
        expect(mode.trail).toEqual([point(1), point(2), point(3)]);
        expect(open(2)?.path).toEqual([point(3), point(2)]);
        expect(mode.stamina).toBe(11);
        expect(mode.trail).toEqual([point(1)]);
        open(3);
        expect(mode.stamina).toBe(10);
    });

    it('prefers a longer free retrace followed by one paid step and retains unused history', () => {
        const { mode, board, open } = round();
        for (const row of board.cells) for (const c of row) if (!c.mine) c.state = CellState.Revealed;
        mode.position = point(4);
        mode.trail = [point(2, 1), point(3, 1), point(4, 1)];
        const route = mode.route(point(2));
        expect(route?.cost).toBe(1);
        expect(route?.steps).toEqual([point(4, 1), point(3, 1), point(2)]);
        open(2);
        expect(mode.trail).toEqual([point(2, 1), point(3, 1)]);
        expect(mode.stamina).toBe(14);
    });

    it.each(['shield', 'magnet'] as const)('moves onto a directly collected %s for free', pickup => {
        const { board, open, mode } = round();
        board.cells[0][1][pickup] = true;
        expect(open(1)?.result).toBe(pickup);
        expect(mode.position).toEqual(point(1));
        expect(mode.trail).toEqual([point(0)]);
        expect(mode.stamina).toBe(15);
    });

    it('rejects teleporting in place and prevents travel to a mined tunnel exit', () => {
        const { mode, engine, board } = round();
        expect(engine.act('teleport', point(0))).toBeNull();
        expect(mode.charges).toBe(5);
        board.tunnelPairs.push([point(0), point(1, 1)]);
        board.cells[0][0].tunnel = board.cells[1][1].tunnel = 1;
        board.revealTunnelPartner(0, 0);
        expect(board.cells[1][1].state).toBe(CellState.Hidden);
        board.cells[1][1].state = CellState.Revealed;
        expect(mode.enterTunnel()).toBe(false);
        expect(mode.teleport(point(1, 1))).toBe(false);
        expect(mode.route(point(1, 1))).toBeNull();
    });

    it('distinguishes exhaustion from an unaffordable walk', () => {
        const { mode, board, open } = round();
        mode.stamina = 1;
        board.cells[0][1].state = board.cells[0][2].state = CellState.Revealed;
        expect(open(2)?.result).toBe('noStamina');
        expect(mode.position).toEqual(point(0));
        expect(open(1)?.result).toBe('exhausted');
        expect(board.status).toBe('lost');
    });
});

describe('Nomad chord boundaries', () => {
    it('does not chord across a gap or bypass movement through an explicit chord', () => {
        const { engine, board, open } = round();
        board.cells[8][8].state = CellState.Revealed;
        board.cells[7][7].mine = true;
        board.cells[7][7].state = CellState.Flagged;
        board.calculateNumbers();
        expect(open(8, 8)).toBeNull();
        expect(engine.act('chord', point(8, 8))).toBeNull();
        expect(board.chordReveal(8, 8)).toBe('already');
        expect(board.cells[8][7].state).toBe(CellState.Hidden);
    });

    it('can chord on a portal and ignores empty repeated chords', () => {
        const { engine, board, mode } = round();
        board.cells[0][0].tunnel = 1;
        engine.act('flag', point(1, 1));
        expect(engine.act('chord', point(0))?.result).toBe('safe');
        expect(mode.stamina).toBe(17);
        expect(engine.act('chord', point(0))).toBeNull();
        expect(board.moveCount).toBe(1);
    });

    it('never refunds the full-board reveal on death', () => {
        const { engine, board, open, mode } = round();
        engine.act('flag', point(1));
        expect(open(0)?.result).toBe('mine');
        expect(board.status).toBe('lost');
        expect(mode.stamina).toBe(15);
    });

    it('keeps Classic number clicks independent of Nomad actions', () => {
        const engine = new GameEngine(PRESETS.small, new EventBus(), seeded(1));
        const board = engine.board;
        board.status = 'playing';
        board.cells[0][0].state = CellState.Revealed;
        board.cells[1][1].mine = true;
        board.calculateNumbers();
        engine.act('flag', point(1, 1));
        expect(engine.act('chord', point(0))).toBeNull();
        expect(engine.act('open', point(0))?.result).toBe('safe');
        expect(board.nomad).toBeNull();
    });
});
