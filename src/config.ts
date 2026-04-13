export interface GameConfig {
  cols: number;
  rows: number;
  mines: number;
  movingMines: number;
  distortionMines: number;
  shields: number;
  magnets: number;
}

const presets: Record<string, GameConfig> = {
  small:   { cols: 9,  rows: 9,  mines: 10,  movingMines: 1, distortionMines: 1, shields: 1, magnets: 1 },
  medium:  { cols: 16, rows: 16, mines: 40,  movingMines: 2, distortionMines: 2, shields: 2, magnets: 2 },
  large:   { cols: 30, rows: 16, mines: 99,  movingMines: 3, distortionMines: 3, shields: 3, magnets: 3 },
  massive: { cols: 50, rows: 50, mines: 500, movingMines: 5, distortionMines: 5, shields: 5, magnets: 5 },
};

export const CONFIG: GameConfig = presets.medium;

export const DEV_MODE = false;

export default CONFIG;
