import type { GameConfig } from './interfaces';

export const GAP = 5;

export const NUMBER_COLORS: Record<number, number> = {
  1: 0x4fc3f7,
  2: 0x81c784,
  3: 0xe57373,
  4: 0xba68c8,
  5: 0xff8a65,
  6: 0x4dd0e1,
  7: 0xf06292,
  8: 0x90a4ae,
};

const presets: Record<string, GameConfig> = {
  small:   { cols: 9,  rows: 9,  mines: 10,  movingMines: 1, distortionMines: 1, shields: 1, magnets: 1, insights: 1 },
  medium:  { cols: 16, rows: 16, mines: 40,  movingMines: 2, distortionMines: 2, shields: 2, magnets: 2, insights: 2 },
  large:   { cols: 30, rows: 16, mines: 99,  movingMines: 3, distortionMines: 3, shields: 3, magnets: 3, insights: 3 },
  massive: { cols: 50, rows: 50, mines: 500, movingMines: 5, distortionMines: 5, shields: 5, magnets: 5, insights: 5 },
};

export const CONFIG: GameConfig = presets.medium;

export const DEV_MODE = false;
