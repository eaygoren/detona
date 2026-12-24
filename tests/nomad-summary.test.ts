import { describe, expect, it } from 'vitest';
import { NOMAD_PRESETS, PRESETS } from '../src/config/presets';
import { EventBus } from '../src/core/EventBus';
import { GameEngine } from '../src/game/GameEngine';
import { CellState } from '../src/types/game';

const at = (x: number, y = 0) => ({ x, y });

function round(windInterval = 0) {
    let now = 0;
    const { small } = NOMAD_PRESETS;
    const game = new GameEngine({ ...small, mines: 1, expedition: { ...small.expedition, windInterval } },
        new EventBus(), () => .3, () => now);
    const { board } = game;
    const mode = board.nomad!;
    board.status = 'playing';
    board.cells[0][0].state = CellState.Revealed;
    board.cells[1][1].mine = true;
    board.calculateNumbers();
    mode.position = at(0);
    game.timer.start();
    now += 124_678;
    return { game, board, mode, open: (x: number, y = 0) => game.act('open', at(x, y)) };
}

describe('Nomad expedition summary', () => {
    it('counts downwind steps as free without including direct reveals', () => {
        const { board, mode, open } = round(8);
        mode.wind.advance();
        for (const cell of board.cells[0]) cell.state = CellState.Revealed;
        open(2);
        expect(open(1, 1)?.expedition).toMatchObject({ steps: 2, freeSteps: 2, spent: 0 });
    });

    it('uses the final safe area when an Insight mine completes the board', () => {
        const { board, game } = round();
        for (const row of board.cells) for (const cell of row) if (!cell.mine) cell.state = CellState.Revealed;
        board.cells[0][1].state = CellState.Hidden;
        const outcome = game.act('insight', at(1, 1));
        expect(outcome?.expedition).toMatchObject({ result: 'win', safe: 79, revealed: 79 });
    });

    it('captures safe progress and the fatal cell before a losing chord reveals the board', () => {
        const { board, game } = round();
        game.act('flag', at(1));
        const report = game.act('chord', at(0))!.expedition!;
        expect(report).toMatchObject({ result: 'mine', seconds: 124, revealed: 2, safe: 80, mineIndex: 10,
            recovered: 0, remaining: 15 });
        expect(board.countRevealedCells()).toBe(81);
        expect(Object.isFrozen(report)).toBe(true);
        expect(game.act('open', at(0))).toBeNull();
    });

    it('counts the last paid walk once and ignores previews, rejected walks and teleports in place', () => {
        const { board, mode, open, game } = round();
        for (const cell of board.cells[0]) cell.state = CellState.Revealed;
        mode.stamina = 2;
        expect(mode.planWalk(at(2))?.state).toBe('last');
        expect(open(5)?.result).toBe('noStamina');
        expect(game.act('teleport', at(0))).toBeNull();
        expect(open(2)?.expedition).toMatchObject({ result: 'exhausted', steps: 2, spent: 2, freeSteps: 0,
            teleports: 0, revealed: 9, remaining: 0 });
    });

    it('includes the winning chord refund after the stamina cap', () => {
        const { board, mode, game } = round();
        for (const row of board.cells) for (const cell of row) if (!cell.mine) cell.state = CellState.Revealed;
        board.cells[0][1].state = board.cells[1][0].state = CellState.Hidden;
        mode.stamina = 29;
        game.act('flag', at(1, 1));
        expect(game.act('chord', at(0))?.expedition).toMatchObject({ result: 'win', revealed: 80,
            chordEnergy: 1, remaining: 30, recovered: 1 });
    });

    it('separates walking, retracing, warps, camp costs and capped recovery by source', () => {
        const { board, game, mode, open } = round();
        const row = board.cells[0];
        for (const cell of row) cell.state = CellState.Revealed;
        mode.stamina = 29;
        game.act('camp', at(0));
        open(1);
        open(0);
        row[2].crystal = true;
        game.act('teleport', at(2));
        row[1].tunnel = row[5].tunnel = 1;
        board.tunnelPairs.push([at(1), at(5)]);
        expect(open(1)?.result).toBe('nomadTunnel');
        expect(open(5)?.result).toBe('nomadTunnel');
        expect(open(1, 1)?.expedition).toMatchObject({ steps: 3, freeSteps: 1, spent: 5, remaining: 29,
            tunnels: 2, teleports: 1, camps: 1, crystals: 1, crystalEnergy: 3, campEnergy: 2, recovered: 5 });
    });

    it('retains direct pickups after shield use and counts the disarmed cell as safe', () => {
        const { board, open } = round();
        board.cells[0][1].shield = true;
        board.cells[1][2].mine = true;
        board.mineCount++;
        board.calculateNumbers();
        expect(open(1)?.result).toBe('shield');
        expect(open(1, 1)?.result).toBe('shielded');
        expect(board.collectedShields).toBe(0);
        expect(open(2, 1)?.expedition).toMatchObject({ shields: 1, safe: 80, revealed: 3 });
        expect(round().open(1, 1)?.expedition?.shields).toBe(0);
    });

    it('leaves Classic outcomes alone', () => {
        const game = new GameEngine(PRESETS.small, new EventBus());
        game.board.status = 'playing';
        game.board.cells[0][0].mine = true;
        const loss = game.act('open', at(0));
        expect(loss?.result).toBe('mine');
        expect(loss).not.toHaveProperty('expedition');
    });
});
