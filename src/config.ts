export interface GameConfig {
  cols: number;
  rows: number;
  mines: number;
  movingMines: number;
}

const presets: Record<string, GameConfig> = {
  small:   { cols: 9,  rows: 9,  mines: 10,  movingMines: 1 },
  medium:  { cols: 16, rows: 16, mines: 40,  movingMines: 1 },
  large:   { cols: 30, rows: 16, mines: 99,  movingMines: 1 },
  massive: { cols: 50, rows: 50, mines: 500, movingMines: 1 },
};

export const CONFIG: GameConfig = presets.small;

export default CONFIG;
