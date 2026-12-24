import { CellState, type Cell, type GameConfig, type Position } from '../../types/game';
import type { Grid } from '../board/Grid';

export const CRYSTAL_GAIN = 5;
export const CAMP_COST = 3;
export const CAMP_RESERVE = 6;
export const CAMP_GAIN = 2;

export class Supplies {
    readonly total: number;
    collected = 0;
    camps: number;
    crystalEnergy = 0;
    campEnergy = 0;

    get restored() { return this.crystalEnergy + this.campEnergy; }

    constructor(config: GameConfig) {
        this.total = config.expedition?.crystals ?? 0;
        this.camps = config.expedition?.camps ?? 0;
    }

    distribute(grid: Grid, start: Position) {
        if (!this.total) return;
        const choices = grid.collectCells((cell, x, y) =>
            !cell.mine && !cell.tunnel && !cell.shield && !cell.magnet &&
            Math.max(Math.abs(x - start.x), Math.abs(y - start.y)) > 1);
        grid.shuffle(choices);
        for (const { x, y } of choices.slice(0, this.total)) grid.cells[y][x].crystal = true;
    }

    canBuild(cell: Cell, stamina: number) {
        return this.camps > 0 && stamina > CAMP_COST && cell.state === CellState.Revealed &&
            cell.campReserve === undefined && !cell.mine && !cell.tunnel && !cell.shield && !cell.magnet && !cell.crystal;
    }

    build(cell: Cell, stamina: number) {
        if (!this.canBuild(cell, stamina)) return false;
        cell.campReserve = CAMP_RESERVE;
        this.camps--;
        return true;
    }

    /** Both preview and arrival apply the cap after paying for the incoming step. */
    gain(cell: Cell, capacity: number) {
        const available = cell.crystal ? CRYSTAL_GAIN : Math.min(CAMP_GAIN, cell.campReserve ?? 0);
        return Math.min(available, Math.max(0, capacity));
    }

    collect(cell: Cell, capacity: number) {
        const gained = this.gain(cell, capacity);
        if (cell.crystal) {
            delete cell.crystal;
            this.collected++;
            this.crystalEnergy += gained;
        } else if (cell.campReserve) {
            cell.campReserve -= gained;
            this.campEnergy += gained;
        }
        return gained;
    }
}
