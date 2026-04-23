import { Store } from '@tauri-apps/plugin-store';
import { Broadcast } from './Broadcast';
import { EVENTS } from '../shared/constants';
import type { PlayerData, PlayerStats } from '../shared/interfaces';

const DEFAULT_STATS: PlayerStats = {
    totalMinesHit: 0,
    totalMutationZoneCellsRevealed: 0,
    totalInsightsUsed: 0,
    totalMagnetsUsed: 0,
    totalShieldsUsed: 0,
    totalTunnelsUsed: 0,
    distortionWins: 0,
    nomadCompletions: 0,
    presetWins: {
        small: 0,
        medium: 0,
        large: 0,
        massive: 0
    },
};

const DEFAULTS: Record<keyof PlayerData, any> = {
    soundEnabled: true,
    achievements: {},
    stats: DEFAULT_STATS,
};

const createDefaultStats = (): PlayerStats => ({
    totalMinesHit: 0,
    totalMutationZoneCellsRevealed: 0,
    totalInsightsUsed: 0,
    totalMagnetsUsed: 0,
    totalShieldsUsed: 0,
    totalTunnelsUsed: 0,
    distortionWins: 0,
    nomadCompletions: 0,
    presetWins: {
        small: 0,
        medium: 0,
        large: 0,
        massive: 0,
    },
});

const createDefaultPlayerData = (): PlayerData => ({
    soundEnabled: true,
    achievements: {},
    stats: createDefaultStats(),
});

export class Storage {
    private static _instance: Storage;
    private _storage: Map<string, any>;
    private _broadcast: Broadcast;
    private _store: Store | null = null;

    private constructor() {
        this._storage = new Map();
        this._broadcast = Broadcast.getInstance();
    }

    public static getInstance(): Storage {
        if (!Storage._instance) {
            Storage._instance = new Storage();
        }
        return Storage._instance;
    }

    /**
     * @description Loads data from disk, filling in missing values with defaults. Should be called once at the start of the game.
     */
    public async init(fileName = 'player-data.json'): Promise<void> {
        try {
            this._store = await Store.load(fileName);
        } catch {
            // If Tauri store fails to load (e.g., file doesn't exist), fall back to in-memory storage. Progress won't be saved, but game remains playable.
            this._store = null;
        }

        const defaults = createDefaultPlayerData();
        for (const key of Object.keys(DEFAULTS) as (keyof PlayerData)[]) {
            let value: any = defaults[key];
            if (this._store) {
                const persisted = await this._store.get(key);
                if (persisted !== undefined && persisted !== null) {
                    if (key === 'stats') {
                        value = {
                            ...DEFAULT_STATS,
                            ...persisted,
                            presetWins: {
                                ...DEFAULT_STATS.presetWins,
                                ...(persisted as Partial<PlayerStats>).presetWins,
                            },
                        };
                    } else {
                        value = persisted;
                    }
                }
            }
            this._storage.set(key, value);
        }
    }

    public async resetUserData(): Promise<void> {
        const defaults = createDefaultPlayerData();
        for (const key of Object.keys(DEFAULTS) as (keyof PlayerData)[]) {
            const oldValue = this._storage.get(key);
            const newValue = defaults[key];
            this._storage.set(key, newValue);

            if (this._store) {
                await this._store.set(key, newValue);
            }

            this.emitChange(key, newValue, oldValue);
        }

        if (this._store) {
            await this._store.save();
        }
    }

    public setItem(key: string, value: any): void {
        const oldValue = this._storage.get(key);
        this._storage.set(key, value);

        // Write to disk asynchronously, no need to wait
        if (this._store) {
            this._store.set(key, value).then(() => this._store!.save());
        }

        this.emitChange(key, value, oldValue);
    }

    private emitChange(key: string, newValue: any, oldValue: any): void {
        const changed = oldValue !== newValue;
        this._broadcast.emit(EVENTS.REGISTRY_ITEM_CHANGED, { key, newValue, oldValue, changed });
    }

    public getItem(key: string): any {
        return this._storage.get(key);
    }

    public hasItem(key: string): boolean {
        return this._storage.has(key);
    }

    public removeItem(key: string): void {
        this._storage.delete(key);
        if (this._store) {
            this._store.delete(key).then(() => this._store!.save());
        }
    }
}