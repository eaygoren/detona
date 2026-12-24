import { describe, expect, it } from 'vitest';
import { NOMAD_PRESETS } from '../src/config/presets';
import { desktopZoom, frameBoard, MAX_ZOOM, nextZoom, TILE_GAP } from '../src/ui/board/NomadFraming';

describe('Nomad desktop camera', () => {
    it('starts fitted and zooms only Hard and Nightmare on the first reveal', () => {
        for (const { preset } of Object.values(NOMAD_PRESETS)) {
            expect(desktopZoom(preset, false)).toBe(1);
        }
        expect(desktopZoom('small', true)).toBe(1);
        expect(desktopZoom('medium', true)).toBe(1);
        expect(desktopZoom('large', true)).toBe(1.4);
        expect(desktopZoom('massive', true)).toBe(2.2);
    });

    it('keeps explicit Fit and manual zoom choices across the first reveal', () => {
        for (const zoom of [1, 1.2, 2.6]) {
            expect(desktopZoom('massive', false, zoom)).toBe(zoom);
            expect(desktopZoom('massive', true, zoom)).toBe(zoom);
        }
    });

    for (const { cols, preset } of Object.values(NOMAD_PRESETS)) {
        const size = cols * 40;

        it(`fits ${preset} with equal margins even at the final tile`, () => {
            for (const viewport of [560, 700, 933.33]) {
                const frame = frameBoard({ x: size - 20, y: 20 }, size, viewport, 1);
                expect(frame.left).toBe(0);
                expect(frame.top).toBe(0);
                expect(viewport - size * frame.scale).toBeCloseTo(TILE_GAP * frame.scale);
            }
        });

        it(`keeps the ${preset} minimap and viewport aligned at every edge`, () => {
            for (const zoom of [1.2, 1.4, 1.6, 2.2, MAX_ZOOM]) {
                for (const x of [20, size / 2, size - 20]) {
                    const frame = frameBoard({ x, y: size - x }, size, 700, zoom);
                    const extent = (size + TILE_GAP) * frame.scale;
                    expect(frame.left).toBeCloseTo(-frame.x / extent);
                    expect(frame.top).toBeCloseTo(-frame.y / extent);
                    for (const offset of [frame.x, frame.y]) {
                        expect(offset).toBeLessThanOrEqual(0);
                        expect(offset + extent).toBeGreaterThanOrEqual(700 - 1e-6);
                    }
                    if (x === 20) {
                        expect(frame.left).toBe(0);
                        expect(frame.top + 1 / zoom).toBeCloseTo(1);
                    } else if (x === size / 2) {
                        expect(frame.left + .5 / zoom).toBeCloseTo(.5);
                    }
                }
            }
        });
    }

    it('steps by 0.2, caps zoom, and fits on demand', () => {
        expect(nextZoom(1, -120)).toBe(1.2);
        expect(nextZoom(1, 120)).toBe(1);
        expect(nextZoom(3.4, -1)).toBe(3.5);
        expect(nextZoom(2.6, 0)).toBe(1);
        expect(nextZoom(.61, 1, .58)).toBe(.58);
    });
});
