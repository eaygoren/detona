import { CellState } from '../shared';
import type { Cell, ResultType } from '../shared';

export class Board {
    private readonly _width: number;
    private readonly _height: number;
    private readonly _distortionMineCount: number;
    private readonly _shieldCount: number;
    private readonly _magnetCount: number;
    private _movingMineCount: number;
    private _cells: Cell[][] = [];
    private _collectedShields = 0;
    private _collectedMagnets = 0;
    private _magnetActive = false;
    private _insightCharges: number;
    private _insightChargesMax: number;
    private _triggeredDistortions = 0;
    private _gameOver = false;
    private _mineCount: number;
    private readonly _initialMineCount: number;
    private readonly _mutationZoneEnabled: boolean;
    private _mutationZone: { cx: number; cy: number; radius: number } | null = null;
    private _moveCount = 0;
    private firstClick = true;
    private revealDepth = 0;
    private skipNextMove = false;

    // ── Nomad state ────────────────────────────────────────
    private readonly _nomadEnabled: boolean;
    private _nomadPos: { x: number; y: number } | null = null;
    private _teleportCharges: number;
    private readonly _teleportChargesMax: number;

    // ── Stamina state ──────────────────────────────────────
    private _stamina: number;
    private readonly _staminaMax: number;

    // ── Tunnel state ───────────────────────────────────────
    private readonly _tunnelPairCount: number;
    private _tunnelPairs: Array<[{x: number, y: number}, {x: number, y: number}]> = [];

    // ── Fuzzy zone state ───────────────────────────────────
    private readonly _fuzzyZoneSize: number;
    private _fuzzyZone: { x: number; y: number; size: number } | null = null;

    // ── Trail trail state ─────────────────────────────
    private _trail: { x: number; y: number }[] = [];
    private static readonly TRAIL_MAX = 3;

    constructor(width: number, height: number, mineCount: number, movingMines = 0, distortionMines = 0, shields = 0, magnets = 0, insights = 0, mutationZone = false, nomad = false, teleports = 0, stamina = 0, tunnelPairs = 0, fuzzyZoneSize = 0) {
        this._width = width;
        this._height = height;
        this._mineCount = mineCount;
        this._initialMineCount = mineCount;
        this._movingMineCount = movingMines;
        this._distortionMineCount = distortionMines;
        this._shieldCount = shields;
        this._magnetCount = magnets;
        this._insightCharges = insights;
        this._insightChargesMax = insights;
        this._mutationZoneEnabled = mutationZone;
        this._nomadEnabled = nomad;
        this._teleportCharges = teleports;
        this._teleportChargesMax = teleports;
        this._stamina = stamina;
        this._staminaMax = stamina;
        this._tunnelPairCount = tunnelPairs;
        this._fuzzyZoneSize = fuzzyZoneSize;
        this.reset();
    }

    // ── Accessors ──────────────────────────────────────────

    public get width(): number { return this._width; }
    public get height(): number { return this._height; }
    public get cells(): Cell[][] { return this._cells; }
    public get collectedShields(): number { return this._collectedShields; }
    public get collectedMagnets(): number { return this._collectedMagnets; }
    public get magnetActive(): boolean { return this._magnetActive; }
    public get insightCharges(): number { return this._insightCharges; }
    public get triggeredDistortions(): number { return this._triggeredDistortions; }
    public get gameOver(): boolean { return this._gameOver; }
    public get mineCount(): number { return this._mineCount; }
    public get movingMineCount(): number { return this._movingMineCount; }
    public get mutationZone(): { cx: number; cy: number; radius: number } | null { return this._mutationZone; }
    public get moveCount(): number { return this._moveCount; }
    public get mutationZoneEnabled(): boolean { return this._mutationZoneEnabled; }

    // ── Nomad Accessors ────────────────────────────────────
    public get nomadEnabled(): boolean { return this._nomadEnabled; }
    public get nomadPos(): { x: number; y: number } | null { return this._nomadPos; }
    public get teleportCharges(): number { return this._teleportCharges; }
    public get stamina(): number { return this._stamina; }
    public get staminaMax(): number { return this._staminaMax; }
    public get tunnelPairs(): Array<[{x: number, y: number}, {x: number, y: number}]> { return this._tunnelPairs; }
    public get fuzzyZone(): { x: number; y: number; size: number } | null { return this._fuzzyZone; }
    public get trail(): ReadonlyArray<{ x: number; y: number }> { return this._trail; }

    public isOnTrail(x: number, y: number): boolean {
        return this._trail.some(p => p.x === x && p.y === y);
    }

    public isNomadAdjacent(x: number, y: number): boolean {
        if (!this._nomadEnabled) return true;
        if (!this._nomadPos) return true; // first click
        const dx = Math.abs(x - this._nomadPos.x);
        const dy = Math.abs(y - this._nomadPos.y);
        return dx <= 1 && dy <= 1 && !(dx === 0 && dy === 0);
    }

    public isNomadStuck(): boolean {
        if (!this._nomadEnabled || !this._nomadPos) return false;
        let hasAdjacentHidden = false;
        this.forEachNeighbor(this._nomadPos.x, this._nomadPos.y, (nx, ny) => {
            if (this._cells[ny][nx].state === CellState.Hidden) hasAdjacentHidden = true;
        });
        // Also check if there are any revealed neighbors to move to that have hidden neighbors
        if (hasAdjacentHidden) return false;
        // No hidden neighbors — check if there are revealed neighbors with hidden neighbors
        let canReachHidden = false;
        this.forEachNeighbor(this._nomadPos.x, this._nomadPos.y, (nx, ny) => {
            if (this._cells[ny][nx].state === CellState.Revealed) {
                this.forEachNeighbor(nx, ny, (nnx, nny) => {
                    if (this._cells[nny][nnx].state === CellState.Hidden) canReachHidden = true;
                });
            }
        });
        return !canReachHidden;
    }

    public snapshotRevealedNumbers(): Map<string, number> {
        const snap = new Map<string, number>();
        for (let y = 0; y < this._height; y++) {
            for (let x = 0; x < this._width; x++) {
                const c = this._cells[y][x];
                if (c.state === CellState.Revealed && !c.mine && c.adjacentMines > 0) {
                    snap.set(`${x},${y}`, c.adjacentMines);
                }
            }
        }
        return snap;
    }

    public get flagCount(): number {
        let count = 0;
        for (let y = 0; y < this._height; y++) {
            for (let x = 0; x < this._width; x++) {
                if (this._cells[y][x].state === CellState.Flagged) count++;
            }
        }
        return count;
    }

    // ── Lifecycle ──────────────────────────────────────────

    public devInit() {
        this.placeMines(0, 0);
        this.firstClick = false;
    }

    public reset() {
        this.firstClick = true;
        this._gameOver = false;
        this._mineCount = this._initialMineCount;
        this._collectedShields = 0;
        this._collectedMagnets = 0;
        this._magnetActive = false;
        this._insightCharges = this._insightChargesMax;
        this._triggeredDistortions = 0;
        this._mutationZone = null;
        this._moveCount = 0;
        this._nomadPos = null;
        this._teleportCharges = this._teleportChargesMax;
        this._stamina = this._staminaMax;
        this._tunnelPairs = [];
        this._fuzzyZone = null;
        this.clearTrails();
        this._cells = [];
        for (let y = 0; y < this._height; y++) {
            this._cells[y] = [];
            for (let x = 0; x < this._width; x++) {
                this._cells[y][x] = {
                    mine: false, distortion: false, confused: false,
                    shield: false, magnet: false, magnetMarked: false,
                    mutated: false, adjacentMines: 0, adjacentSafe: 0,
                    state: CellState.Hidden,
                    tunnel: 0, fuzzy: false, fuzzyOffset: 0,
                };
            }
        }
    }

    public triggerGameOver() {
        this._gameOver = true;
        this.revealAll();
    }

    // ── Player Actions ─────────────────────────────────────

    public reveal(x: number, y: number, directClick = false): ResultType {
        if (this._gameOver) return 'already';

        // Nomad: only adjacent cells can be revealed by direct click
        if (this._nomadEnabled && directClick && !this.isNomadAdjacent(x, y)) return 'tooFar';

        const cell = this._cells[y][x];
        if (cell.state !== CellState.Hidden) return 'already';

        if (this.firstClick) {
            this.placeMines(x, y);
            this.firstClick = false;
            this.skipNextMove = true;
            if (this._nomadEnabled) this._nomadPos = { x, y };
        }

        // Magnetic pulse: scan 3x3 area and mark a random mine before revealing
        if (this._magnetActive && directClick) {
            this._magnetActive = false;
            this.triggerMagneticPulse(x, y);
            return 'magnetPulse';
        }

        if (cell.mine) {
            if (this._collectedShields > 0) {
                this._collectedShields--;
                cell.mine = false;
                if (cell.distortion) cell.distortion = false;
                this._mineCount--;
                cell.state = CellState.Revealed;
                this.recalculateAllNumbers();
                return 'shielded';
            }
            if (cell.distortion) {
                return this.triggerDistortionMine(x, y);
            }
            this._gameOver = true;
            this.revealAll();
            return 'mine';
        }

        // Collect power-ups only on direct user click (not flood fill)
        let pickedShield = false;
        if (directClick && cell.shield) {
            cell.shield = false;
            this._collectedShields++;
            pickedShield = true;
        }

        let pickedMagnet = false;
        if (directClick && cell.magnet) {
            cell.magnet = false;
            this._collectedMagnets++;
            this._magnetActive = true;
            pickedMagnet = true;
        }

        this.revealDepth++;
        this.bfsFloodFill(x, y, cell);

        if (this.checkWin()) {
            this._gameOver = true;
            this.revealDepth--;
            return 'win';
        }

        this.revealDepth--;

        if (this.revealDepth === 0) {
            if (this.skipNextMove) {
                this.skipNextMove = false;
            } else {
                this._moveCount++;
                this.tickMutationZone();
                this.moveMovingMines();
                if (this.checkWin()) {
                    this._gameOver = true;
                    return 'win';
                }
            }
        }

        if (pickedMagnet) return 'magnet';
        if (pickedShield) return 'shield';

        // Nomad: move avatar to revealed cell
        if (this._nomadEnabled && directClick && this._nomadPos) {
            this.pushTrail(this._nomadPos.x, this._nomadPos.y);
            this._nomadPos = { x, y };
        }

        return 'safe';
    }

    public chordReveal(x: number, y: number): ResultType {
        if (this._gameOver) return 'already';
        const cell = this._cells[y][x];
        if (cell.state !== CellState.Revealed) return 'already';

        // In mutation zone, use adjacentSafe for chord check
        const isMutated = cell.mutated;
        if (isMutated) {
            if (cell.adjacentSafe === 0) return 'already';
        } else {
            const displayedMines = cell.fuzzy
                ? Math.max(1, Math.min(8, cell.adjacentMines + cell.fuzzyOffset))
                : cell.adjacentMines;
            if (displayedMines === 0) return 'already';
        }

        let flagCount = 0;
        this.forEachNeighbor(x, y, (nx, ny) => {
            if (this._cells[ny][nx].state === CellState.Flagged) flagCount++;
        });
        const effectiveMines = cell.fuzzy && !cell.mutated
            ? Math.max(1, Math.min(8, cell.adjacentMines + cell.fuzzyOffset))
            : cell.adjacentMines;
        if (flagCount !== effectiveMines) return 'already';

        this.revealDepth++;

        let hitMine = false;
        let hitDistortion = false;
        let hitShielded = false;
        let won = false;
        this.forEachNeighbor(x, y, (nx, ny) => {
            if (this._cells[ny][nx].state === CellState.Hidden) {
                const r = this.reveal(nx, ny);
                if (r === 'mine') hitMine = true;
                if (r === 'distortion') hitDistortion = true;
                if (r === 'shielded') hitShielded = true;
                if (r === 'win') won = true;
            }
        });

        this.revealDepth--;

        if (hitMine) return 'mine';
        if (won) return 'win';

        if (this.revealDepth === 0) {
            this._moveCount++;
            this.tickMutationZone();
            this.moveMovingMines();
            if (this.checkWin()) {
                this._gameOver = true;
                return 'win';
            }
        }

        if (hitDistortion) return 'distortion';
        if (hitShielded) return 'shielded';
        return 'safe';
    }

    public toggleFlag(x: number, y: number) {
        if (this._gameOver) return;
        if (this._nomadEnabled && !this.isNomadAdjacent(x, y)) return;
        const cell = this._cells[y][x];
        if (cell.state === CellState.Hidden) {
            cell.state = CellState.Flagged;
        } else if (cell.state === CellState.Flagged) {
            cell.state = CellState.Hidden;
        }
    }

    public insightReveal(x: number, y: number): ResultType {
        if (this._gameOver) return 'already';
        if (this._insightCharges <= 0) return 'already';
        if (this._nomadEnabled && !this.isNomadAdjacent(x, y)) return 'tooFar';
        const cell = this._cells[y][x];
        if (cell.state !== CellState.Hidden) return 'already';

        if (this.firstClick) {
            this.placeMines(x, y);
            this.firstClick = false;
            this.skipNextMove = true;
            if (this._nomadEnabled) this._nomadPos = { x, y };
        }

        this._insightCharges--;

        if (cell.mine) {
            cell.state = CellState.Flagged;
            this.addRandomMine(x, y);
            return 'insightMine';
        }

        // Safe cell: normal reveal with flood fill
        this.revealDepth++;
        this.bfsFloodFill(x, y, cell);

        if (this.checkWin()) {
            this._gameOver = true;
            this.revealDepth--;
            this.addRandomMine(x, y);
            return 'win';
        }

        this.revealDepth--;

        if (this.revealDepth === 0) {
            if (this.skipNextMove) {
                this.skipNextMove = false;
            } else {
                this._moveCount++;
                this.tickMutationZone();
                this.moveMovingMines();
                if (this.checkWin()) {
                    this._gameOver = true;
                    this.addRandomMine(x, y);
                    return 'win';
                }
            }
        }

        this.addRandomMine(x, y);
        return 'insightSafe';
    }

    private addRandomMine(excludeX: number, excludeY: number) {
        const candidates = this.collectCells((c, x, y) =>
            !c.mine && c.state === CellState.Hidden &&
            !(x === excludeX && y === excludeY));
        if (candidates.length === 0) return;
        this.shuffle(candidates);
        const target = candidates[0];
        this._cells[target.y][target.x].mine = true;
        this._mineCount++;
        this.recalculateAllNumbers();
    }

    // ── Nomad Actions ────────────────────────────────────────

    public nomadMove(x: number, y: number, freeStep = false): ResultType {
        if (!this._nomadEnabled || !this._nomadPos || this._gameOver) return 'already';
        const cell = this._cells[y][x];
        if (cell.state !== CellState.Revealed) return 'already';
        if (!freeStep) {
            if (this._staminaMax > 0 && this._stamina <= 0) return 'noStamina';
            if (this._staminaMax > 0) this._stamina--;
        }
        this._nomadPos = { x, y };
        return 'nomadMove';
    }

    public pushTrail(x: number, y: number) {
        this._trail.push({ x, y });
        if (this._trail.length > Board.TRAIL_MAX) this._trail.shift();
    }

    public clearTrails() {
        this._trail = [];
    }

    /** BFS shortest path through revealed cells from current nomadPos to (tx,ty). Returns array of {x,y} steps (excluding start, including target), or empty if unreachable. */
    public nomadFindPath(tx: number, ty: number): { x: number; y: number }[] {
        if (!this._nomadPos) return [];
        const sx = this._nomadPos.x;
        const sy = this._nomadPos.y;
        if (sx === tx && sy === ty) return [];

        const key = (x: number, y: number) => y * this._width + x;
        const visited = new Set<number>();
        const parent = new Map<number, number>();
        const queue: number[] = [];
        const startKey = key(sx, sy);
        const targetKey = key(tx, ty);
        visited.add(startKey);
        queue.push(startKey);

        // Prefer cardinal directions first, then diagonals
        const dirs = [
            [0, -1], [0, 1], [-1, 0], [1, 0],  // cardinal
            [-1, -1], [1, -1], [-1, 1], [1, 1],  // diagonal
        ];

        while (queue.length > 0) {
            const cur = queue.shift()!;
            const cx = cur % this._width;
            const cy = (cur - cx) / this._width;
            for (const [dx, dy] of dirs) {
                    const nx = cx + dx;
                    const ny = cy + dy;
                    if (nx < 0 || nx >= this._width || ny < 0 || ny >= this._height) continue;
                    const nk = key(nx, ny);
                    if (visited.has(nk)) continue;
                    if (this._cells[ny][nx].state !== CellState.Revealed) continue;
                    visited.add(nk);
                    parent.set(nk, cur);
                    if (nk === targetKey) {
                        // Reconstruct path
                        const path: { x: number; y: number }[] = [];
                        let k = targetKey;
                        while (k !== startKey) {
                            const px = k % this._width;
                            const py = (k - px) / this._width;
                            path.push({ x: px, y: py });
                            k = parent.get(k)!;
                        }
                        path.reverse();
                        return path;
                    }
                    queue.push(nk);
            }
        }
        return [];
    }

    public nomadTeleport(x: number, y: number): ResultType {
        if (!this._nomadEnabled || this._gameOver) return 'already';
        if (this._teleportCharges <= 0) return 'already';
        const cell = this._cells[y][x];
        if (cell.state !== CellState.Revealed) return 'already';
        this._teleportCharges--;
        this._nomadPos = { x, y };
        this.clearTrails();
        return 'nomadTeleport';
    }

    public nomadTunnelTravel(x: number, y: number): ResultType {
        if (!this._nomadEnabled || this._gameOver) return 'already';
        const cell = this._cells[y][x];
        if (cell.state !== CellState.Revealed) return 'already';
        this._nomadPos = { x, y };
        this.clearTrails();
        return 'nomadTunnel';
    }

    public addStamina(amount: number) {
        if (this._staminaMax > 0) {
            this._stamina = Math.min(this._staminaMax * 2, this._stamina + amount);
        }
    }

    public countRevealedCells(): number {
        let count = 0;
        for (let y = 0; y < this._height; y++)
            for (let x = 0; x < this._width; x++)
                if (this._cells[y][x].state === CellState.Revealed) count++;
        return count;
    }

    public getTunnelPartner(x: number, y: number): { x: number; y: number } | null {
        const cell = this._cells[y][x];
        if (cell.tunnel === 0) return null;
        for (const pair of this._tunnelPairs) {
            if (pair[0].x === x && pair[0].y === y) return pair[1];
            if (pair[1].x === x && pair[1].y === y) return pair[0];
        }
        return null;
    }

    // ── Placement ──────────────────────────────────────────

    private placeMines(safeX: number, safeY: number) {
        let placed = 0;
        while (placed < this._mineCount) {
            const x = Math.floor(Math.random() * this._width);
            const y = Math.floor(Math.random() * this._height);
            if (this._cells[y][x].mine) continue;
            if (Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1) continue;
            this._cells[y][x].mine = true;
            placed++;
        }
        this.calculateNumbers();
        this.placeDistortionMines();
        this.placeShields(safeX, safeY);
        this.placeMagnets(safeX, safeY);
        this.placeTunnels();
        this.placeFuzzyZone();
    }

    private placeDistortionMines() {
        if (this._distortionMineCount === 0) return;
        const realMines = this.collectCells(c => c.mine && !c.distortion);
        this.shuffle(realMines);
        const count = Math.min(this._distortionMineCount, realMines.length);
        for (let i = 0; i < count; i++) {
            this._cells[realMines[i].y][realMines[i].x].distortion = true;
        }
    }

    private placeShields(safeX: number, safeY: number) {
        if (this._shieldCount === 0) return;
        const candidates = this.collectCells((c, x, y) =>
            !c.mine && !(Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1));
        this.shuffle(candidates);
        const count = Math.min(this._shieldCount, candidates.length);
        for (let i = 0; i < count; i++) {
            this._cells[candidates[i].y][candidates[i].x].shield = true;
        }
    }

    private placeMagnets(safeX: number, safeY: number) {
        if (this._magnetCount === 0) return;
        const candidates = this.collectCells((c, x, y) =>
            !c.mine && !c.shield && !(Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1));
        this.shuffle(candidates);
        const count = Math.min(this._magnetCount, candidates.length);
        for (let i = 0; i < count; i++) {
            this._cells[candidates[i].y][candidates[i].x].magnet = true;
        }
    }

    // ── Mechanics ──────────────────────────────────────────

    private triggerDistortionMine(x: number, y: number): 'distortion' {
        const cell = this._cells[y][x];
        cell.mine = false;
        cell.distortion = false;
        cell.state = CellState.Revealed;
        this._mineCount--;

        for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
                if (dx === 0 && dy === 0) continue;
                const nx = x + dx;
                const ny = y + dy;
                if (nx < 0 || nx >= this._width || ny < 0 || ny >= this._height) continue;
                const neighbor = this._cells[ny][nx];
                if (neighbor.state === CellState.Hidden && !neighbor.mine) {
                    neighbor.confused = true;
                }
            }
        }

        this.recalculateAllNumbers();
        this._triggeredDistortions++;
        return 'distortion';
    }

    private triggerMagneticPulse(x: number, y: number) {
        const mines: { x: number; y: number }[] = [];
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx;
                const ny = y + dy;
                if (nx < 0 || nx >= this._width || ny < 0 || ny >= this._height) continue;
                const c = this._cells[ny][nx];
                if (c.mine && c.state === CellState.Hidden && !c.magnetMarked) {
                    mines.push({ x: nx, y: ny });
                }
            }
        }
        if (mines.length > 0) {
            const pick = mines[Math.floor(Math.random() * mines.length)];
            this._cells[pick.y][pick.x].magnetMarked = true;
        }
    }

    private moveMovingMines() {
        if (this._movingMineCount === 0) return;

        const allMines = this.collectCells(c =>
            c.mine && !c.distortion && !c.magnetMarked && c.state === CellState.Hidden);

        if (allMines.length === 0) return;

        // Filter out isolated mines
        const eligible = allMines.filter(({ x, y }) => {
            let hasRevealedNeighbor = false;
            let allOnes = true;
            this.forEachNeighbor(x, y, (nx, ny) => {
                const n = this._cells[ny][nx];
                if (n.state === CellState.Revealed && !n.mine) {
                    hasRevealedNeighbor = true;
                    if (n.adjacentMines !== 1) allOnes = false;
                }
            });
            return !(hasRevealedNeighbor && allOnes);
        });

        if (eligible.length === 0) return;

        this.shuffle(eligible);
        const toMove = eligible.slice(0, Math.min(this._movingMineCount, eligible.length));

        let candidates = this.collectCells((c, x, y) => {
            if (c.mine || c.state !== CellState.Hidden) return false;
            let neighborMines = 0;
            this.forEachNeighbor(x, y, (nx, ny) => {
                if (this._cells[ny][nx].mine) neighborMines++;
            });
            return neighborMines < 3;
        });
        if (candidates.length === 0) {
            candidates = this.collectCells(c => !c.mine && c.state === CellState.Hidden);
        }
        if (candidates.length === 0) return;
        this.shuffle(candidates);

        let ci = 0;
        for (let mi = 0; mi < toMove.length && ci < candidates.length; mi++) {
            const old = toMove[mi];
            const dest = candidates[ci++];
            this._cells[old.y][old.x].mine = false;
            this._cells[dest.y][dest.x].mine = true;
        }

        this.recalculateAllNumbers();
    }

    // ── Helpers ────────────────────────────────────────────

    private bfsFloodFill(x: number, y: number, startCell: Cell) {
        const queue: [number, number][] = [[x, y]];
        let idx = 0;
        startCell.state = CellState.Revealed;

        const tunnelsFound: [number, number][] = [];
        if (startCell.tunnel > 0) tunnelsFound.push([x, y]);

        while (idx < queue.length) {
            const [cx, cy] = queue[idx++];
            const current = this._cells[cy][cx];

            // In mutation zone: expand when adjacentSafe === totalNeighbors (all neighbors safe)
            // Outside: expand when adjacentMines === 0
            const shouldExpand = current.mutated
                ? current.adjacentSafe === this.countNeighbors(cx, cy)
                : current.adjacentMines === 0;

            if (shouldExpand) {
                this.forEachNeighbor(cx, cy, (nx, ny) => {
                    const neighbor = this._cells[ny][nx];
                    if (neighbor.state === CellState.Hidden && !neighbor.mine) {
                        neighbor.state = CellState.Revealed;
                        if (neighbor.tunnel > 0) tunnelsFound.push([nx, ny]);
                        queue.push([nx, ny]);
                    }
                });
            }
        }

        // Auto-reveal tunnel partners
        for (const [tx, ty] of tunnelsFound) {
            this.revealTunnelPartner(tx, ty);
        }
    }

    private countNeighbors(x: number, y: number): number {
        let count = 0;
        this.forEachNeighbor(x, y, () => { count++; });
        return count;
    }

    private calculateNumbers() {
        for (let y = 0; y < this._height; y++) {
            for (let x = 0; x < this._width; x++) {
                if (this._cells[y][x].mine) continue;
                let mineCount = 0;
                let safeCount = 0;
                this.forEachNeighbor(x, y, (nx, ny) => {
                    if (this._cells[ny][nx].mine) mineCount++;
                    else safeCount++;
                });
                this._cells[y][x].adjacentMines = mineCount;
                this._cells[y][x].adjacentSafe = safeCount;
            }
        }
    }

    private recalculateAllNumbers() {
        this.calculateNumbers();
        this.markMutatedCells();
    }

    private markMutatedCells() {
        for (let y = 0; y < this._height; y++) {
            for (let x = 0; x < this._width; x++) {
                this._cells[y][x].mutated = this.isInMutationZone(x, y);
            }
        }
    }

    private isInMutationZone(x: number, y: number): boolean {
        if (!this._mutationZone) return false;
        const { cx, cy, radius } = this._mutationZone;
        return Math.abs(x - cx) <= radius && Math.abs(y - cy) <= radius;
    }

    private tickMutationZone() {
        if (!this._mutationZoneEnabled) return;

        const ACTIVATE_AT = 15;
        const GROW_EVERY = 5;
        const MAX_RADIUS = 4; // 9x9

        if (!this._mutationZone) {
            // Activate at move 15
            if (this._moveCount >= ACTIVATE_AT) {
                const revealed = this.collectCells(c => c.state === CellState.Revealed && !c.mine);
                if (revealed.length === 0) return;
                this.shuffle(revealed);
                const center = revealed[0];
                this._mutationZone = { cx: center.x, cy: center.y, radius: 1 };
                this.markMutatedCells();
                this.recalculateAllNumbers();
            }
        } else {
            // Grow every GROW_EVERY moves after activation
            const movesAfterActivation = this._moveCount - ACTIVATE_AT;
            if (movesAfterActivation > 0 && movesAfterActivation % GROW_EVERY === 0) {
                if (this._mutationZone.radius < MAX_RADIUS) {
                    this._mutationZone.radius++;
                    this.markMutatedCells();
                    this.recalculateAllNumbers();
                }
            }
        }
    }

    private forEachNeighbor(x: number, y: number, fn: (nx: number, ny: number) => void) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                const nx = x + dx;
                const ny = y + dy;
                if (nx >= 0 && nx < this._width && ny >= 0 && ny < this._height) {
                    fn(nx, ny);
                }
            }
        }
    }

    private checkWin(): boolean {
        for (let y = 0; y < this._height; y++) {
            for (let x = 0; x < this._width; x++) {
                const cell = this._cells[y][x];
                if (!cell.mine && cell.state !== CellState.Revealed) return false;
            }
        }
        return true;
    }

    private revealAll() {
        for (let y = 0; y < this._height; y++) {
            for (let x = 0; x < this._width; x++) {
                this._cells[y][x].state = CellState.Revealed;
            }
        }
    }

    private collectCells(predicate: (c: Cell, x: number, y: number) => boolean): { x: number; y: number }[] {
        const result: { x: number; y: number }[] = [];
        for (let y = 0; y < this._height; y++) {
            for (let x = 0; x < this._width; x++) {
                if (predicate(this._cells[y][x], x, y)) result.push({ x, y });
            }
        }
        return result;
    }

    // ── Tunnel Placement ───────────────────────────────────

    private placeTunnels() {
        if (this._tunnelPairCount === 0) return;

        const midX = Math.floor(this._width / 2);
        const midY = Math.floor(this._height / 2);

        // Divide board into 4 quadrants
        const quadrants: { x: number; y: number }[][] = [[], [], [], []];
        for (let y = 0; y < this._height; y++) {
            for (let x = 0; x < this._width; x++) {
                const c = this._cells[y][x];
                if (c.mine || c.shield || c.magnet) continue;
                const qi = (y < midY ? 0 : 2) + (x < midX ? 0 : 1);
                quadrants[qi].push({ x, y });
            }
        }

        // Shuffle each quadrant's candidates
        quadrants.forEach(q => this.shuffle(q));

        // Shuffle quadrant assignment so pairs aren't always the same diagonals
        const qIndices = [0, 1, 2, 3];
        this.shuffle(qIndices);

        // Pair 1: qIndices[0] ↔ qIndices[1], Pair 2: qIndices[2] ↔ qIndices[3]
        const pairAssignments: [number, number][] = [
            [qIndices[0], qIndices[1]],
            [qIndices[2], qIndices[3]],
        ];

        for (let p = 0; p < Math.min(this._tunnelPairCount, 2); p++) {
            const [q1, q2] = pairAssignments[p];
            if (quadrants[q1].length === 0 || quadrants[q2].length === 0) continue;

            const pos1 = quadrants[q1][0];
            const pos2 = quadrants[q2][0];

            this._cells[pos1.y][pos1.x].tunnel = p + 1;
            this._cells[pos2.y][pos2.x].tunnel = p + 1;

            this._tunnelPairs.push([pos1, pos2]);
        }
    }

    public revealTunnelPartner(x: number, y: number) {
        const partner = this.getTunnelPartner(x, y);
        if (!partner) return;
        const partnerCell = this._cells[partner.y][partner.x];
        if (partnerCell.state === CellState.Revealed) return;
        partnerCell.state = CellState.Revealed;
        // Do NOT flood fill from partner — surroundings stay hidden
    }

    // ── Fuzzy Zone Placement ───────────────────────────────

    private placeFuzzyZone() {
        if (this._fuzzyZoneSize === 0) return;

        const size = this._fuzzyZoneSize;
        const maxX = this._width - size;
        const maxY = this._height - size;
        if (maxX < 0 || maxY < 0) return;

        const zx = Math.floor(Math.random() * (maxX + 1));
        const zy = Math.floor(Math.random() * (maxY + 1));

        this._fuzzyZone = { x: zx, y: zy, size };

        for (let dy = 0; dy < size; dy++) {
            for (let dx = 0; dx < size; dx++) {
                const cell = this._cells[zy + dy][zx + dx];
                cell.fuzzy = true;
                cell.fuzzyOffset = Math.random() < 0.5 ? -1 : 1;
            }
        }
    }

    private shuffle<T>(arr: T[]) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }
}
