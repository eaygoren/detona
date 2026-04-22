import { AchievementId, CellState, DeviceType } from './types';

export interface ResponsiveConfig {
    isMobile: boolean;
    deviceType: DeviceType;
    viewportWidth: number;
    viewportHeight: number;
    safeWidth: number;
    safeHeight: number;
    orientation: string;
    scale: number;
}

export type PresetName = 'small' | 'medium' | 'large' | 'massive';

export interface GameConfig {
    cols: number;
    rows: number;
    mines: number;
    movingMines: number;
    distortionMines: number;
    shields: number;
    magnets: number;
    insights: number;
    mutationZone: boolean;
    mode?: 'classic' | 'nomad';
    preset?: PresetName;
    teleports?: number;
    stamina?: number;
    tunnels?: number;
    fuzzyZoneSize?: number;
}

export interface Cell {
    mine: boolean;
    distortion: boolean;
    confused: boolean;
    shield: boolean;
    magnet: boolean;
    magnetMarked: boolean;
    mutated: boolean;
    adjacentMines: number;
    adjacentSafe: number;
    state: CellState;
    tunnel: number;
    fuzzy: boolean;
    fuzzyOffset: number;
}

export interface AchievementMeta {
    id: AchievementId;
    header: string;
    description: string;
    icon: string;
}

export interface GameWonPayload {
    preset: PresetName;
    duration: number;
    flagsPlaced: number;
    incorrectFlags: number;
    wonDuringDistortion: boolean;
    isNomad: boolean;
}

export interface GameRecord {
    preset: PresetName;
    won: boolean;
    duration: number;
    cellsRevealed: number;
}

export interface PlayerStats {
    totalMinesHit: number;
    totalMutationZoneCellsRevealed: number;
    totalInsightsUsed: number;
    totalMagnetsUsed: number;
    totalShieldsUsed: number;
    totalTunnelsUsed: number;
    distortionWins: number;
    nomadCompletions: number;
    presetWins: {
        small: number;
        medium: number;
        large: number;
        massive: number;
    };
}

export interface PlayerData {
    soundEnabled: boolean;
    achievements: Partial<Record<AchievementId, number>>;
    stats: PlayerStats;
}