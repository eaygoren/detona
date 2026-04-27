import { TextStyle } from 'pixi.js';
import type { GameConfig } from './interfaces';

// Orientation types for the game, used to determine layout and scaling based on device orientation
export const ORIENTATION = {
  landscape: "landscape",
  portrait: "portrait",
} as const;

// Event names for the Broadcaster system, used for emitting and listening to various game events
export const EVENTS = {
  SCREEN_RESIZED: "screen:resized",
  REGISTRY_ITEM_CHANGED: "registry:item:changed",
  ASSETS_LOADED: "assets:loaded",

  GAME_STARTED: "game:started",
  GAME_WON: "game:won",
  MINE_HIT: "game:mine_hit",
  FLAG_PLACED: "game:flag_placed",
  DISTORTION_HIT: "game:distortion_hit",
  DISTORTION_TIMEOUT: "game:distortion_timeout",
  MUTATION_CELLS_REVEALED: "game:mutation_cells_revealed",
  SHIELD_USED: "game:shield_used",
  MAGNET_USED: "game:magnet_used",
  INSIGHT_USED: "game:insight_used",
  TUNNEL_USED: "game:tunnel_used",

  ACHIEVEMENT_UNLOCKED: "achievement:unlocked",
  USER_DATA_DELETED: "user-data:deleted",
} as const;

export const GAP = 3;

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

export const MUTATED_NUMBER_COLORS: Record<number, number> = {
  1: 0x66ff66,
  2: 0x33cc33,
  3: 0x00e680,
  4: 0x00cc99,
  5: 0x00b377,
  6: 0x009966,
  7: 0x00804d,
  8: 0x006633,
};

export const buttonTextStyle: TextStyle = new TextStyle({
  fontSize: 25,
  fill: "#ffffff",
  fontFamily: 'monospace',
  fontWeight: 'bold',
  align: 'center',
  padding: 40,
  stroke: {
    color: '#000000',
    join: 'round',
    width: 4
  }
});

export const titleTextStyle: TextStyle = new TextStyle({
  fontSize: 45,
  fill: "#ffffff",
  fontFamily: 'monospace',
  fontWeight: 'bold',
  align: 'center',
  padding: 40,
  stroke: {
    color: '#000000',
    join: 'round',
    width: 5
  }
});

export const defaultTextStyle: TextStyle = new TextStyle({
  fontSize: 20,
  fill: "#ffffff",
  fontFamily: 'monospace',
  fontWeight: 'normal',
  align: 'center',
  trim: true,
  padding: 40
});

export const TUNNEL_COLORS: number[] = [0x00bfff, 0xff6b35];

export const PRESETS: Record<string, GameConfig> = {
  small:   { preset: 'small',   cols: 9,  rows: 9,  mines: 10,  movingMines: 1, distortionMines: 1, shields: 1, magnets: 1, insights: 1, mutationZone: false },
  medium:  { preset: 'medium',  cols: 16, rows: 16, mines: 40,  movingMines: 2, distortionMines: 2, shields: 2, magnets: 2, insights: 2, mutationZone: true },
  large:   { preset: 'large',   cols: 30, rows: 16, mines: 99,  movingMines: 3, distortionMines: 3, shields: 3, magnets: 3, insights: 3, mutationZone: true },
  massive: { preset: 'massive', cols: 50, rows: 50, mines: 500, movingMines: 5, distortionMines: 5, shields: 5, magnets: 5, insights: 5, mutationZone: true },
};

export const NOMAD_PRESETS: Record<string, GameConfig> = {
  small:  { preset: 'small',  cols: 9,  rows: 9,  mines: 10, movingMines: 0, distortionMines: 0, shields: 1, magnets: 1, insights: 1, mutationZone: false, mode: 'nomad', teleports: 5, stamina: 15, tunnels: 2, fuzzyZoneSize: 3 },
  medium: { preset: 'medium', cols: 16, rows: 16, mines: 40, movingMines: 0, distortionMines: 0, shields: 2, magnets: 2, insights: 2, mutationZone: true,  mode: 'nomad', teleports: 5, stamina: 25, tunnels: 2, fuzzyZoneSize: 4 },
};

export const DEV_MODE = false;
