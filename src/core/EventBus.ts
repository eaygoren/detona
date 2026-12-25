import type { AchievementMeta, GameWonPayload } from '../types/player';
import type { ExpeditionReport } from '../game/nomad/ExpeditionStats';

export interface FlagPayload {
    isFlagging: boolean;
    isMine: boolean;
    classicCell?: number;
}

interface Events {
    gameStarted: number;
    gameWon: GameWonPayload;
    flagPlaced: FlagPayload;
    mineHit: void;
    distortionHit: void;
    distortionTimeout: void;
    mutationCellsRevealed: number;
    insightUsed: void;
    magnetUsed: void;
    shieldUsed: void;
    tunnelUsed: { distinct: number; total: number };
    nomadPickup: { crystals: number; total: number; campEnergy: number };
    nomadWalk: { downwindSteps: number };
    expeditionFinished: ExpeditionReport;
    achievementUnlocked: AchievementMeta;
    userDataDeleted: void;
    soundChanged: boolean;
    effectsChanged: boolean;
}

type Listener<T> = (payload: T) => void;

export class EventBus<T = Events> {
    private readonly listeners: { [K in keyof T]?: Set<Listener<T[K]>> } = {};

    on<K extends keyof T>(event: K, listener: Listener<T[K]>) {
        const group = this.listeners[event] ??= new Set<Listener<T[K]>>();
        group.add(listener);
        return () => group.delete(listener);
    }

    emit<K extends keyof T>(event: K, payload: T[K]) {
        this.listeners[event]?.forEach(listener => listener(payload));
    }
}
