import { describe, expect, it } from 'vitest';
import { NOMAD_PRESETS } from '../src/config/presets';
import { EventBus } from '../src/core/EventBus';
import { GameEngine } from '../src/game/GameEngine';
import { CellState } from '../src/types/game';
import { frameBoard, mobileZoom } from '../src/ui/board/NomadFraming';
import { projectStamina } from '../src/ui/components/StaminaMeter';

describe('Nomad mobile camera', () => {
    it('fits all boards initially and keeps roughly ten cells in view on mobile after a reveal', () => {
        for (const { preset } of Object.values(NOMAD_PRESETS)) {
            expect(mobileZoom(preset, false)).toBe(1);
            expect(mobileZoom(preset, true, 1)).toBe(1);
        }
        expect(mobileZoom('small', true)).toBe(1);
        expect(mobileZoom('medium', true)).toBe(1.6);
        expect(mobileZoom('large', true)).toBe(2.4);
        expect(mobileZoom('massive', true)).toBe(3.4);
    });

    it('respects manual zoom, including an explicit fit, on reveal and rotation', () => {
        expect(mobileZoom('medium', true, 1)).toBe(1);
        expect(mobileZoom('medium', false, 1.2)).toBe(1.2);
        expect(mobileZoom('medium', true, 1.2)).toBe(1.2);
        expect(mobileZoom('small', true, 2)).toBe(2);
    });

    it('keeps the visible area aligned with the map on fractional phone widths', () => {
        const zoom = mobileZoom('medium', true);
        const viewport = 351.546875;
        const frame = frameBoard({ x: 620, y: 20 }, 640, viewport, zoom);
        expect(frame.left + 1 / zoom).toBeCloseTo(1);
        expect(frame.top).toBe(0);
        expect(frame.x + viewport * zoom).toBeCloseTo(viewport);
    });

    it('keeps the map focused on the same cells when rotating a zoomed board', () => {
        const focus = { x: 420, y: 500 };
        const zoom = mobileZoom('medium', true, 2.2);
        const portrait = frameBoard(focus, 640, 360, zoom);
        for (const width of [278, 351.546875, 634]) {
            const landscape = frameBoard(focus, 640, width, zoom);
            expect(landscape.left).toBeCloseTo(portrait.left);
            expect(landscape.top).toBeCloseTo(portrait.top);
            expect(landscape.x / width).toBeCloseTo(portrait.x / 360);
            expect(landscape.y / width).toBeCloseTo(portrait.y / 360);
        }
    });
});

describe('Nomad route strip', () => {
    function route(stamina: number) {
        const engine = new GameEngine(NOMAD_PRESETS.medium, new EventBus());
        const board = engine.board;
        const mode = board.nomad!;
        mode.position = { x: 0, y: 0 };
        mode.stamina = stamina;
        for (const cell of board.cells[0]) cell.state = CellState.Revealed;
        board.cells[0][1].crystal = true;
        return mode;
    }

    it('matches the arrival balance including a capped crystal collected along the route', () => {
        const mode = route(49);
        const plan = mode.planWalk({ x: 3, y: 0 })!;
        const projection = projectStamina(mode.stamina, plan);
        expect(projection).toEqual({ paid: 46, remaining: 48 });
        expect(mode.stamina).toBe(49);
        mode.walk(plan.route!);
        expect(mode.stamina).toBe(projection.remaining);
    });

    it('does not count pickups from an unaffordable walk and clears the preview on cancel', () => {
        const mode = route(1);
        const plan = mode.planWalk({ x: 8, y: 0 })!;
        expect(plan.state).toBe('short');
        expect(projectStamina(mode.stamina, plan).remaining).toBe(0);
        expect(projectStamina(mode.stamina, null).remaining).toBe(1);
    });
});
