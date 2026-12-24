import type { Board } from '../board/Board';
import type { Position } from '../../types/game';
import type { Route } from './Pathfinding';
import { CAMP_COST } from './Supplies';

export type ExpeditionResult = 'win' | 'mine' | 'exhausted';
export type ExpeditionReport = ReturnType<ExpeditionStats['finish']>;

/** One ledger per Nomad round. Previews never write to it. */
export class ExpeditionStats {
    private steps = 0;
    private freeSteps = 0;
    private walkCost = 0;
    private revealedBeforeLoss?: number;
    private fatalMine?: Position;
    private readonly visitedPairs = new Set<number>();
    tunnels = 0;
    shields = 0;
    chordEnergy = 0;

    walk(route: Route) {
        this.steps += route.steps.length;
        this.walkCost += route.cost;
        let free = 0;
        for (const cost of route.costs) if (cost === 0) free++;
        this.freeSteps += free;
        // A retraced prefix is always free, independently of the wind.
        return { downwindSteps: free - route.retraced };
    }

    useTunnel(pair: number) {
        this.tunnels++;
        this.visitedPairs.add(pair);
    }

    get distinctTunnels() { return this.visitedPairs.size; }

    beforeLoss(revealed: number, mine?: Position) {
        this.revealedBeforeLoss = revealed;
        this.fatalMine = mine;
    }

    finish(board: Board, result: ExpeditionResult, seconds: number) {
        const { config, width, height, mineCount, collectedMagnets } = board;
        const { supplies, stamina, charges } = board.nomad!;
        const safe = width * height - mineCount;
        const revealed = this.revealedBeforeLoss ?? board.countRevealedCells();
        const camps = (config.expedition?.camps ?? 0) - supplies.camps;
        return Object.freeze({
            result, seconds, safe, revealed,
            mineIndex: this.fatalMine && this.fatalMine.y * width + this.fatalMine.x,
            steps: this.steps, freeSteps: this.freeSteps, tunnels: this.tunnels,
            teleports: (config.teleports ?? 0) - charges,
            crystals: supplies.collected, camps, shields: this.shields, magnets: collectedMagnets,
            spent: this.walkCost + camps * CAMP_COST, remaining: stamina,
            recovered: this.chordEnergy + supplies.restored,
            chordEnergy: this.chordEnergy, crystalEnergy: supplies.crystalEnergy, campEnergy: supplies.campEnergy,
        });
    }
}
