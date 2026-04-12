export interface GameConfig {
  cols: number;
  rows: number;
  mines: number;
  movingMines: number;
  fakeMines: number;
  shields: number;
}

const presets: Record<string, GameConfig> = {
  small:   { cols: 9,  rows: 9,  mines: 10,  movingMines: 1, fakeMines: 1, shields: 1 },
  medium:  { cols: 16, rows: 16, mines: 40,  movingMines: 1, fakeMines: 2, shields: 2 },
  large:   { cols: 30, rows: 16, mines: 99,  movingMines: 1, fakeMines: 3, shields: 2 },
  massive: { cols: 50, rows: 50, mines: 500, movingMines: 1, fakeMines: 5, shields: 3 },
};

export const CONFIG: GameConfig = presets.small;

export default CONFIG;
