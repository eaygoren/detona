import { describe, expect, it } from 'vitest';
import { devices, fitViewport, resolutions } from '../src/dev/viewports';

describe('development preview', () => {
    it('preserves the selected dimensions and scales down to fit both axes', () => {
        const stage = { width: 1024, height: 600 };
        for (const preset of [...resolutions, ...devices]) {
            const { width, height, scale } = fitViewport(preset, stage, false);
            expect([width, height]).toEqual([preset.width, preset.height]);
            expect(width * scale).toBeLessThanOrEqual(stage.width + 0.001);
            expect(height * scale).toBeLessThanOrEqual(stage.height + 0.001);
            expect(Math.max(width * scale / stage.width, height * scale / stage.height)).toBeCloseTo(1);
        }
    });

    it('rotates before fitting and leaves the original portrait preset intact', () => {
        const device = { width: 393, height: 852 };
        const stage = { width: 1000, height: 426 };
        expect(fitViewport(device, stage, true)).toEqual({ width: 852, height: 393, scale: 1 });
        expect(fitViewport(device, stage, false)).toEqual({ width: 393, height: 852, scale: 0.5 });
    });

    it('never magnifies a smaller viewport', () => {
        const hd = { width: 1280, height: 720 };
        expect(fitViewport(hd, { width: 3840, height: 2160 }, false)).toEqual({ ...hd, scale: 1 });
    });
});
