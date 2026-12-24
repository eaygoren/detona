import { EventBus } from '../core/EventBus';
import { CellState, type GameConfig, type Position, type Random, type ResultType } from '../types/game';
import { Board } from './board/Board';
import { GameTimer } from './GameTimer';
import type { ExpeditionReport } from './nomad/ExpeditionStats';
import type { Pickup } from './modes/NomadMode';

export type Action = 'open' | 'flag' | 'insight' | 'teleport' | 'chord' | 'camp';
export interface EnergyChange {
    before: number;
    spent: number;
    gain: number;
    pickups: Pickup[];
    chord: Position[];
}

export interface Outcome {
    result: ResultType | 'flag' | 'timeout';
    path?: Position[];
    mutationChanged?: boolean;
    mineDelta?: number;
    recovered?: number;
    crystals?: number;
    windChanged?: boolean;
    energy?: EnergyChange;
    expedition?: ExpeditionReport;
}

/** One engine owns one round. A reset replaces the engine, including its clock and Nomad state. */
export class GameEngine {
    readonly board: Board;
    readonly timer: GameTimer;

    constructor(config: GameConfig, private readonly events: EventBus, random: Random = Math.random, now = Date.now) {
        this.board = new Board(config, random);
        this.timer = new GameTimer(now);
        events.emit('gameStarted', config.mines);
    }

    tick(): Outcome | null {
        if (!this.timer.running || !this.timer.countdown || this.timer.seconds > 0) return null;
        this.timer.stop();
        this.board.lose();
        this.events.emit('distortionTimeout', undefined);
        return { result: 'timeout' };
    }

    act(action: Action, target: Position): Outcome | null {
        const mode = this.board.nomad;
        if (!mode) return this.resolve(action, target);
        const { collected, restored } = mode.supplies;
        const before = mode.stamina;
        const chord: Position[] = [];
        if (action === 'chord' || (action === 'open' && mode.standingAt(target.x, target.y))) {
            this.board.forEachNeighbor(target.x, target.y, (x, y) => {
                if (this.board.cells[y][x].state === CellState.Hidden) chord.push({ x, y });
            });
        }
        const refunded = mode.stats.chordEnergy;
        const direction = mode.wind.direction;
        const outcome = this.resolve(action, target);
        if (!outcome) return null;
        if (direction && !this.board.gameOver && outcome.result !== 'flag' && outcome.result !== 'noStamina') {
            mode.wind.advance();
            if (direction !== mode.wind.direction) outcome.windChanged = true;
        }
        if (collected !== mode.supplies.collected) outcome.crystals = mode.supplies.collected - collected;
        if (restored !== mode.supplies.restored) outcome.recovered = mode.supplies.restored - restored;
        // Use committed gains, including capped Chord refunds. A net zero can still mean both a cost and a pickup.
        const refund = mode.stats.chordEnergy - refunded;
        const gain = (outcome.recovered ?? 0) + refund;
        const spent = before + gain - mode.stamina;
        if (spent || gain || outcome.crystals) {
            outcome.energy = {
                before, spent, gain, pickups: mode.takePickups(),
                chord: refund ? chord.filter(({ x, y }) => this.board.cells[y][x].state === CellState.Revealed) : [],
            };
        }
        if (outcome.crystals || outcome.recovered) {
            const { collected: crystals, total, campEnergy } = mode.supplies;
            this.events.emit('nomadPickup', { crystals, total, campEnergy });
        }
        if (outcome.result === 'nomadTunnel') {
            this.events.emit('tunnelUsed', { distinct: mode.stats.distinctTunnels, total: this.board.tunnelPairs.length });
        }
        if (this.board.gameOver) {
            const result = this.board.status === 'won' ? 'win' : outcome.result === 'exhausted' ? 'exhausted' : 'mine';
            outcome.expedition = mode.stats.finish(this.board, result, this.timer.seconds);
            this.events.emit('expeditionFinished', outcome.expedition);
        }
        return outcome;
    }

    private resolve(action: Action, target: Position): Outcome | null {
        const { board, timer } = this;
        const { x, y } = target;
        const cell = board.cells[y]?.[x];
        if (!cell || board.gameOver) return null;
        const timeout = this.tick();
        if (timeout) return timeout;

        if (action === 'camp') return board.nomad?.buildCamp(target) ? { result: 'nomadCamp' } : null;
        if (action === 'flag') {
            if (!board.toggleFlag(x, y)) return null;
            this.events.emit('flagPlaced', {
                isFlagging: cell.state === CellState.Flagged, isMine: cell.mine,
                classicCell: board.nomad ? undefined : y * board.width + x,
            });
            return { result: 'flag' };
        }
        if (action === 'teleport') {
            return board.nomad?.teleport(target) ? { result: 'nomadTeleport' } : null;
        }
        const revealed = cell.state === CellState.Revealed;
        if (action === 'chord' && (!board.nomad || !board.canChord(x, y))) return null;
        if (action === 'open' && revealed && board.nomad) {
            if (!board.nomad.standingAt(x, y) || cell.tunnel) return this.move(target);
        }

        const wasMutated = !revealed && cell.mutated;
        const previousRadius = board.mutationZone?.radius;
        const mines = board.mineCount;
        const insight = action === 'insight';
        const result = insight ? board.insightReveal(x, y)
            : revealed ? board.chordReveal(x, y) : board.reveal(x, y);
        if (result === 'already' || result === 'tooFar') return null;

        if (!insight) timer.resume();
        timer.start();
        timer.apply(result, cell.confused);
        if (insight) this.events.emit('insightUsed', undefined);
        if (wasMutated && cell.state === CellState.Revealed) this.events.emit('mutationCellsRevealed', 1);
        if (board.gameOver) timer.stop();
        this.recordResult(result);
        return {
            result,
            mutationChanged: previousRadius !== board.mutationZone?.radius,
            mineDelta: board.mineCount - mines,
        };
    }

    private move(target: Position): Outcome | null {
        const nomad = this.board.nomad!;
        const start = nomad.position;
        if (!start) return null;
        if (start.x === target.x && start.y === target.y && nomad.enterTunnel()) {
            return { result: 'nomadTunnel' };
        }
        const plan = nomad.planWalk(target);
        if (!plan || plan.state === 'blocked') return null;
        if (plan.state === 'short') return { result: 'noStamina' };
        const { route } = plan;
        this.events.emit('nomadWalk', nomad.walk(route));
        if (nomad.stamina <= 0) {
            this.timer.stop();
            this.board.lose();
            return { result: 'exhausted', path: route.steps };
        }
        if (nomad.enterTunnel()) {
            return { result: 'nomadTunnel', path: route.steps };
        }
        return { result: 'nomadMove', path: route.steps };
    }

    private recordResult(result: ResultType) {
        const { board, events } = this;
        if (result === 'mine') events.emit('mineHit', undefined);
        if (result === 'shielded') events.emit('shieldUsed', undefined);
        if (result === 'distortion') events.emit('distortionHit', undefined);
        if (result === 'magnetPulse') events.emit('magnetUsed', undefined);
        if (result === 'win' && board.config.preset) {
            events.emit('gameWon', {
                preset: board.config.preset,
                duration: this.timer.elapsed,
                flagsPlaced: board.flagCount,
                incorrectFlags: board.collectCells(c => !c.mine && c.state === CellState.Flagged).length,
                wonDuringDistortion: this.timer.countdown,
                isNomad: !!board.nomad,
            });
        }
    }
}
