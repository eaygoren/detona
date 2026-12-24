import type { GameConfig, PresetName } from '../types/game';

export const difficultyNames: Record<PresetName, string> = {
  small: 'Easy', medium: 'Normal', large: 'Hard', massive: 'Nightmare',
};

export const PRESETS = {
  small:   { preset: 'small',   cols: 9,  rows: 9,  mines: 10,  movingMines: 1, distortionMines: 1, shields: 1, magnets: 1, insights: 1, mutationZone: false },
  medium:  { preset: 'medium',  cols: 16, rows: 16, mines: 40,  movingMines: 2, distortionMines: 2, shields: 2, magnets: 2, insights: 2, mutationZone: true },
  large:   { preset: 'large',   cols: 25, rows: 25, mines: 125, movingMines: 3, distortionMines: 3, shields: 3, magnets: 3, insights: 3, mutationZone: true },
  massive: { preset: 'massive', cols: 50, rows: 50, mines: 500, movingMines: 5, distortionMines: 5, shields: 5, magnets: 5, insights: 5, mutationZone: true },
} satisfies Record<string, GameConfig>;

export const NOMAD_PRESETS = {
  small: {
    preset: 'small', cols: 9, rows: 9, mines: 10, movingMines: 0, distortionMines: 0,
    shields: 1, magnets: 1, insights: 1, mutationZone: false, mode: 'nomad',
    teleports: 5, stamina: 15, tunnels: 2, fuzzyZoneSize: 3,
    expedition: { crystals: 2, camps: 1, windInterval: 0 },
  },
  medium: {
    preset: 'medium', cols: 16, rows: 16, mines: 40, movingMines: 0, distortionMines: 0,
    shields: 2, magnets: 2, insights: 2, mutationZone: true, mode: 'nomad',
    teleports: 5, stamina: 25, tunnels: 2, fuzzyZoneSize: 4,
    expedition: { crystals: 3, camps: 2, windInterval: 8 },
  },
  large: {
    preset: 'large', cols: 25, rows: 25, mines: 125, movingMines: 0, distortionMines: 0,
    shields: 3, magnets: 3, insights: 3, mutationZone: true, mode: 'nomad',
    teleports: 4, stamina: 40, tunnels: 3, fuzzyZoneSize: 5,
    expedition: { crystals: 5, camps: 2, windInterval: 7 },
  },
  massive: {
    preset: 'massive', cols: 40, rows: 40, mines: 320, movingMines: 0, distortionMines: 0,
    shields: 4, magnets: 4, insights: 4, mutationZone: true, mode: 'nomad',
    teleports: 3, stamina: 60, tunnels: 4, fuzzyZoneSize: 6,
    expedition: { crystals: 8, camps: 3, windInterval: 6 },
  },
} satisfies Record<PresetName, GameConfig>;

