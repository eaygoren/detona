import { describe, expect, it } from 'vitest';
import { avatarPose } from '../src/effects/NomadAvatar';
import { TELEPORT, TUNNEL, teleportFrame, tunnelFrame } from '../src/effects/WarpMotion';

describe('Nomad warp timing', () => {
    const anchor = { x: 12, y: -13 };
    const center = { x: 0, y: 0 };

    it('collapses Teleport at the source and restores the explorer at 300 ms', () => {
        expect(TELEPORT.duration).toBe(300);
        const resting = { opacity: 1, width: 1, height: 1, light: 0 };
        expect(teleportFrame(0)).toEqual(resting);
        expect(teleportFrame(80).width).toBeLessThan(.3);
        expect(teleportFrame(TELEPORT.cross)).toMatchObject({ opacity: 0, light: 1 });
        expect(teleportFrame(TELEPORT.cross - 1).opacity).toBeLessThan(.001);
        expect(teleportFrame(300)).toEqual(resting);
    });

    it('winds in opposite directions and disappears into the matching portal', () => {
        expect(TUNNEL).toEqual({ cross: 150, duration: 450 });
        const right = tunnelFrame(90, 1, anchor, center);
        const left = tunnelFrame(90, -1, anchor, center);
        expect(right.turn).toBeGreaterThan(0);
        expect(left.turn).toBe(-right.turn);
        for (const portal of [center, { x: -10.5, y: -10.5 }]) {
            const before = tunnelFrame(149.9, 1, anchor, portal);
            expect(before.x).toBeCloseTo(portal.x);
            expect(before.y).toBeCloseTo(portal.y);
            expect(before.opacity).toBeCloseTo(0, 4);
            expect(tunnelFrame(150, 1, anchor, portal)).toMatchObject({ ...portal, opacity: 0, ring: 0 });
        }
    });

    it('continues a short walk into the portal without snapping or delaying the crossing', () => {
        const entry = { x: 0, y: -3, scale: 37 / 24 };
        const portal = { x: -10.5, y: -10.5 };
        const frame = (ms: number) => tunnelFrame(ms, 1, anchor, portal, entry);
        expect(frame(0)).toMatchObject(entry);
        expect(frame(50).scale).toBeGreaterThan(tunnelFrame(50, 1, anchor, portal).scale);
        for (const ms of [100, 150, 450]) expect(frame(ms)).toEqual(tunnelFrame(ms, 1, anchor, portal));
    });

    it('jumps out of the tunnel, absorbs the landing and returns to idle at 450 ms', () => {
        const jump = tunnelFrame(254, 1, anchor, center);
        expect(jump.air).toBe(1);
        expect(jump.y).toBeLessThan(anchor.y);
        expect(avatarPose(254, undefined, jump)).toMatchObject({ flight: 1, gait: 0 });
        expect(avatarPose(380, undefined, tunnelFrame(380, 1, anchor, center)).dip).toBeGreaterThan(0);
        const landing = tunnelFrame(450, 1, anchor, center);
        expect(landing).toMatchObject({ ...anchor, scale: 1, opacity: 1, ring: 1, air: 0, spin: 0 });
        expect(avatarPose(450, undefined, landing)).toEqual(avatarPose(450));
    });
});
