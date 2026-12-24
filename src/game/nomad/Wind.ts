import type { Random } from '../../types/game';

const directions = ['North', 'East', 'South', 'West'] as const;
export type Direction = typeof directions[number];

export function stepCost(dx: number, dy: number, wind: Direction | null) {
    if (!wind || (dx && dy)) return 1;
    const along = wind === 'East' ? dx : wind === 'West' ? -dx : wind === 'South' ? dy : -dy;
    return 1 - along;
}

/** A committed command uses one wind direction, regardless of path length. */
export class Wind {
    private current: Direction | null = null;
    remaining = 0;

    constructor(readonly interval: number, private readonly random: Random) {}

    get direction() { return this.current; }

    advance() {
        if (!this.interval) return;
        if (this.remaining > 1) {
            this.remaining--;
            return;
        }
        const choices = directions.filter(direction => direction !== this.direction);
        this.current = choices[Math.floor(this.random() * choices.length)];
        this.remaining = this.interval;
    }
}
