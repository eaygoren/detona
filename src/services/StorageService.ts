import type { Store } from '@tauri-apps/plugin-store';
import type { EventBus } from '../core/EventBus';
import type { PlayerData, PlayerStats } from '../types/player';
import { deleteProfile, openProfile } from './PlatformService';
import { qualifiesForProdigy } from '../config/achievements';

function defaults(): PlayerData {
    return {
        soundEnabled: true,
        effectsEnabled: true,
        achievements: {},
        stats: {
            totalMinesHit: 0,
            totalMutationZoneCellsRevealed: 0,
            totalInsightsUsed: 0,
            totalMagnetsUsed: 0,
            totalShieldsUsed: 0,
            totalTunnelsUsed: 0,
            distortionWins: 0,
            nomadCompletions: 0,
            presetWins: { small: 0, medium: 0, large: 0, massive: 0 },
        },
    };
}

export class StorageService {
    private data = defaults();
    private store: Store | null = null;
    private pending = Promise.resolve();

    constructor(private readonly events: EventBus) {}

    async init() {
        try {
            const store = await openProfile();
            if (!store) return;
            const stats = await store.get<Partial<PlayerStats>>('stats');
            this.data = {
                soundEnabled: (await store.get<boolean>('soundEnabled')) ?? true,
                effectsEnabled: (await store.get<boolean>('effectsEnabled')) ?? true,
                achievements: (await store.get<PlayerData['achievements']>('achievements')) ?? {},
                stats: {
                    ...this.data.stats,
                    ...stats,
                    presetWins: { ...this.data.stats.presetWins, ...stats?.presetWins },
                },
            };
            this.store = store;
            // Prerelease profiles may have earned Prodigy against the smaller catalogue.
            const earned = this.data.achievements;
            if (earned.prodigy !== undefined && !qualifiesForProdigy(earned)) {
                delete earned.prodigy;
                this.setItem('achievements', earned);
            }
        } catch (error) {
            console.warn('Player profile unavailable. Using session storage.', error);
        }
    }

    getItem<K extends keyof PlayerData>(key: K): PlayerData[K] {
        return this.data[key];
    }

    setItem<K extends keyof PlayerData>(key: K, value: PlayerData[K]) {
        this.data[key] = value;
        if (key === 'soundEnabled') this.events.emit('soundChanged', this.data.soundEnabled);
        if (key === 'effectsEnabled') this.events.emit('effectsChanged', this.data.effectsEnabled);
        const store = this.store;
        if (!store) return;
        const snapshot = structuredClone(value);
        this.pending = this.pending.then(async () => {
            await store.set(key, snapshot);
            await store.save();
        }).catch(error => console.error('Could not save player data', error));
    }

    flush() {
        return this.pending;
    }

    async resetUserData() {
        await this.flush();
        const next = defaults();
        if (this.store) {
            await deleteProfile();
            await this.store.clear();
            for (const [key, value] of Object.entries(next)) await this.store.set(key, value);
            await this.store.save();
        }
        this.data = next;
        this.events.emit('soundChanged', true);
        this.events.emit('effectsChanged', true);
        this.events.emit('userDataDeleted', undefined);
    }
}
