import { CellState, type Cell, type GameConfig, type Position, type Random, type ResultType } from '../../types/game';
import { Grid } from './Grid';
import { generateBoard } from './BoardGenerator';
import { NomadMode } from '../modes/NomadMode';
import { addNomadMine } from '../nomad/BoardValidator';
import { advanceMutation, type MutationZone } from '../mechanics/MutationZone';
import { moveMines } from '../mechanics/MovingMines';
import { addRandomMine, triggerDistortionMine, triggerMagneticPulse } from '../mechanics/SpecialCells';

export function fuzzyNumber(cell: Cell): number {
    return Math.max(1, Math.min(8, cell.adjacentMines + cell.fuzzyOffset));
}

export class Board extends Grid {
    readonly nomad: NomadMode | null;
    mineCount: number;
    insightCharges: number;
    collectedShields = 0;
    collectedMagnets = 0;
    magnetActive = false;
    triggeredDistortions = 0;
    mutationZone: MutationZone | null = null;
    moveCount = 0;
    status: 'ready' | 'playing' | 'won' | 'lost' = 'ready';

    constructor(readonly config: GameConfig, random: Random = Math.random) {
        super(config.cols, config.rows, random);
        this.mineCount = config.mines;
        this.insightCharges = config.insights;
        this.nomad = config.mode === 'nomad' ? new NomadMode(this, config) : null;
    }

    get gameOver() {
        return this.status === 'won' || this.status === 'lost';
    }

    lose(mine?: Position) {
        this.nomad?.stats.beforeLoss(this.countRevealedCells(), mine);
        this.status = 'lost';
        this.revealAll();
    }

    private start(x: number, y: number) {
        generateBoard(this, this.config, x, y);
        this.status = 'playing';
        this.nomad?.start({ x, y });
    }

    private canTarget(x: number, y: number) {
        return !this.gameOver && (!this.nomad || this.nomad.adjacent(x, y));
    }

    toggleFlag(x: number, y: number): boolean {
        if (!this.canTarget(x, y) || (this.nomad && !this.nomad.position)) return false;
        const cell = this.cells[y][x];
        if (cell.state === CellState.Revealed) return false;
        cell.state = cell.state === CellState.Hidden ? CellState.Flagged : CellState.Hidden;
        return true;
    }

    private finishTurn(first: boolean): boolean {
        if (this.checkWin()) {
            this.status = 'won';
            return true;
        }
        if (!first) {
            this.moveCount++;
            if (this.config.mutationZone) {
                this.mutationZone = advanceMutation(this, this.moveCount, this.mutationZone);
            }
            if (!this.nomad) moveMines(this, this.config.movingMines);
        }
        return false;
    }

    private hitMine(x: number, y: number): ResultType {
        const cell = this.cells[y][x];
        if (this.collectedShields > 0) {
            this.collectedShields--;
            this.mineCount--;
            cell.mine = false;
            cell.distortion = false;
            cell.state = CellState.Revealed;
            this.calculateNumbers();
            return 'shielded';
        }
        if (cell.distortion) {
            this.mineCount--;
            this.triggeredDistortions++;
            return triggerDistortionMine(this, x, y);
        }
        this.lose({ x, y });
        return 'mine';
    }

    reveal(x: number, y: number): ResultType {
        if (!this.canTarget(x, y)) return 'tooFar';
        const cell = this.cells[y][x];
        if (cell.state !== CellState.Hidden) return 'already';
        const first = this.status === 'ready';
        if (first) this.start(x, y);
        if (this.magnetActive) {
            this.magnetActive = false;
            triggerMagneticPulse(this, x, y);
            return 'magnetPulse';
        }
        if (cell.mine) {
            const hit = this.hitMine(x, y);
            if (hit === 'shielded') this.nomad?.stepTo(x, y);
            return hit;
        }

        // Only the directly clicked cell grants a pickup. Flood fill, chords and Insight bypass this.
        let result: ResultType = 'safe';
        if (cell.shield) {
            cell.shield = false;
            this.collectedShields++;
            if (this.nomad) this.nomad.stats.shields++;
            result = 'shield';
        }
        if (cell.magnet) {
            cell.magnet = false;
            this.collectedMagnets++;
            this.magnetActive = true;
            result = 'magnet';
        }
        this.floodFill(x, y);
        this.nomad?.stepTo(x, y);
        if (this.finishTurn(first)) return 'win';
        return result;
    }

    canChord(x: number, y: number): boolean {
        if (this.nomad && !this.nomad.standingAt(x, y)) return false;
        const cell = this.cells[y][x];
        if (this.gameOver || cell.state !== CellState.Revealed || !cell.adjacentMines) return false;
        if (cell.mutated && !cell.adjacentSafe) return false;

        let flags = 0;
        let hidden = 0;
        this.forEachNeighbor(x, y, (nx, ny) => {
            if (this.cells[ny][nx].state === CellState.Flagged) flags++;
            if (this.cells[ny][nx].state === CellState.Hidden) hidden++;
        });
        const required = cell.fuzzy && !cell.mutated ? fuzzyNumber(cell) : cell.adjacentMines;
        return flags === required && (!this.nomad || hidden > 0);
    }

    chordReveal(x: number, y: number): ResultType {
        if (!this.canChord(x, y)) return 'already';
        const before = this.nomad ? this.countRevealedCells() : 0;
        const hits = new Set<ResultType>();
        this.forEachNeighbor(x, y, (nx, ny) => {
            const neighbor = this.cells[ny][nx];
            if (this.gameOver || neighbor.state !== CellState.Hidden) return;
            if (neighbor.mine) {
                hits.add(this.hitMine(nx, ny));
            } else {
                this.floodFill(nx, ny);
                if (this.checkWin()) this.status = 'won';
            }
        });
        if (hits.has('mine')) return 'mine';
        this.nomad?.refund(this.countRevealedCells() - before);
        if (this.finishTurn(false)) return 'win';
        if (hits.has('distortion')) return 'distortion';
        return hits.has('shielded') ? 'shielded' : 'safe';
    }

    insightReveal(x: number, y: number): ResultType {
        if (!this.canTarget(x, y)) return 'tooFar';
        const cell = this.cells[y][x];
        if (!this.insightCharges || cell.state !== CellState.Hidden) return 'already';
        const first = this.status === 'ready';
        if (first) this.start(x, y);
        this.insightCharges--;
        let result: ResultType;
        if (cell.mine) {
            cell.state = CellState.Flagged;
            result = 'insightMine';
        } else {
            this.floodFill(x, y);
            result = this.finishTurn(first) ? 'win' : 'insightSafe';
        }
        const added = this.nomad ? addNomadMine(this) : addRandomMine(this, x, y);
        if (added) {
            this.mineCount++;
            // The extra mine can occupy the last covered safe square, even under a flag.
            if (this.checkWin()) {
                this.status = 'won';
                return 'win';
            }
        }
        return result;
    }
}
