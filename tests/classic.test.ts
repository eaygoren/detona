import { describe, expect, it } from 'vitest';
import { PRESETS } from '../src/config/presets';
import { clampPan, zoomAt } from '../src/ui/board/ClassicZoom';
import { initialZoom, pinch, mobileAction } from '../src/ui/board/MobileInput';

describe('Classic', () => {
    it('uses square boards and 20% mine density on Hard', () => {
        for (const preset of Object.values(PRESETS)) expect(preset.cols).toBe(preset.rows);
        expect(PRESETS.large).toMatchObject({ cols: 25, rows: 25, mines: 125 });
    });

    it('keeps the cell under the cursor fixed while zooming', () => {
        const current = { scale: 1.5, x: -0.2, y: -0.1 };
        const next = zoomAt(current, -180, 0.64, 0.27);
        expect(next.scale).toBeGreaterThan(current.scale);
        expect((0.64 - next.x) / next.scale).toBeCloseTo((0.64 - current.x) / current.scale);
        expect((0.27 - next.y) / next.scale).toBeCloseTo((0.27 - current.y) / current.scale);
    });

    it('keeps the camera within the board at both zoom limits', () => {
        const panned = clampPan(2, -3, 1);
        expect(panned).toEqual({ scale: 2, x: -1, y: 0 });
        expect(zoomAt(panned, -2000, 0, 0).scale).toBe(4);
        expect(zoomAt(panned, 2000, 0, 0)).toEqual({ scale: 1, x: 0, y: 0 });
    });

    it('opens mobile boards centered at their preset zoom', () => {
        expect([9, 16, 25, 50].map(initialZoom)).toEqual([
            { scale: 1, x: 0, y: 0 }, { scale: 1, x: 0, y: 0 },
            { scale: 2, x: -0.5, y: -0.5 }, { scale: 5, x: -2, y: -2 },
        ]);
    });

    it('flags on hold and only chords on deliberate taps on revealed cells', () => {
        expect(mobileAction('open', false, false)).toBe('open');
        expect(mobileAction('open', false, true)).toBe('flag');
        expect(mobileAction('flag', true, false)).toBe('open');
        expect(mobileAction('open', true, true)).toBeNull();
        expect(mobileAction('insight', true, false)).toBeNull();
        expect(mobileAction('insight', false, false)).toBe('insight');
    });

    it('follows the moving midpoint of a pinch, including at the zoom limits', () => {
        const start = [{ x: 100, y: 100 }, { x: 200, y: 100 }];
        const end = [{ x: 100, y: 150 }, { x: 300, y: 150 }];
        const next = pinch(initialZoom(16), start, end, 400);
        expect(next).toEqual({ scale: 2, x: -0.25, y: -0.125 });
        expect(pinch(next, end, start, 400)).toEqual(initialZoom(16));
        expect(pinch(initialZoom(50), start, end, 400).scale).toBe(8);
        expect(pinch(initialZoom(16), end, start, 400)).toEqual(initialZoom(16));
    });
});
