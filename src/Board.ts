export enum CellState {
  Hidden,
  Revealed,
  Flagged,
}

export interface Cell {
  mine: boolean;
  distortion: boolean;
  confused: boolean;
  shield: boolean;
  magnet: boolean;
  magnetMarked: boolean;
  adjacentMines: number;
  state: CellState;
}

export class Board {
  private readonly _width: number;
  private readonly _height: number;
  private readonly _movingMineCount: number;
  private readonly _distortionMineCount: number;
  private readonly _shieldCount: number;
  private readonly _magnetCount: number;
  private _cells: Cell[][] = [];
  private _collectedShields = 0;
  private _collectedMagnets = 0;
  private _magnetActive = false;
  private _triggeredDistortions = 0;
  private _gameOver = false;
  private _mineCount: number;
  private firstClick = true;
  private revealDepth = 0;
  private skipNextMove = false;

  constructor(width: number, height: number, mineCount: number, movingMines = 0, distortionMines = 0, shields = 0, magnets = 0) {
    this._width = width;
    this._height = height;
    this._mineCount = mineCount;
    this._movingMineCount = movingMines;
    this._distortionMineCount = distortionMines;
    this._shieldCount = shields;
    this._magnetCount = magnets;
    this.reset();
  }

  public devInit() {
    this.placeMines(0, 0);
    this.firstClick = false;
  }

  public get width(): number { return this._width; }
  public get height(): number { return this._height; }
  public get movingMineCount(): number { return this._movingMineCount; }
  public get distortionMineCount(): number { return this._distortionMineCount; }
  public get shieldCount(): number { return this._shieldCount; }
  public get magnetCount(): number { return this._magnetCount; }
  public get cells(): Cell[][] { return this._cells; }
  public get collectedShields(): number { return this._collectedShields; }
  public get collectedMagnets(): number { return this._collectedMagnets; }
  public get magnetActive(): boolean { return this._magnetActive; }
  public get triggeredDistortions(): number { return this._triggeredDistortions; }
  public get gameOver(): boolean { return this._gameOver; }
  public get mineCount(): number { return this._mineCount; }

  public reset() {
    this.firstClick = true;
    this._gameOver = false;
    this._collectedShields = 0;
    this._collectedMagnets = 0;
    this._magnetActive = false;
    this._triggeredDistortions = 0;
    this._cells = [];
    for (let y = 0; y < this._height; y++) {
      this._cells[y] = [];
      for (let x = 0; x < this._width; x++) {
        this._cells[y][x] = { mine: false, distortion: false, confused: false, shield: false, magnet: false, magnetMarked: false, adjacentMines: 0, state: CellState.Hidden };
      }
    }
  }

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

  private placeShields(safeX: number, safeY: number) {
    if (this._shieldCount === 0) return;
    // Collect all non-mine, non-safe-zone cells
    const candidates: { x: number; y: number }[] = [];
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        if (this._cells[y][x].mine) continue;
        // Not in safe zone (first click area)
        if (Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1) continue;
        candidates.push({ x, y });
      }
    }
    // Shuffle
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const count = Math.min(this._shieldCount, candidates.length);
    for (let i = 0; i < count; i++) {
      this._cells[candidates[i].y][candidates[i].x].shield = true;
    }
  }

  private placeMagnets(safeX: number, safeY: number) {
    if (this._magnetCount === 0) return;
    const candidates: { x: number; y: number }[] = [];
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        const c = this._cells[y][x];
        if (c.mine || c.shield) continue;
        if (Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1) continue;
        candidates.push({ x, y });
      }
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const cnt = Math.min(this._magnetCount, candidates.length);
    for (let i = 0; i < cnt; i++) {
      this._cells[candidates[i].y][candidates[i].x].magnet = true;
    }
  }

  private placeDistortionMines() {
    if (this._distortionMineCount === 0) return;
    // Collect all real mines
    const realMines: { x: number; y: number }[] = [];
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        if (this._cells[y][x].mine && !this._cells[y][x].distortion) {
          realMines.push({ x, y });
        }
      }
    }
    // Shuffle
    for (let i = realMines.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [realMines[i], realMines[j]] = [realMines[j], realMines[i]];
    }
    // Mark N mines as distortion
    const count = Math.min(this._distortionMineCount, realMines.length);
    for (let i = 0; i < count; i++) {
      this._cells[realMines[i].y][realMines[i].x].distortion = true;
    }
  }

  private calculateNumbers() {
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        if (this._cells[y][x].mine) continue;
        let count = 0;
        this.forEachNeighbor(x, y, (nx, ny) => {
          if (this._cells[ny][nx].mine) count++;
        });
        this._cells[y][x].adjacentMines = count;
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

  public reveal(x: number, y: number, directClick = false): 'mine' | 'distortion' | 'safe' | 'win' | 'already' | 'shield' | 'shielded' | 'magnet' | 'magnetPulse' {
    if (this._gameOver) return 'already';

    const cell = this._cells[y][x];
    if (cell.state !== CellState.Hidden) return 'already';

    if (this.firstClick) {
      this.placeMines(x, y);
      this.firstClick = false;
      this.skipNextMove = true;
    }

    // Magnetic pulse: scan 3x3 area and mark a random mine before revealing
    if (this._magnetActive && directClick) {
      this._magnetActive = false;
      this.triggerMagneticPulse(x, y);
      // Don't reveal yet — just mark and return so player sees the result
      return 'magnetPulse';
    }

    if (cell.mine) {
      // If player has a shield, consume it regardless of distortion/real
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

    // Collect shield only on direct user click (not flood fill)
    let pickedShield = false;
    if (directClick && cell.shield) {
      cell.shield = false;
      this._collectedShields++;
      pickedShield = true;
    }

    // Collect magnet only on direct user click (not flood fill)
    let pickedMagnet = false;
    if (directClick && cell.magnet) {
      cell.magnet = false;
      this._collectedMagnets++;
      this._magnetActive = true;
      pickedMagnet = true;
    }

    this.revealDepth++;

    // BFS flood fill
    const queue: [number, number][] = [[x, y]];
    let idx = 0;
    cell.state = CellState.Revealed;

    while (idx < queue.length) {
      const [cx, cy] = queue[idx++];
      const current = this._cells[cy][cx];

      if (current.adjacentMines === 0) {
        this.forEachNeighbor(cx, cy, (nx, ny) => {
          const neighbor = this._cells[ny][nx];
          if (neighbor.state === CellState.Hidden && !neighbor.mine) {
            neighbor.state = CellState.Revealed;
            queue.push([nx, ny]);
          }
        });
      }
    }

    if (this.checkWin()) {
      this._gameOver = true;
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
          this._gameOver = true;
          return 'win';
        }
      }
    }

    if (pickedMagnet) return 'magnet';
    return pickedShield ? 'shield' : 'safe';
  }

  public chordReveal(x: number, y: number): 'mine' | 'distortion' | 'safe' | 'win' | 'already' | 'shield' | 'shielded' | 'magnet' | 'magnetPulse' {
    if (this._gameOver) return 'already';
    const cell = this._cells[y][x];
    if (cell.state !== CellState.Revealed || cell.adjacentMines === 0) return 'already';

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

    // Move mines once after all chord sub-reveals are done
    if (this.revealDepth === 0) {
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
    const cell = this._cells[y][x];
    if (cell.state === CellState.Hidden) {
      cell.state = CellState.Flagged;
    } else if (cell.state === CellState.Flagged) {
      cell.state = CellState.Hidden;
    }
  }

  private checkWin(): boolean {
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        const cell = this._cells[y][x];
        // Distortion mines that haven't been triggered yet still count as "mine" cells
        if (!cell.mine && cell.state !== CellState.Revealed) return false;
      }
    }
    return true;
  }

  /** Handle distortion mine trigger: remove mine, confuse nearby hidden cells, recalc numbers. */
  private triggerDistortionMine(x: number, y: number): 'distortion' {
    const cell = this._cells[y][x];

    // Remove the distortion mine
    cell.mine = false;
    cell.distortion = false;
    cell.state = CellState.Revealed;

    // Confuse nearby hidden (non-mine) cells in a radius of 2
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

    // Recalculate numbers since a mine was removed
    this.recalculateAllNumbers();

    this._triggeredDistortions++;
    return 'distortion';
  }

  /** Magnetic pulse: scan 3x3 area around (x,y) and magnetMark a random hidden mine. */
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

  /** Move N random mines to random hidden, non-mine cells. Called after reveal resolves. */
  private moveMovingMines() {
    if (this._movingMineCount === 0) return;

    // Collect all real (non-distortion) mines that are still hidden
    const allMines: { x: number; y: number }[] = [];
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        const c = this._cells[y][x];
        if (c.mine && !c.distortion && !c.magnetMarked && c.state === CellState.Hidden) {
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
        const n = this._cells[ny][nx];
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
    const toMove = eligible.slice(0, Math.min(this._movingMineCount, eligible.length));

    // Collect all valid destination candidates (hidden & not a mine & not flagged)
    const candidates: { x: number; y: number }[] = [];
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        const c = this._cells[y][x];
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
      this._cells[old.y][old.x].mine = false;

      // Place mine at new position
      this._cells[dest.y][dest.x].mine = true;
    }

    // Recalculate ALL numbers (simple & correct)
    this.recalculateAllNumbers();
  }

  /** Recalculate adjacentMines for every non-mine cell. */
  private recalculateAllNumbers() {
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        if (this._cells[y][x].mine) continue;
        let count = 0;
        this.forEachNeighbor(x, y, (nx, ny) => {
          if (this._cells[ny][nx].mine) count++;
        });
        this._cells[y][x].adjacentMines = count;
      }
    }
  }

  public triggerGameOver() {
    this._gameOver = true;
    this.revealAll();
  }

  private revealAll() {
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        this._cells[y][x].state = CellState.Revealed;
      }
    }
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
}
