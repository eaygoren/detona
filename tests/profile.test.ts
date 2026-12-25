import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventBus } from '../src/core/EventBus';
import { AchievementService } from '../src/services/AchievementService';
import { StorageService } from '../src/services/StorageService';
import { ACHIEVEMENTS } from '../src/config/achievements';

const profile = vi.hoisted(() => new Map<string, unknown>());
vi.mock('../src/services/PlatformService', () => ({
    openProfile: async () => ({
        get: async (key: string) => structuredClone(profile.get(key)),
        set: async (key: string, value: unknown) => profile.set(key, structuredClone(value)),
        clear: async () => profile.clear(),
        save: async () => {},
    }),
    deleteProfile: async () => profile.clear(),
}));

async function load() {
    const events = new EventBus();
    const storage = new StorageService(events);
    await storage.init();
    const achievements = new AchievementService(events, storage);
    return { events, storage, achievements };
}

describe('player profiles', () => {
    beforeEach(() => profile.clear());

    it('fills missing fields in older saves without losing progress or mute settings', async () => {
        profile.set('soundEnabled', false);
        profile.set('stats', { presetWins: { small: 2 }, totalMinesHit: 99 });
        profile.set('achievements', { great_start: 123 });
        const { events, storage } = await load();
        const notify = vi.fn();
        events.on('achievementUnlocked', notify);
        events.emit('mineHit', undefined);
        events.emit('mineHit', undefined);
        events.emit('tunnelUsed', { distinct: 1, total: 2 });
        await storage.flush();
        expect(notify).toHaveBeenCalledOnce();
        const saved = (await load()).storage;
        expect(saved.getItem('stats')).toMatchObject({
            totalMinesHit: 101, totalTunnelsUsed: 1, totalInsightsUsed: 0,
            presetWins: { small: 2, medium: 0, large: 0, massive: 0 },
        });
        expect(saved.getItem('achievements')).toMatchObject({ great_start: 123, mine_collector: expect.any(Number) });
        expect(saved.getItem('soundEnabled')).toBe(false);
        expect(saved.getItem('effectsEnabled')).toBe(true);
    });

    it('excludes countdown wins from speed awards and starts each round with fresh flag counters', async () => {
        const { events, storage, achievements } = await load();
        const win = { preset: 'small', duration: 8, flagsPlaced: 0, incorrectFlags: 0, isNomad: false } as const;
        events.emit('gameStarted', 10);
        events.emit('flagPlaced', { isFlagging: true, isMine: true });
        events.emit('gameWon', { ...win, wonDuringDistortion: true });
        expect(achievements.isUnlocked('flag_master')).toBe(true);
        expect(achievements.isUnlocked('not_slow_anymore')).toBe(false);
        events.emit('gameStarted', 10);
        events.emit('gameWon', { ...win, wonDuringDistortion: false, isNomad: true });
        expect(achievements.isUnlocked('not_slow_anymore')).toBe(true);
        expect(achievements.isUnlocked('no_flag_hero')).toBe(true);
        expect(storage.getItem('stats')).toMatchObject({ distortionWins: 1, nomadCompletions: 1 });
        await storage.flush();
    });

    it('undoes the original Classic guess even after a mine moves under the flag', async () => {
        const { events, achievements } = await load();
        const win = { preset: 'small', duration: 100, flagsPlaced: 1, incorrectFlags: 0,
            isNomad: false, wonDuringDistortion: false } as const;
        events.emit('gameStarted', 10);
        events.emit('flagPlaced', { classicCell: 0, isFlagging: true, isMine: false });
        events.emit('flagPlaced', { classicCell: 1, isFlagging: true, isMine: true });
        events.emit('flagPlaced', { classicCell: 1, isFlagging: false, isMine: false });
        events.emit('gameWon', win);
        expect(achievements.isUnlocked('flag_master')).toBe(false);
        events.emit('gameStarted', 10);
        events.emit('flagPlaced', { classicCell: 0, isFlagging: true, isMine: false });
        events.emit('flagPlaced', { classicCell: 1, isFlagging: true, isMine: true });
        events.emit('flagPlaced', { classicCell: 0, isFlagging: false, isMine: true });
        events.emit('flagPlaced', { classicCell: 2, isFlagging: false, isMine: true });
        events.emit('gameWon', win);
        expect(achievements.isUnlocked('flag_master')).toBe(true);
        expect(achievements.isUnlocked('no_flag_hero')).toBe(false);
    });

    it('relocks a prerelease Prodigy until the final Nomad achievement and persists both once', async () => {
        const earned = Object.fromEntries(Object.keys(ACHIEVEMENTS).filter(id => id !== 'tailwind').map(id => [id, 123]));
        profile.set('achievements', earned);
        profile.set('soundEnabled', false);
        const { storage, events, achievements } = await load();
        expect(achievements.isUnlocked('prodigy')).toBe(false);
        expect(storage.getItem('achievements').first_win).toBe(123);
        expect(storage.getItem('soundEnabled')).toBe(false);
        await storage.flush();
        expect(profile.get('achievements')).not.toHaveProperty('prodigy');
        const notify = vi.fn();
        events.on('achievementUnlocked', notify);
        events.emit('nomadWalk', { downwindSteps: 5 });
        events.emit('nomadWalk', { downwindSteps: 6 });
        expect(notify.mock.calls.map(([item]) => item.id)).toEqual(['tailwind', 'prodigy']);
        await storage.flush();
        const saved = await load();
        expect(saved.achievements.isUnlocked('prodigy')).toBe(true);
        expect(Object.keys(saved.storage.getItem('achievements'))).toHaveLength(33);
        await saved.storage.resetUserData();
        expect(saved.achievements.isUnlocked('tailwind')).toBe(false);
        expect(saved.achievements.isUnlocked('prodigy')).toBe(false);
    });

    it('saves the effects preference independently and restores it on profile reset', async () => {
        const { storage, events } = await load();
        const effects = vi.fn();
        events.on('effectsChanged', effects);
        storage.setItem('effectsEnabled', false);
        await storage.flush();
        const saved = (await load()).storage;
        expect(saved.getItem('effectsEnabled')).toBe(false);
        expect(saved.getItem('soundEnabled')).toBe(true);
        await storage.resetUserData();
        expect(effects.mock.calls).toEqual([[false], [true]]);
        expect((await load()).storage.getItem('effectsEnabled')).toBe(true);
    });

    it('drains pending writes before reset and restores sound', async () => {
        const { storage, events } = await load();
        const sound = vi.fn();
        events.on('soundChanged', sound);
        storage.setItem('soundEnabled', false);
        events.emit('mineHit', undefined);
        await storage.resetUserData();
        expect(sound.mock.calls).toEqual([[false], [true]]);
        const saved = (await load()).storage;
        expect(saved.getItem('stats').totalMinesHit).toBe(0);
        expect(saved.getItem('achievements')).toEqual({});
        expect(saved.getItem('soundEnabled')).toBe(true);
    });
});
