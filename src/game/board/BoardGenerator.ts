import type { GameConfig } from '../../types/game';
import type { Grid } from './Grid';
import { placeTunnels } from '../nomad/Tunnels';
import { placeNomadMines } from '../nomad/BoardValidator';

export function generateBoard(grid: Grid, config: GameConfig, safeX: number, safeY: number) {
    const safeWidth = Math.min(safeX + 2, grid.width) - Math.max(0, safeX - 1);
    const safeHeight = Math.min(safeY + 2, grid.height) - Math.max(0, safeY - 1);
    if (config.mines > grid.width * grid.height - safeWidth * safeHeight) {
        throw new RangeError('Too many mines for the first-click safe area');
    }
    if (config.mode === 'nomad') placeNomadMines(grid, config.mines, safeX, safeY);
    else placeClassicMines(grid, config.mines, safeX, safeY);
    grid.calculateNumbers();
    placeDistortionMines(grid, config);
    placeShields(grid, config, safeX, safeY);
    placeMagnets(grid, config, safeX, safeY);
    if (config.tunnels) placeTunnels(grid, config.tunnels);
    placeFuzzyZone(grid, config);
}

function placeClassicMines(grid: Grid, count: number, safeX: number, safeY: number) {
    let placed = 0;
    while (placed < count) {
        const x = Math.floor(grid.random() * grid.width);
        const y = Math.floor(grid.random() * grid.height);
        if (grid.cells[y][x].mine) continue;
        if (Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1) continue;
        grid.cells[y][x].mine = true;
        placed++;
    }
}

function placeDistortionMines(grid: Grid, config: GameConfig) {
    if (config.distortionMines === 0) return;
    const realMines = grid.collectCells(c => c.mine && !c.distortion);
    grid.shuffle(realMines);
    const count = Math.min(config.distortionMines, realMines.length);
    for (let i = 0; i < count; i++) {
        grid.cells[realMines[i].y][realMines[i].x].distortion = true;
    }
}

function placeShields(grid: Grid, config: GameConfig, safeX: number, safeY: number) {
    if (config.shields === 0) return;
    const candidates = grid.collectCells((c, x, y) =>
        !c.mine && !(Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1));
    grid.shuffle(candidates);
    const count = Math.min(config.shields, candidates.length);
    for (let i = 0; i < count; i++) {
        grid.cells[candidates[i].y][candidates[i].x].shield = true;
    }
}

function placeMagnets(grid: Grid, config: GameConfig, safeX: number, safeY: number) {
    if (config.magnets === 0) return;
    const candidates = grid.collectCells((c, x, y) =>
        !c.mine && !c.shield && !(Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1));
    grid.shuffle(candidates);
    const count = Math.min(config.magnets, candidates.length);
    for (let i = 0; i < count; i++) {
        grid.cells[candidates[i].y][candidates[i].x].magnet = true;
    }
}

function placeFuzzyZone(grid: Grid, config: GameConfig) {
    if ((config.fuzzyZoneSize ?? 0) === 0) return;

    const size = (config.fuzzyZoneSize ?? 0);
    const maxX = grid.width - size;
    const maxY = grid.height - size;
    if (maxX < 0 || maxY < 0) return;

    const zx = Math.floor(grid.random() * (maxX + 1));
    const zy = Math.floor(grid.random() * (maxY + 1));

    grid.fuzzyZone = { x: zx, y: zy, size };

    for (let dy = 0; dy < size; dy++) {
        for (let dx = 0; dx < size; dx++) {
            const cell = grid.cells[zy + dy][zx + dx];
            cell.fuzzy = true;
            cell.fuzzyOffset = grid.random() < 0.5 ? -1 : 1;
        }
    }
}
