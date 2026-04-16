import { CellState } from './types';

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
}
