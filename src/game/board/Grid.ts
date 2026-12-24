import { CellState, type Cell, type Position, type Random } from '../../types/game';

function emptyCell(): Cell {
    return {
        mine: false, distortion: false, confused: false, shield: false, magnet: false,
        magnetMarked: false, mutated: false, adjacentMines: 0, adjacentSafe: 0,
        state: CellState.Hidden, tunnel: 0, fuzzy: false, fuzzyOffset: 0,
    };
}

export class Grid {
    readonly cells: Cell[][];
    readonly tunnelPairs: [Position, Position][] = [];
    fuzzyZone: (Position & { size: number }) | null = null;

    constructor(readonly width: number, readonly height: number, readonly random: Random) {
        this.cells = Array.from({ length: height }, () => Array.from({ length: width }, emptyCell));
    }

    get flagCount(): number {
        let count = 0;
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.cells[y][x].state === CellState.Flagged) count++;
            }
        }
        return count;
    }

    countRevealedCells(): number {
        let count = 0;
        for (let y = 0; y < this.height; y++)
            for (let x = 0; x < this.width; x++)
                if (this.cells[y][x].state === CellState.Revealed) count++;
        return count;
    }

    getTunnelPartner(x: number, y: number): Position | null {
        const cell = this.cells[y][x];
        if (cell.tunnel === 0) return null;
        for (const pair of this.tunnelPairs) {
            if (pair[0].x === x && pair[0].y === y) return pair[1];
            if (pair[1].x === x && pair[1].y === y) return pair[0];
        }
        return null;
    }

    floodFill(x: number, y: number) {
        const startCell = this.cells[y][x];
        const queue: [number, number][] = [[x, y]];
        let idx = 0;
        startCell.state = CellState.Revealed;

        const tunnelsFound: [number, number][] = [];
        if (startCell.tunnel > 0) tunnelsFound.push([x, y]);

        while (idx < queue.length) {
            const [cx, cy] = queue[idx++];
            const current = this.cells[cy][cx];

            // In mutation zone: expand when adjacentSafe === totalNeighbors (all neighbors safe)
            // Outside: expand when adjacentMines === 0
            const shouldExpand = current.mutated
                ? current.adjacentSafe === this.countNeighbors(cx, cy)
                : current.adjacentMines === 0;

            if (shouldExpand) {
                this.forEachNeighbor(cx, cy, (nx, ny) => {
                    const neighbor = this.cells[ny][nx];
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

    countNeighbors(x: number, y: number): number {
        let count = 0;
        this.forEachNeighbor(x, y, () => { count++; });
        return count;
    }

    calculateNumbers() {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.cells[y][x].mine) continue;
                let mineCount = 0;
                let safeCount = 0;
                this.forEachNeighbor(x, y, (nx, ny) => {
                    if (this.cells[ny][nx].mine) mineCount++;
                    else safeCount++;
                });
                this.cells[y][x].adjacentMines = mineCount;
                this.cells[y][x].adjacentSafe = safeCount;
            }
        }
    }

    forEachNeighbor(x: number, y: number, fn: (nx: number, ny: number) => void) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                const nx = x + dx;
                const ny = y + dy;
                if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
                    fn(nx, ny);
                }
            }
        }
    }

    checkWin(): boolean {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                const cell = this.cells[y][x];
                if (!cell.mine && cell.state !== CellState.Revealed) return false;
            }
        }
        return true;
    }

    revealAll() {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                this.cells[y][x].state = CellState.Revealed;
            }
        }
    }

    collectCells(predicate: (c: Cell, x: number, y: number) => boolean): Position[] {
        const result: Position[] = [];
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (predicate(this.cells[y][x], x, y)) result.push({ x, y });
            }
        }
        return result;
    }

    revealTunnelPartner(x: number, y: number) {
        const partner = this.getTunnelPartner(x, y);
        if (!partner) return;
        const partnerCell = this.cells[partner.y][partner.x];
        if (partnerCell.mine || partnerCell.state === CellState.Revealed) return;
        partnerCell.state = CellState.Revealed;
    }

    shuffle<T>(arr: T[]) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(this.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }
}
