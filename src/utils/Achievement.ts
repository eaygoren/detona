import { Broadcast } from './Broadcast';
import { Storage } from './Storage';
import { EVENTS } from '../shared/constants';
import { ACHIEVEMENTS } from '../shared/achievements';
import type { AchievementId } from '../shared/types';
import type {
    AchievementMeta,
    GameWonPayload,
    PlayerStats,
    PresetName,
} from '../shared/interfaces';

interface FlagPayload {
    isFlagging: boolean; // true: placed, false: removed
    isMine: boolean;
}

interface SessionState {
    flagsPlaced: number;
    incorrectFlags: number;
    totalMines: number;
}

const SPEED_THRESHOLDS: Record<PresetName, { id: AchievementId; seconds: number }> = {
    small:   { id: 'not_slow_anymore', seconds: 10 },
    medium:  { id: 'fast_and_furious', seconds: 60 },
    large:   { id: 'speed_demon',      seconds: 120 },
    massive: { id: 'was_that_human',   seconds: 300 },
};

const FIRST_WIN_PRESET: Record<PresetName, AchievementId> = {
    small:   'beginner_luck',
    medium:  'counting_i_think',
    large:   'detective',
    massive: 'detona_master',
};

export class Achievement {
    private static _instance: Achievement;
    private _broadcast: Broadcast;
    private _storage: Storage;
    private _session: SessionState | null = null;

    private constructor() {
        this._broadcast = Broadcast.getInstance();
        this._storage = Storage.getInstance();
    }

    public static getInstance(): Achievement {
        if (!Achievement._instance) {
            Achievement._instance = new Achievement();
        }
        return Achievement._instance;
    }

    /**
     * @description Subscribes to game events. Call once after Storage.init().
     */
    public init(): void {
        this._broadcast.on(EVENTS.GAME_STARTED, (totalMines: number) => this.onGameStarted(totalMines));
        this._broadcast.on(EVENTS.MINE_HIT, () => this.onMineHit());
        this._broadcast.on(EVENTS.DISTORTION_HIT, () => this.onDistortionHit());
        this._broadcast.on(EVENTS.DISTORTION_TIMEOUT, () => this.onDistortionTimeout());
        this._broadcast.on(EVENTS.MUTATION_CELLS_REVEALED, (count: number) => this.onMutationCellsRevealed(count));
        this._broadcast.on(EVENTS.SHIELD_USED, () => this.onShieldUsed());
        this._broadcast.on(EVENTS.MAGNET_USED, () => this.onMagnetUsed());
        this._broadcast.on(EVENTS.INSIGHT_USED, () => this.onInsightUsed());
        this._broadcast.on(EVENTS.TUNNEL_USED, () => this.onTunnelUsed());
        this._broadcast.on(EVENTS.FLAG_PLACED, (p: FlagPayload) => this.onFlag(p));
        this._broadcast.on(EVENTS.GAME_WON, (p: GameWonPayload) => this.onGameWon(p));
    }

    public isUnlocked(id: AchievementId): boolean {
        const map = this.getAchievementMap();
        return map[id] !== undefined;
    }

    public getMeta(id: AchievementId): AchievementMeta {
        return ACHIEVEMENTS[id];
    }

    /**
     * @description Marks achievement as unlocked, persists, and broadcasts.
     * No-op if already unlocked.
     */
    public unlock(id: AchievementId): void {
        const map = this.getAchievementMap();
        if (map[id] !== undefined) return;

        map[id] = Date.now();
        this._storage.setItem('achievements', map);
        this._broadcast.emit(EVENTS.ACHIEVEMENT_UNLOCKED, ACHIEVEMENTS[id]);

        this.checkProdigy();
    }

    // ── Event handlers ─────────────────────────────────────

    private onGameStarted(totalMines: number): void {
        this._session = { flagsPlaced: 0, incorrectFlags: 0, totalMines };
    }

    private onMineHit(): void {
        const stats = this.bumpStat('totalMinesHit', 1);
        this.unlock('great_start');
        if (stats.totalMinesHit >= 100) this.unlock('mine_collector');
    }

    private onDistortionHit(): void {
        this.unlock('whats_happening');
    }

    private onDistortionTimeout(): void {
        this.unlock('afk');
    }

    private onMutationCellsRevealed(count: number): void {
        if (count <= 0) return;
        const stats = this.bumpStat('totalMutationZoneCellsRevealed', count);
        if (stats.totalMutationZoneCellsRevealed >= 10) this.unlock('radioactive');
    }

    private onShieldUsed(): void {
        const stats = this.bumpStat('totalShieldsUsed', 1);
        if (stats.totalShieldsUsed >= 25) this.unlock('shield_wall');
    }

    private onMagnetUsed(): void {
        const stats = this.bumpStat('totalMagnetsUsed', 1);
        if (stats.totalMagnetsUsed >= 25) this.unlock('magneto');
    }

    private onInsightUsed(): void {
        const stats = this.bumpStat('totalInsightsUsed', 1);
        if (stats.totalInsightsUsed >= 25) this.unlock('sixth_sense');
    }

    private onTunnelUsed(): void {
        const stats = this.bumpStat('totalTunnelsUsed', 1);
        if (stats.totalTunnelsUsed >= 25) this.unlock('tunnel_vision');
    }

    private onFlag(p: FlagPayload): void {
        if (!this._session) return;
        if (p.isFlagging) {
            this._session.flagsPlaced++;
            if (!p.isMine) this._session.incorrectFlags++;
            if (this._session.flagsPlaced > this._session.totalMines) {
                this.unlock('flag_abuser');
            }
        } else {
            this._session.flagsPlaced = Math.max(0, this._session.flagsPlaced - 1);
            if (!p.isMine) this._session.incorrectFlags = Math.max(0, this._session.incorrectFlags - 1);
        }
    }

    private onGameWon(p: GameWonPayload): void {
        // first_win
        this.unlock('first_win');

        // preset-based first win + speed
        const stats = this.getStats();
        stats.presetWins[p.preset]++;
        if (p.isNomad) stats.nomadCompletions++;
        if (p.wonDuringDistortion) stats.distortionWins++;
        this._storage.setItem('stats', stats);

        if (stats.presetWins[p.preset] === 1) this.unlock(FIRST_WIN_PRESET[p.preset]);

        // Speed achievements: NOT eligible during distortion countdown (timer is
        // compressed to ~30s, would auto-trigger).
        if (!p.wonDuringDistortion) {
            const speed = SPEED_THRESHOLDS[p.preset];
            if (p.duration < speed.seconds) this.unlock(speed.id);
        }

        // flag-based (use session if available, else fall back to payload)
        const flagsPlaced = this._session?.flagsPlaced ?? p.flagsPlaced;
        const incorrectFlags = this._session?.incorrectFlags ?? p.incorrectFlags;
        if (flagsPlaced === 0) this.unlock('no_flag_hero');
        else if (incorrectFlags === 0) this.unlock('flag_master');

        if (p.wonDuringDistortion && stats.distortionWins >= 25) this.unlock('survivor');
        if (p.isNomad && stats.nomadCompletions >= 25) this.unlock('wandering_victor');

        this._session = null;
    }

    // ── Helpers ────────────────────────────────────────────

    private checkProdigy(): void {
        const map = this.getAchievementMap();
        const allIds = Object.keys(ACHIEVEMENTS) as AchievementId[];
        const remaining = allIds.filter(id => id !== 'prodigy' && map[id] === undefined);
        if (remaining.length === 0) this.unlock('prodigy');
    }

    private getAchievementMap(): Partial<Record<AchievementId, number>> {
        return this._storage.getItem('achievements') ?? {};
    }

    private getStats(): PlayerStats {
        return this._storage.getItem('stats');
    }

    private bumpStat<K extends keyof PlayerStats>(key: K, delta: number): PlayerStats {
        const stats = this.getStats();
        (stats[key] as number) = (stats[key] as number) + delta;
        this._storage.setItem('stats', stats);
        return stats;
    }
}
