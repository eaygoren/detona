import { describe, expect, it } from 'vitest';
import { avatarPose, walkGrowMs } from '../src/effects/NomadAvatar';
import { LANDING, LANDING_MS, landingFrame } from '../src/effects/NomadLanding';
import { Grid } from '../src/game/board/Grid';
import { needsAvatarOffset } from '../src/ui/board/NomadOverlay';

describe('Nomad avatar poses', () => {
    it('reaches full size within the first step even on a one-step walk', () => {
        expect(walkGrowMs(100)).toBe(44);
        expect(walkGrowMs(200)).toBe(65);
        expect(walkGrowMs(600)).toBe(65);
    });

    it('walks centered and only makes room at a destination with a clue or persistent item', () => {
        const cell = new Grid(1, 1, Math.random).cells[0][0];
        expect(needsAvatarOffset()).toBe(false);
        expect(needsAvatarOffset(cell)).toBe(false);
        for (const item of [{ adjacentMines: 1 }, { mutated: true, adjacentSafe: 2 }, { tunnel: 1 },
            { campReserve: 6 }, { campReserve: 0 }, { shield: true }, { magnet: true }]) {
            expect(needsAvatarOffset({ ...cell, ...item })).toBe(true);
        }
    });

    it('drops onto the first cell without taking a step', () => {
        expect(landingFrame(0)).toMatchObject({ fall: 1, air: 1, opacity: .72 });
        expect(landingFrame(54).opacity).toBe(1);
        expect(landingFrame(84).fall).toBeCloseTo(.705);
        expect(avatarPose(84, LANDING)).toMatchObject({ stride: 0, lift: 0, gait: 0, sweep: .825 });
        expect(landingFrame(168)).toMatchObject({ fall: 0, air: 0, impact: 0 });
    });

    it('absorbs the first landing and rejoins the idle cycle at 320 ms', () => {
        expect(LANDING_MS).toBe(320);
        expect(avatarPose(206, LANDING).dip).toBeGreaterThan(0);
        expect(avatarPose(282, LANDING).dip).toBeLessThan(0);
        expect(landingFrame(320)).toMatchObject({ fall: 0, opacity: 1, air: 0, impact: 0, sweep: 0 });
        expect(avatarPose(320, LANDING)).toEqual(avatarPose(320));
    });

    it('breathes and blinks without lifting either foot at rest', () => {
        for (const t of [0, 550, 1250, 2200, 3600]) {
            expect(avatarPose(t)).toMatchObject({ flight: 0, stride: 0, lift: 0, sweep: 0, dip: 0 });
        }
        expect(avatarPose(550).breath).toBeCloseTo(1);
        expect(avatarPose(1650).breath).toBeCloseTo(-1);
        expect(avatarPose(1250).blink).toBe(1);
        expect(avatarPose(1350).blink).toBe(0);
    });

    it('alternates feet and leans into a four-cell walk before settling', () => {
        const walk = { kind: 'walk', start: 800, duration: 400 } as const;
        expect(avatarPose(850, walk).lift).toBeCloseTo(1);
        expect(avatarPose(950, walk).lift).toBeCloseTo(-1);
        expect(avatarPose(1000, walk)).toMatchObject({ flight: 0, pitch: 5.5, sweep: 1 });
        expect(avatarPose(1200, walk).gait).toBe(0);
        expect(avatarPose(1230, walk).dip).toBeGreaterThan(0);
        expect(avatarPose(1370, walk)).toEqual(avatarPose(1370));
    });

    it('lands at the end of a short or long route without adding steps', () => {
        for (const duration of [100, 600, 1640]) {
            const walk = { kind: 'walk', start: 0, duration } as const;
            expect(avatarPose(duration / 2, walk).gait).toBe(1);
            expect(avatarPose(duration, walk)).toMatchObject({ gait: 0, lift: 0, flight: 0 });
        }
    });

    it('hops once per reveal and returns to idle after landing', () => {
        const reveal = { kind: 'reveal', start: 400, duration: 200 } as const;
        expect(avatarPose(400, reveal).flight).toBe(0);
        expect(avatarPose(500, reveal)).toMatchObject({ flight: 1, gait: 0, stride: 0, dip: 0 });
        expect(avatarPose(600, reveal).flight).toBe(0);
        expect(avatarPose(630, reveal).dip).toBeGreaterThan(0);
        expect(avatarPose(770, reveal)).toEqual(avatarPose(770));
    });
});
