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

    constructor(width: number, height: number, mineCount: number, movingMines = 0, distortionMines = 0, shields = 0, magnets = 0, insights = 0, mutationZone = false, nomad = false, teleports = 0) {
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
        this._cells = [];
        for (let y = 0; y < this._height; y++) {
            this._cells[y] = [];
            for (let x = 0; x < this._width; x++) {
                this._cells[y][x] = {
                    mine: false, distortion: false, confused: false,
                    shield: false, magnet: false, magnetMarked: false,
                    mutated: false, adjacentMines: 0, adjacentSafe: 0,
                    state: CellState.Hidden,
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
            if (cell.adjacentMines === 0) return 'already';
        }

        let flagCount = 0;
        this.forEachNeighbor(x, y, (nx, ny) => {
            if (this._cells[ny][nx].state === CellState.Flagged) flagCount++;
        });
        if (flagCount !== cell.adjacentMines) return 'already';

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

    public nomadMove(x: number, y: number): ResultType {
        if (!this._nomadEnabled || !this._nomadPos || this._gameOver) return 'already';
        const cell = this._cells[y][x];
        if (cell.state !== CellState.Revealed) return 'already';
        this._nomadPos = { x, y };
        return 'nomadMove';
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

        while (queue.length > 0) {
            const cur = queue.shift()!;
            const cx = cur % this._width;
            const cy = (cur - cx) / this._width;
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (dx === 0 && dy === 0) continue;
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
        return 'nomadTeleport';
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
                        queue.push([nx, ny]);
                    }
                });
            }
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

    private shuffle<T>(arr: T[]) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }
}
