import { describe, expect, it } from 'vitest';
import { stillFrame } from '../src/ui/splash/BlackHoleField';
import { starDrift } from '../src/ui/splash/StarLayer';

describe('Black Hope star motion', () => {
    const rate = stillFrame / 6500;
    const position = (ms: number) => starDrift((ms - 1900) * rate, 800 * rate);
    const speed = (ms: number) => (position(ms + 1) - position(ms - 1)) / (2 * rate);

    it('moves during the fade and accelerates through the start of the logo animation', () => {
        expect(speed(300)).toBeCloseTo(0.12, 5);
        expect(speed(1100)).toBeCloseTo(0.12, 5);
        expect(speed(1600)).toBeCloseTo(0.32);
        expect(speed(1900)).toBeCloseTo(0.56, 5);
        expect(speed(2700)).toBeCloseTo(1, 5);
    });

    it('has no speed jump at either end of the ramp and rejoins the original path', () => {
        for (const ms of [1100, 2700]) {
            expect(speed(ms - 1)).toBeCloseTo(speed(ms + 1), 5);
        }
        for (const ms of [2700, 3500, 4900]) {
            expect(position(ms)).toBeCloseTo((ms - 1900) * rate, 10);
        }
    });
});
