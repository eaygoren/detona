import { CellState, type GameConfig, type Position } from '../../types/game';
import type { Grid } from '../board/Grid';
import { findRoute, type Route } from '../nomad/Pathfinding';
import { Exploration } from '../nomad/Exploration';
import { ExpeditionStats } from '../nomad/ExpeditionStats';
import { CAMP_COST, Supplies } from '../nomad/Supplies';
import { Wind } from '../nomad/Wind';

export const TRAIL_LENGTH = 3;

export interface Pickup extends Position {
    kind: 'crystal' | 'camp';
    gain: number;
    depleted: boolean;
}

export type WalkPlan = { target: Position } & (
    | { state: 'blocked'; route: null }
    | { state: 'ready' | 'short' | 'last'; route: Route; recovered: number }
);

export class NomadMode {
    readonly stats = new ExpeditionStats();
    readonly exploration: Exploration;
    readonly supplies: Supplies;
    readonly wind: Wind;
    private readonly pickups: Pickup[] = [];
    private location: Position | null = null;
    trail: Position[] = [];
    charges: number;
    stamina: number;
    private readonly initialStamina: number;

    constructor(private readonly grid: Grid, config: GameConfig) {
        this.exploration = new Exploration(grid);
        this.supplies = new Supplies(config);
        this.wind = new Wind(config.expedition?.windInterval ?? 0, grid.random);
        this.charges = config.teleports ?? 0;
        this.initialStamina = config.stamina ?? 0;
        this.stamina = this.initialStamina;
    }

    start(point: Position) {
        this.supplies.distribute(this.grid, point);
        this.wind.advance();
        this.position = point;
    }

    private cell({ x, y }: Position) { return this.grid.cells[y][x]; }
    get capacity() { return this.initialStamina * 2; }

    get canCamp() {
        return !!this.position && this.supplies.canBuild(this.cell(this.position), this.stamina);
    }

    buildCamp(target: Position) {
        if (!this.standingAt(target.x, target.y) || !this.supplies.build(this.cell(target), this.stamina)) return false;
        this.stamina -= CAMP_COST;
        this.exploration.visit(target);
        return true;
    }

    private arrive(point: Position) {
        this.position = point;
        const cell = this.cell(point);
        const crystal = cell.crystal;
        const gain = this.supplies.collect(cell, this.capacity - this.stamina);
        this.stamina += gain;
        // A route may collect several items before the board is rendered again.
        if (crystal || gain) this.pickups.push({
            ...point, kind: crystal ? 'crystal' : 'camp', gain, depleted: cell.campReserve === 0,
        });
    }

    takePickups() {
        return this.pickups.splice(0);
    }

    get position() { return this.location; }

    set position(point: Position | null) {
        this.location = point;
        if (point) this.exploration.visit(point);
    }

    adjacent(x: number, y: number): boolean {
        if (!this.position) return true;
        return Math.max(Math.abs(x - this.position.x), Math.abs(y - this.position.y)) === 1;
    }

    standingAt(x: number, y: number) {
        return this.position?.x === x && this.position.y === y;
    }

    stepTo(x: number, y: number) {
        if (this.standingAt(x, y)) return;
        if (this.position) this.trail = [...this.trail, this.position].slice(-TRAIL_LENGTH);
        this.arrive({ x, y });
    }

    refund(count: number) {
        const gained = Math.min(this.capacity - this.stamina, count);
        this.stamina += gained;
        this.stats.chordEnergy += gained;
    }

    route(target: Position): Route | null {
        if (!this.position || !this.walkable(target)) return null;
        return findRoute(this.grid, this.position, this.trail, target, this.wind.direction);
    }

    planWalk(target: Position): WalkPlan | null {
        if (!this.position || this.standingAt(target.x, target.y) || !this.walkable(target)) return null;
        const route = this.route(target);
        if (!route) return { target, route: null, state: 'blocked' };
        // Routes never revisit a cell, so each unconsumed pickup is counted once.
        let energy = this.stamina;
        let recovered = 0;
        for (const [i, step] of route.steps.entries()) {
            if (energy <= 0 || energy < route.costs[i]) return { target, route, state: 'short', recovered };
            energy -= route.costs[i];
            const gain = this.supplies.gain(this.cell(step), this.capacity - energy);
            recovered += gain;
            energy += gain;
        }
        return { target, route, state: energy === 0 ? 'last' : 'ready', recovered };
    }

    walk(route: Route) {
        const walk = this.stats.walk(route);
        for (const [index, step] of route.steps.entries()) {
            this.stamina -= route.costs[index];
            if (index < route.retraced) {
                this.trail.pop();
                this.arrive(step);
            } else {
                this.stepTo(step.x, step.y);
            }
        }
        return walk;
    }

    private walkable({ x, y }: Position) {
        const cell = this.grid.cells[y]?.[x];
        return cell?.state === CellState.Revealed && !cell.mine;
    }

    canTeleport(target: Position): boolean {
        return !!this.position && this.charges > 0 && !this.standingAt(target.x, target.y) && this.walkable(target);
    }

    teleport(target: Position): boolean {
        if (!this.canTeleport(target)) return false;
        this.charges--;
        this.arrive(target);
        this.trail = [];
        return true;
    }

    enterTunnel(): boolean {
        if (!this.position) return false;
        const { x, y } = this.position;
        const partner = this.grid.getTunnelPartner(x, y);
        if (!partner || !this.walkable(partner)) return false;
        this.stats.useTunnel(this.cell(this.position).tunnel);
        this.arrive(partner);
        this.trail = [];
        return true;
    }
}
