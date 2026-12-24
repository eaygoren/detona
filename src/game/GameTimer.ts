import type { ResultType } from '../types/game';

export class GameTimer {
    private startedAt: number | null = null;
    private stoppedAt: number | null = null;
    private deadline = 0;
    private pausedAt: number | null = null;
    countdown = false;

    constructor(private readonly now: () => number = Date.now) {}

    get running() {
        return this.startedAt !== null && this.stoppedAt === null;
    }

    get elapsed() {
        if (this.startedAt === null) return 0;
        return ((this.stoppedAt ?? this.now()) - this.startedAt) / 1000;
    }

    get seconds() {
        if (!this.countdown) return Math.floor(this.elapsed);
        const time = this.pausedAt ?? this.stoppedAt ?? this.now();
        return Math.max(0, Math.ceil((this.deadline - time) / 1000));
    }

    start() {
        this.startedAt ??= this.now();
    }

    resume() {
        if (this.pausedAt === null) return;
        this.deadline += this.now() - this.pausedAt;
        this.pausedAt = null;
    }

    apply(result: ResultType, confused: boolean) {
        if (result === 'distortion') {
            this.deadline = this.countdown ? this.deadline - 5000 : this.now() + 30000;
            this.countdown = true;
        }
        if (!this.countdown) return;
        if (result === 'magnet') this.pausedAt = this.now();
        if (result === 'safe') this.deadline += confused ? 5000 : 3000;
        if (result === 'shield') this.deadline += 15000;
    }

    stop() {
        this.stoppedAt ??= this.now();
    }
}
