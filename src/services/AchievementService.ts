import type { EventBus, FlagPayload } from '../core/EventBus';
import type { StorageService } from './StorageService';
import { ACHIEVEMENTS, qualifiesForProdigy } from '../config/achievements';
import { NomadAchievementService } from './NomadAchievementService';
import type { PresetName } from '../types/game';
import type { AchievementId, GameWonPayload, PlayerStats } from '../types/player';

interface SessionState {
    flagsPlaced: number;
    incorrectFlags: number;
    totalMines: number;
    classicFlags: Map<number, boolean>;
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

export class AchievementService {
    private session: SessionState | null = null;

    constructor(private readonly events: EventBus, private readonly storage: StorageService) {
        this.events.on('gameStarted', (totalMines: number) => this.onGameStarted(totalMines));
        this.events.on('mineHit', () => this.onMineHit());
        this.events.on('distortionHit', () => this.onDistortionHit());
        this.events.on('distortionTimeout', () => this.onDistortionTimeout());
        this.events.on('mutationCellsRevealed', (count: number) => this.onMutationCellsRevealed(count));
        this.events.on('shieldUsed', () => this.onShieldUsed());
        this.events.on('magnetUsed', () => this.onMagnetUsed());
        this.events.on('insightUsed', () => this.onInsightUsed());
        this.events.on('flagPlaced', (p: FlagPayload) => this.onFlag(p));
        this.events.on('gameWon', (p: GameWonPayload) => this.onGameWon(p));
        new NomadAchievementService(events, id => this.unlock(id), key => this.bumpStat(key, 1)[key]);
        events.on('userDataDeleted', () => { this.session = null; });
    }

    public isUnlocked(id: AchievementId): boolean {
        const map = this.getAchievementMap();
        return map[id] !== undefined;
    }


    /**
     * @description Marks achievement as unlocked, persists, and broadcasts.
     * No-op if already unlocked.
     */
    public unlock(id: AchievementId): void {
        const map = this.getAchievementMap();
        if (map[id] !== undefined) return;

        map[id] = Date.now();
        this.storage.setItem('achievements', map);
        this.events.emit('achievementUnlocked', ACHIEVEMENTS[id]);

        if (id !== 'prodigy' && qualifiesForProdigy(map)) this.unlock('prodigy');
    }

    // ── Event handlers ─────────────────────────────────────

    private onGameStarted(totalMines: number): void {
        this.session = { flagsPlaced: 0, incorrectFlags: 0, totalMines, classicFlags: new Map() };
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

    private onFlag(p: FlagPayload): void {
        if (!this.session) return;
        const { classicFlags } = this.session;
        if (p.isFlagging) {
            if (p.classicCell !== undefined) classicFlags.set(p.classicCell, p.isMine);
            this.session.flagsPlaced++;
            if (!p.isMine) this.session.incorrectFlags++;
            if (this.session.flagsPlaced > this.session.totalMines) {
                this.unlock('flag_abuser');
            }
        } else {
            // Undo the original guess even if a mine moved. Insight flags were never manual guesses.
            const wasMine = p.classicCell === undefined ? p.isMine : classicFlags.get(p.classicCell);
            if (wasMine === undefined) return;
            if (p.classicCell !== undefined) classicFlags.delete(p.classicCell);
            this.session.flagsPlaced = Math.max(0, this.session.flagsPlaced - 1);
            if (!wasMine) this.session.incorrectFlags = Math.max(0, this.session.incorrectFlags - 1);
        }
    }

    private onGameWon(p: GameWonPayload): void {
        // first_win
        this.unlock('first_win');

        // preset-based first win + speed
        const stats = this.getStats();
        stats.presetWins[p.preset]++;
        if (p.wonDuringDistortion) stats.distortionWins++;
        this.storage.setItem('stats', stats);

        if (stats.presetWins[p.preset] === 1) this.unlock(FIRST_WIN_PRESET[p.preset]);

        // Speed achievements: NOT eligible during distortion countdown (timer is
        // compressed to ~30s, would auto-trigger).
        if (!p.wonDuringDistortion) {
            const speed = SPEED_THRESHOLDS[p.preset];
            if (p.duration < speed.seconds) this.unlock(speed.id);
        }

        // flag-based (use session if available, else fall back to payload)
        const flagsPlaced = this.session?.flagsPlaced ?? p.flagsPlaced;
        const incorrectFlags = this.session?.incorrectFlags ?? p.incorrectFlags;
        if (flagsPlaced === 0) this.unlock('no_flag_hero');
        else if (incorrectFlags === 0) this.unlock('flag_master');

        if (p.wonDuringDistortion && stats.distortionWins >= 25) this.unlock('survivor');

        this.session = null;
    }

    // ── Helpers ────────────────────────────────────────────

    private getAchievementMap(): Partial<Record<AchievementId, number>> {
        return this.storage.getItem('achievements') ?? {};
    }

    private getStats(): PlayerStats {
        return this.storage.getItem('stats');
    }

    private bumpStat<K extends Exclude<keyof PlayerStats, 'presetWins'>>(key: K, delta: number): PlayerStats {
        const stats = this.getStats();
        stats[key] += delta;
        this.storage.setItem('stats', stats);
        return stats;
    }
}
