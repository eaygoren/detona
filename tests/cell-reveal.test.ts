import { describe, expect, it } from 'vitest';
import { isReveal, revealDelay } from '../src/ui/board/CellReveal';

describe('cell reveal animation', () => {
    it('starts at the target and staggers nearby cells before distant ones', () => {
        const delay = (index: number) => revealDelay(12, index, 5);
        expect(delay(12)).toBe(0);
        const neighbors = [6, 7, 8, 11, 13, 16, 17, 18].map(delay);
        expect(Math.min(...neighbors)).toBeGreaterThan(0);
        expect(Math.max(...neighbors)).toBeLessThan(delay(14));
        expect(delay(6)).not.toBe(delay(8));
        expect(delay(14)).toBeLessThan(delay(24));
    });

    it('uses board coordinates across row breaks and bounds even the largest reveal', () => {
        expect(revealDelay(4, 5, 5)).toBeGreaterThan(revealDelay(4, 9, 5));
        expect(revealDelay(0, 2499, 50)).toBeLessThanOrEqual(320);
    });

    it('animates newly exposed cells including supplies, portals and special clues', () => {
        for (const tile of ['normal0', 'normal8', 'fuzzy1', 'mutated6', 'confused', 'crystal', 'tunnel1', 'magnet', 'shield']) {
            expect(isReveal('hidden', tile)).toBe(true);
        }
        expect(isReveal('marked', 'normal1')).toBe(true);
    });

    it('ignores flagging, scans, clue updates and pickups on already open cells', () => {
        for (const [before, after] of [
            ['hidden', 'hidden'], ['hidden', 'flag'], ['flag', 'hidden'], ['hidden', 'marked'],
            ['normal1', 'normal2'], ['normal0', 'mutated8'], ['crystal', 'normal0'], ['normal0', 'campfire'],
        ]) expect(isReveal(before, after)).toBe(false);
    });
});
