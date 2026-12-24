import { describe, expect, it, vi } from 'vitest';
import { PRESETS, NOMAD_PRESETS } from '../src/config/presets';
import { EventBus } from '../src/core/EventBus';
import { GameEngine } from '../src/game/GameEngine';
import { Board } from '../src/game/board/Board';
import { GameTimer } from '../src/game/GameTimer';
import { advanceMutation } from '../src/game/mechanics/MutationZone';
import { moveMines } from '../src/game/mechanics/MovingMines';
import { CellState } from '../src/types/game';
import { tileFor } from '../src/ui/board/CellView';

function seeded(seed: number) {
    return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

function round(nomad = false, now = () => 0) {
    const events = new EventBus();
    const config = nomad ? NOMAD_PRESETS.small : PRESETS.small;
    const engine = new GameEngine({ ...config, movingMines: 0, mines: 1 }, events, seeded(1), now);
    const board = engine.board;
    board.status = 'playing';
    board.cells[1][1].mine = true;
    board.calculateNumbers();
    if (board.nomad) board.nomad.position = { x: 0, y: 0 };
    return { board, events, engine };
}

describe('board generation', () => {
    for (const preset of [...Object.values(PRESETS), ...Object.values(NOMAD_PRESETS)]) {
        it(`protects the first click in ${'mode' in preset ? 'Nomad' : 'Classic'} ${preset.preset}`, () => {
            const board = new Board(preset, seeded(47));
            board.reveal(4, 4);
            expect(board.cells[4][4].adjacentMines).toBe(0);
            board.forEachNeighbor(4, 4, (x, y) => expect(board.cells[y][x].state).toBe(CellState.Revealed));
            expect(board.collectCells(c => c.mine)).toHaveLength(preset.mines);
            expect(board.collectCells(c => c.distortion)).toHaveLength(preset.distortionMines);
            expect(board.collectCells(c => c.magnet)).toHaveLength(preset.magnets);
            expect(board.collectCells(c => c.shield)).toHaveLength(preset.shields);
            expect(board.moveCount).toBe(0);
            expect(board.tunnelPairs).toHaveLength(board.config.tunnels ?? 0);
        });
    }

    it('leaves pinned and distortion mines in place even when flagged', () => {
        const board = new Board(PRESETS.medium, seeded(9));
        board.reveal(5, 5);
        const [a] = board.collectCells(c => c.distortion);
        const [b] = board.collectCells(c => c.mine && !c.distortion);
        board.toggleFlag(a.x, a.y);
        board.cells[b.y][b.x].magnetMarked = true;
        board.toggleFlag(b.x, b.y);
        const before = board.collectCells(c => c.mine);
        moveMines(board, 4);
        expect(board.collectCells(c => c.mine)).not.toEqual(before);
        expect(board.cells[a.y][a.x].mine && board.cells[b.y][b.x].mine).toBe(true);
        expect(board.collectCells(c => c.mine && c.distortion)).toHaveLength(2);
        expect(board.collectCells(c => c.mine)).toHaveLength(40);
    });
});

describe('Classic flags mark cells without constraining mines', () => {
    it('moves out of a flag, updates clues and leaves a stale flag eligible for a risky chord', () => {
        const board = new Board({ ...PRESETS.small, cols: 4, rows: 1, mines: 2 }, seeded(7));
        board.status = 'playing';
        const [source, clue, fixed, target] = board.cells[0];
        source.mine = fixed.mine = fixed.magnetMarked = true;
        board.calculateNumbers();
        board.toggleFlag(0, 0);
        expect(clue.adjacentMines).toBe(2);
        expect(board.reveal(1, 0)).toBe('safe');
        expect(source.mine).toBe(false);
        expect(target.mine).toBe(true);
        expect(tileFor(source, false)).toBe('flag');
        expect(tileFor(target, false)).toBe('hidden');
        expect(clue.adjacentMines).toBe(1);
        expect(board.canChord(1, 0)).toBe(true);
        expect(board.chordReveal(1, 0)).toBe('mine');
    });

    it('still moves when every square is flagged, including the crowded destination fallback', () => {
        const board = new Board({ ...PRESETS.small, cols: 3, rows: 3, mines: 8 }, seeded(2));
        board.cells.forEach((row, y) => row.forEach((cell, x) => {
            cell.mine = x !== 1 || y !== 1;
            cell.distortion = cell.mine && (x !== 0 || y !== 0);
            board.toggleFlag(x, y);
        }));
        moveMines(board, 1);
        expect(board.cells[0][0].mine).toBe(false);
        expect(board.cells[1][1].mine).toBe(true);
        expect(board.flagCount).toBe(9);
        expect(board.collectCells(c => c.mine)).toHaveLength(8);
    });

    it('adds the Insight mine under an existing flag and lets the auto-flagged mine move', () => {
        const board = new Board({ ...PRESETS.small, cols: 3, rows: 1, mines: 1 }, () => .99);
        board.status = 'playing';
        board.cells[0][0].mine = true;
        board.toggleFlag(1, 0);
        board.toggleFlag(2, 0);
        expect(board.insightReveal(0, 0)).toBe('insightMine');
        expect(board.mineCount).toBe(2);
        expect(board.flagCount).toBe(3);
        expect(board.cells[0][0].mine).toBe(true);
        expect(board.cells[0][1].mine).toBe(true);
        moveMines(board, 1);
        expect(board.cells[0][0].mine).toBe(false);
        expect(board.flagCount).toBe(3);
        expect(board.collectCells(c => c.mine)).toHaveLength(2);
    });

    it('finishes the round if Insight fills the last covered safe square under a flag', () => {
        const { board, engine, events } = round();
        const won = vi.fn();
        events.on('gameWon', won);
        for (const row of board.cells) for (const cell of row) {
            if (!cell.mine) cell.state = CellState.Revealed;
        }
        board.cells[2][2].state = CellState.Flagged;
        expect(engine.act('insight', { x: 1, y: 1 })).toMatchObject({ result: 'win', mineDelta: 1 });
        expect(board.cells[2][2]).toMatchObject({ mine: true, state: CellState.Flagged });
        expect(board.status).toBe('won');
        expect(won).toHaveBeenCalledOnce();
    });

    it('keeps flagged cells excluded from Nomad Insight', () => {
        const { board } = round(true);
        for (const row of board.cells) for (const cell of row) {
            if (!cell.mine) cell.state = CellState.Revealed;
        }
        board.cells[0][1].state = CellState.Flagged;
        expect(board.insightReveal(1, 1)).toBe('insightMine');
        expect(board.cells[0][1]).toMatchObject({ mine: false, state: CellState.Flagged });
        expect(board.mineCount).toBe(1);
        expect(board.status).toBe('playing');
    });
});

describe('turns', () => {
    it('protects the direct-click magnet rule in both modes', () => {
        for (const nomad of [true, false]) {
            const { board } = round(nomad);
            board.cells[1][0].magnet = true;
            expect(board.reveal(0, 1)).toBe('magnet');
            expect(board.collectedMagnets).toBe(1);
            expect(board.reveal(1, 0)).toBe('magnetPulse');
            expect(board.cells[1][1].magnetMarked).toBe(true);
            expect(board.magnetActive).toBe(false);
            const second = round(nomad).board;
            second.cells[3][3].magnet = true;
            second.floodFill(4, 4);
            expect(second.cells[3][3].state).toBe(CellState.Revealed);
            expect(second.collectedMagnets).toBe(0);
            expect(second.magnetActive).toBe(false);
        }
    });

    it('chords once for the whole neighborhood and skips indirect pickups', () => {
        const { board } = round();
        board.cells[0][0].state = CellState.Revealed;
        board.cells[0][1].magnet = true;
        expect(board.chordReveal(0, 0)).toBe('already');
        board.toggleFlag(1, 1);
        expect(board.chordReveal(0, 0)).toBe('safe');
        expect(board.moveCount).toBe(1);
        expect(board.collectedMagnets).toBe(0);
        expect(board.cells[1][0].state).toBe(CellState.Revealed);
    });

    it('reveals a safe cell through Insight without granting its magnet', () => {
        const { board, engine } = round();
        board.cells[0][1].magnet = true;
        expect(engine.act('insight', { x: 1, y: 0 })?.result).toBe('insightSafe');
        expect(board.cells[0][1].state).toBe(CellState.Revealed);
        expect(board.mineCount).toBe(2);
        expect(board.magnetActive).toBe(false);
        expect(board.collectedMagnets).toBe(0);
    });

    it('consumes a shield before a distortion hit', () => {
        const { board } = round();
        board.cells[1][0].shield = true;
        board.cells[1][1].distortion = true;
        expect(board.reveal(0, 1)).toBe('shield');
        expect(board.reveal(1, 1)).toBe('shielded');
        expect(board.triggeredDistortions).toBe(0);
        expect(board.mineCount).toBe(0);
        expect(board.cells[0][0].adjacentMines).toBe(0);
    });

    it('adds a mine for Insight and records only a successful use', () => {
        const { engine, board, events } = round(true);
        const used = vi.fn();
        events.on('insightUsed', used);
        expect(engine.act('insight', { x: 8, y: 8 })).toBeNull();
        expect(used).not.toHaveBeenCalled();
        expect(engine.act('insight', { x: 1, y: 1 })?.result).toBe('insightMine');
        expect(board.cells[1][1].state).toBe(CellState.Flagged);
        expect(board.mineCount).toBe(2);
        expect(board.insightCharges).toBe(0);
        expect(used).toHaveBeenCalledOnce();
    });

    it('prioritizes mutation over fuzzy numbers and grows from turn 15 to 30', () => {
        const { board } = round();
        const cell = board.cells[0][0];
        cell.state = CellState.Revealed;
        cell.fuzzy = true;
        cell.fuzzyOffset = 1;
        expect(tileFor(cell, false)).toBe('fuzzy2');
        let zone = advanceMutation(board, 14, null);
        expect(zone).toBeNull();
        for (let move = 15; move <= 35; move++) {
            zone = advanceMutation(board, move, zone);
            expect(zone?.radius).toBe(Math.min(4, 1 + Math.floor((move - 15) / 5)));
        }
        expect(tileFor(cell, false)).toBe('mutated2');
    });

    it('wins on the last safe reveal, emits once and stops accepting moves', () => {
        const { engine, events } = round();
        const win = vi.fn();
        events.on('gameWon', win);
        expect(engine.act('open', { x: 8, y: 8 })?.result).toBe('safe');
        expect(engine.act('open', { x: 1, y: 0 })?.result).toBe('safe');
        expect(engine.act('open', { x: 0, y: 1 })?.result).toBe('safe');
        expect(engine.act('open', { x: 0, y: 0 })?.result).toBe('win');
        expect(engine.act('open', { x: 1, y: 1 })).toBeNull();
        expect(win).toHaveBeenCalledOnce();
    });
});

describe('countdown', () => {
    it('ignores repeated Classic chords with no covered, unflagged neighbors', () => {
        const engine = new GameEngine({ ...PRESETS.medium, mines: 2 }, new EventBus(), seeded(1), () => 0);
        const { board, timer } = engine;
        board.status = 'playing';
        board.cells[1][1].mine = true;
        board.cells[8][8].mine = true; // Eligible to move if the click advances the turn.
        board.calculateNumbers();
        board.cells[0][0].state = board.cells[0][1].state = board.cells[1][0].state = CellState.Revealed;
        board.toggleFlag(1, 1);
        board.moveCount = 14;
        timer.start();
        timer.apply('distortion', false);

        for (let i = 0; i < 3; i++) expect(engine.act('open', { x: 0, y: 0 })).toBeNull();
        expect(board.canChord(0, 0)).toBe(false);
        expect(timer.seconds).toBe(30);
        expect(board.moveCount).toBe(14);
        expect(board.mutationZone).toBeNull();
        expect(board.collectCells(c => c.mine)).toEqual([{ x: 1, y: 1 }, { x: 8, y: 8 }]);
    });

    it('keeps the magnet pause when repeating a completed Classic chord', () => {
        let now = 0;
        const { engine, board } = round(false, () => now);
        const corner = { x: 0, y: 0 };
        board.cells[0][0].state = CellState.Revealed;
        board.toggleFlag(1, 1);
        engine.timer.start();
        engine.timer.apply('distortion', false);
        expect(engine.act('open', corner)?.result).toBe('safe');
        expect(engine.timer.seconds).toBe(33);
        board.cells[2][2].magnet = true;
        expect(engine.act('open', { x: 2, y: 2 })?.result).toBe('magnet');
        expect(engine.act('open', corner)).toBeNull();
        now += 5000;
        expect(engine.timer.seconds).toBe(33);
        expect(engine.act('open', { x: 2, y: 1 })?.result).toBe('magnetPulse');
        now += 1000;
        expect(engine.timer.seconds).toBe(32);
    });

    it('stops the timer after a fatal mine and starts the next round cleanly', () => {
        let now = 0;
        const { engine, board, events } = round(false, () => now);
        const timeout = vi.fn();
        events.on('distortionTimeout', timeout);
        board.cells[1][1].distortion = true;
        board.cells[2][2].mine = true;
        board.mineCount++;
        board.calculateNumbers();
        engine.act('open', { x: 1, y: 1 });
        now = 25000;
        expect(engine.act('open', { x: 2, y: 2 })?.result).toBe('mine');
        now = 60000;
        expect(engine.timer.seconds).toBe(5);
        expect(engine.tick()).toBeNull();
        expect(timeout).not.toHaveBeenCalled();
        const next = new GameEngine(PRESETS.small, events);
        expect(next.timer.countdown).toBe(false);
        expect(next.timer.seconds).toBe(0);
        expect(next.board.status).toBe('ready');
    });

    it('applies the bonuses, penalty and precise magnet pause', () => {
        let now = 0;
        const timer = new GameTimer(() => now);
        timer.start();
        timer.apply('distortion', false);
        now += 2000;
        timer.apply('safe', false);
        timer.apply('safe', true);
        timer.apply('shield', false);
        timer.apply('distortion', false);
        expect(timer.seconds).toBe(46);
        timer.apply('magnet', false);
        now += 60000;
        expect(timer.seconds).toBe(46);
        timer.resume();
        now += 3000;
        expect(timer.seconds).toBe(43);
    });

    it('confuses hidden neighbors and resolves timeout once before the next input', () => {
        let now = 0;
        const { engine, board, events } = round(false, () => now);
        const timeout = vi.fn();
        events.on('distortionTimeout', timeout);
        board.cells[1][1].distortion = true;
        expect(engine.act('open', { x: 1, y: 1 })?.result).toBe('distortion');
        expect(board.cells[3][3].confused).toBe(true);
        expect(board.cells[4][4].confused).toBe(false);
        now = 30000;
        expect(engine.act('open', { x: 2, y: 2 })?.result).toBe('timeout');
        expect(engine.tick()).toBeNull();
        expect(board.status).toBe('lost');
        expect(timeout).toHaveBeenCalledOnce();
    });
});

describe('Nomad', () => {
    it('refunds newly opened cells on a chord up to twice the starting stamina', () => {
        for (const stamina of [15, 29]) {
            const { board, engine } = round(true);
            board.nomad!.stamina = stamina;
            board.cells[0][0].state = CellState.Revealed;
            engine.act('flag', { x: 1, y: 1 });
            expect(engine.act('open', { x: 0, y: 0 })?.result).toBe('safe');
            expect(board.nomad!.stamina).toBe(Math.min(30, stamina + 2));
        }
    });

    it('walks a shortest path, retraces for free and clears the trail on teleport', () => {
        const { engine, board } = round(true);
        for (let x = 0; x <= 4; x++) board.cells[0][x].state = CellState.Revealed;
        expect(engine.act('open', { x: 4, y: 0 })?.path).toHaveLength(4);
        expect(board.nomad?.stamina).toBe(11);
        expect(board.nomad?.trail).toHaveLength(3);
        expect(engine.act('open', { x: 1, y: 0 })?.path).toHaveLength(3);
        expect(board.nomad?.stamina).toBe(11);
        expect(engine.act('teleport', { x: 7, y: 0 })).toBeNull();
        expect(engine.act('teleport', { x: 0, y: 0 })?.result).toBe('nomadTeleport');
        expect(board.nomad?.charges).toBe(4);
        expect(board.nomad?.trail).toEqual([]);
    });

    it('reveals a tunnel partner and permits a free return trip', () => {
        const { board, engine } = round(true);
        board.tunnelPairs.push([{ x: 1, y: 0 }, { x: 8, y: 8 }]);
        board.cells[0][1].tunnel = board.cells[8][8].tunnel = 1;
        board.cells[0][0].state = CellState.Revealed;
        board.floodFill(1, 0);
        expect(board.cells[8][8].state).toBe(CellState.Revealed);
        expect(engine.act('open', { x: 1, y: 0 })?.result).toBe('nomadTunnel');
        expect(board.nomad?.position).toEqual({ x: 8, y: 8 });
        expect(engine.act('open', { x: 8, y: 8 })?.result).toBe('nomadTunnel');
        expect(board.nomad?.stamina).toBe(14);
    });

    it('rejects unaffordable paths, then ends the round on the last paid step', () => {
        const { board, engine } = round(true);
        board.nomad!.stamina = 1;
        board.cells[0][1].state = board.cells[0][2].state = CellState.Revealed;
        expect(engine.act('open', { x: 2, y: 0 })?.result).toBe('noStamina');
        expect(board.gameOver).toBe(false);
        engine.act('open', { x: 1, y: 0 });
        expect(board.status).toBe('lost');
    });
});
