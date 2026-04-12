export enum CellState {
  Hidden,
  Revealed,
  Flagged,
}

export interface Cell {
  mine: boolean;
  adjacentMines: number;
  state: CellState;
}

export class Board {
  readonly width: number;
  readonly height: number;
  readonly mineCount: number;
  readonly movingMineCount: number;
  cells: Cell[][] = [];
  gameOver = false;
  private firstClick = true;
  private revealDepth = 0;
  private skipNextMove = false;

  constructor(width: number, height: number, mineCount: number, movingMines = 0) {
    this.width = width;
    this.height = height;
    this.mineCount = mineCount;
    this.movingMineCount = movingMines;
    this.reset();
  }

  reset() {
    this.firstClick = true;
    this.gameOver = false;
    this.cells = [];
    for (let y = 0; y < this.height; y++) {
      this.cells[y] = [];
      for (let x = 0; x < this.width; x++) {
        this.cells[y][x] = { mine: false, adjacentMines: 0, state: CellState.Hidden };
      }
    }
  }

  private placeMines(safeX: number, safeY: number) {
    let placed = 0;
    while (placed < this.mineCount) {
      const x = Math.floor(Math.random() * this.width);
      const y = Math.floor(Math.random() * this.height);
      if (this.cells[y][x].mine) continue;
      if (Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1) continue;
      this.cells[y][x].mine = true;
      placed++;
    }
    this.calculateNumbers();
  }

  private calculateNumbers() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.cells[y][x].mine) continue;
        let count = 0;
        this.forEachNeighbor(x, y, (nx, ny) => {
          if (this.cells[ny][nx].mine) count++;
        });
        this.cells[y][x].adjacentMines = count;
      }
    }
  }

  private forEachNeighbor(x: number, y: number, fn: (nx: number, ny: number) => void) {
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

  reveal(x: number, y: number): 'mine' | 'safe' | 'win' | 'already' {
    if (this.gameOver) return 'already';

    const cell = this.cells[y][x];
    if (cell.state !== CellState.Hidden) return 'already';

    if (this.firstClick) {
      this.placeMines(x, y);
      this.firstClick = false;
      this.skipNextMove = true;
    }

    if (cell.mine) {
      this.gameOver = true;
      this.revealAll();
      return 'mine';
    }

    this.revealDepth++;

    // BFS flood fill
    const queue: [number, number][] = [[x, y]];
    let idx = 0;
    cell.state = CellState.Revealed;

    while (idx < queue.length) {
      const [cx, cy] = queue[idx++];
      const current = this.cells[cy][cx];

      if (current.adjacentMines === 0) {
        this.forEachNeighbor(cx, cy, (nx, ny) => {
          const neighbor = this.cells[ny][nx];
          if (neighbor.state === CellState.Hidden && !neighbor.mine) {
            neighbor.state = CellState.Revealed;
            queue.push([nx, ny]);
          }
        });
      }
    }

    if (this.checkWin()) {
      this.gameOver = true;
      this.revealDepth--;
      return 'win';
    }

    this.revealDepth--;

    // Move moving mines only at the top-level reveal (not during chord sub-reveals)
    if (this.revealDepth === 0) {
      if (this.skipNextMove) {
        this.skipNextMove = false;
      } else {
        this.moveMovingMines();

        // Re-check win after mines moved
        if (this.checkWin()) {
          this.gameOver = true;
          return 'win';
        }
      }
    }

    return 'safe';
  }

  chordReveal(x: number, y: number): 'mine' | 'safe' | 'win' | 'already' {
    if (this.gameOver) return 'already';
    const cell = this.cells[y][x];
    if (cell.state !== CellState.Revealed || cell.adjacentMines === 0) return 'already';

    let flagCount = 0;
    this.forEachNeighbor(x, y, (nx, ny) => {
      if (this.cells[ny][nx].state === CellState.Flagged) flagCount++;
    });

    if (flagCount !== cell.adjacentMines) return 'already';

    this.revealDepth++;

    let hitMine = false;
    let won = false;
    this.forEachNeighbor(x, y, (nx, ny) => {
      if (this.cells[ny][nx].state === CellState.Hidden) {
        const r = this.reveal(nx, ny);
        if (r === 'mine') hitMine = true;
        if (r === 'win') won = true;
      }
    });

    this.revealDepth--;

    if (hitMine) return 'mine';
    if (won) return 'win';

    // Move mines once after all chord sub-reveals are done
    if (this.revealDepth === 0) {
      this.moveMovingMines();

      if (this.checkWin()) {
        this.gameOver = true;
        return 'win';
      }
    }

    return 'safe';
  }

  toggleFlag(x: number, y: number) {
    if (this.gameOver) return;
    const cell = this.cells[y][x];
    if (cell.state === CellState.Hidden) {
      cell.state = CellState.Flagged;
    } else if (cell.state === CellState.Flagged) {
      cell.state = CellState.Hidden;
    }
  }

  private checkWin(): boolean {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.cells[y][x];
        if (!cell.mine && cell.state !== CellState.Revealed) return false;
      }
    }
    return true;
  }

  /** Move N random mines to random hidden, non-mine cells. Called after reveal resolves. */
  private moveMovingMines() {
    if (this.movingMineCount === 0) return;

    // Collect all mines that are still hidden (not revealed/flagged)
    const allMines: { x: number; y: number }[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.cells[y][x].mine && this.cells[y][x].state === CellState.Hidden) {
          allMines.push({ x, y });
        }
      }
    }

    if (allMines.length === 0) return;

    // Filter out "isolated" mines: if all revealed neighbors show 1,
    // this mine is the sole contributor — moving it would make the game too easy.
    const eligible = allMines.filter(({ x, y }) => {
      let hasRevealedNeighbor = false;
      let allOnes = true;
      this.forEachNeighbor(x, y, (nx, ny) => {
        const n = this.cells[ny][nx];
        if (n.state === CellState.Revealed && !n.mine) {
          hasRevealedNeighbor = true;
          if (n.adjacentMines !== 1) allOnes = false;
        }
      });
      // Skip this mine if it has revealed neighbors and ALL of them show 1
      return !(hasRevealedNeighbor && allOnes);
    });

    if (eligible.length === 0) return;

    // Shuffle and pick N mines to move
    for (let i = eligible.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [eligible[i], eligible[j]] = [eligible[j], eligible[i]];
    }
    const toMove = eligible.slice(0, Math.min(this.movingMineCount, eligible.length));

    // Collect all valid destination candidates (hidden & not a mine & not flagged)
    const candidates: { x: number; y: number }[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const c = this.cells[y][x];
        if (!c.mine && c.state === CellState.Hidden) {
          candidates.push({ x, y });
        }
      }
    }

    if (candidates.length === 0) return;

    // Shuffle candidates
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    let ci = 0;
    for (let mi = 0; mi < toMove.length && ci < candidates.length; mi++) {
      const old = toMove[mi];
      const dest = candidates[ci++];

      // Remove mine from old position
      this.cells[old.y][old.x].mine = false;

      // Place mine at new position
      this.cells[dest.y][dest.x].mine = true;
    }

    // Recalculate ALL numbers (simple & correct)
    this.recalculateAllNumbers();
  }

  /** Recalculate adjacentMines for every non-mine cell. */
  private recalculateAllNumbers() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.cells[y][x].mine) continue;
        let count = 0;
        this.forEachNeighbor(x, y, (nx, ny) => {
          if (this.cells[ny][nx].mine) count++;
        });
        this.cells[y][x].adjacentMines = count;
      }
    }
  }

  revealAll() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        this.cells[y][x].state = CellState.Revealed;
      }
    }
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
}
