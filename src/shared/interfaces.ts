import { CellState, DeviceType } from './types';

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
