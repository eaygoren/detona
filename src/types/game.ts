export type PresetName = 'small' | 'medium' | 'large' | 'massive';

export enum CellState {
    Hidden,
    Revealed,
    Flagged,
}

export type ResultType =
    | 'mine'
    | 'distortion'
    | 'safe'
    | 'win'
    | 'already'
    | 'shield'
    | 'shielded'
    | 'magnet'
    | 'magnetPulse'
    | 'insightSafe'
    | 'insightMine'
    | 'nomadMove'
    | 'nomadTeleport'
    | 'nomadTunnel'
    | 'nomadCamp'
    | 'noStamina'
    | 'exhausted'
    | 'tooFar';

export interface Position {
    x: number;
    y: number;
}

export type Random = () => number;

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
    expedition?: {
        crystals: number;
        camps: number;
        windInterval: number;
    };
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
    crystal?: boolean;
    campReserve?: number;
}
