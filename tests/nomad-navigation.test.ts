import { describe, expect, it } from 'vitest';
import { NOMAD_PRESETS } from '../src/config/presets';
import { EventBus } from '../src/core/EventBus';
import { GameEngine } from '../src/game/GameEngine';
import { CellState } from '../src/types/game';
import { mapTarget } from '../src/ui/board/Minimap';

const at = (x: number, y = 0) => ({ x, y });

function expedition() {
    const engine = new GameEngine(NOMAD_PRESETS.medium, new EventBus());
    const board = engine.board;
    board.status = 'playing';
    const mode = board.nomad!;
    mode.position = at(0);
    for (const cell of board.cells[0]) cell.state = CellState.Revealed;
    return { engine, board, mode, exploration: mode.exploration };
}

describe('Nomad sight and map memory', () => {
    it('uses square visibility rings without exposing distant hidden content', () => {
        const { mode, board, exploration } = expedition();
        board.cells[7][7].mine = true;
        expect(exploration.sight(7, 7, null)).toBe('clear');
        expect(exploration.sight(7, 7, mode.position)).toBe('unknown');
        expect(exploration.sight(3, 3, mode.position)).toBe('clear');
        expect(exploration.sight(4, 3, mode.position)).toBe('dim');
        expect(exploration.sight(4, 5, mode.position)).toBe('faint');
        expect(exploration.sight(6, 1, mode.position)).toBe('unknown');
        expect(exploration.sight(15, 0, mode.position)).toBe('memory');
    });

    it('records intermediate steps but never the space skipped by a warp', () => {
        const walk = expedition();
        const warp = expedition();
        walk.engine.act('open', at(15));
        warp.engine.act('teleport', at(15));
        expect(walk.exploration.sight(7, 3, walk.mode.position)).toBe('memory');
        expect(warp.exploration.sight(7, 3, warp.mode.position)).toBe('unknown');
        expect(warp.exploration.sight(1, 1, warp.mode.position)).toBe('memory');
        expect(warp.exploration.sight(15, 2, warp.mode.position)).toBe('clear');
        const reset = expedition();
        expect(reset.exploration.sight(15, 2, reset.mode.position)).toBe('unknown');
    });

    it('discovers the tunnel exit without surveying the intervening terrain', () => {
        const { engine, board, mode, exploration } = expedition();
        board.tunnelPairs.push([at(1), at(15)]);
        board.cells[0][1].tunnel = board.cells[0][15].tunnel = 1;
        expect(engine.act('open', at(1))?.result).toBe('nomadTunnel');
        expect(exploration.sight(15, 1, mode.position)).toBe('clear');
        expect(exploration.sight(7, 1, mode.position)).toBe('unknown');
        expect(exploration.sight(6, 1, mode.position)).toBe('memory');
    });
});

describe('Nomad route previews', () => {
    it('reports the same free prefix, paid steps and path as the actual walk', () => {
        const { engine, mode, board } = expedition();
        board.cells[1][1].state = CellState.Revealed;
        engine.act('open', at(4));
        const before = mode.stamina;
        const plan = mode.planWalk(at(0))!;
        expect(plan.state).toBe('ready');
        expect(plan.route?.retraced).toBe(3);
        expect(plan.route?.cost).toBe(1);
        expect(mode.position).toEqual(at(4));
        expect(mode.trail).toHaveLength(3);
        expect(mode.stamina).toBe(before);
        expect(engine.act('open', at(0))?.path).toEqual(plan.route?.steps);
        expect(mode.stamina).toBe(before - plan.route!.cost);
    });

    it('distinguishes last, insufficient and blocked routes without spending energy or exploring', () => {
        const { mode, board, exploration } = expedition();
        mode.stamina = 4;
        expect(mode.planWalk(at(0))).toBeNull();
        expect(mode.planWalk(at(1, 1))).toBeNull();
        expect(mode.planWalk(at(4))?.state).toBe('last');
        expect(mode.planWalk(at(15))?.state).toBe('short');
        board.cells[0][5].state = CellState.Hidden;
        expect(mode.planWalk(at(15))?.state).toBe('blocked');
        expect(mode.position).toEqual(at(0));
        expect(mode.stamina).toBe(4);
        expect(exploration.sight(15, 1, mode.position)).toBe('unknown');
    });

    it('allows a valid map selection without moving until a charge is committed', () => {
        const { mode } = expedition();
        expect(mode.canTeleport(at(0))).toBe(false);
        expect(mode.canTeleport(at(4, 4))).toBe(false);
        expect(mode.canTeleport(at(15))).toBe(true);
        expect(mode.charges).toBe(5);
        expect(mode.position).toEqual(at(0));
        mode.charges = 0;
        expect(mode.canTeleport(at(15))).toBe(false);
    });

    it('maps the same relative coordinates on either canvas and rejects its outside edges', () => {
        expect(mapTarget(0, 0, 9, 9)).toEqual(at(0));
        expect(mapTarget(0.999, 0.999, 9, 9)).toEqual(at(8, 8));
        expect(mapTarget(0.51, 0.3, 16, 16)).toEqual(at(8, 4));
        expect(mapTarget(1, 0, 16, 16)).toBeNull();
        expect(mapTarget(0, -0.1, 16, 16)).toBeNull();
    });
});
