import type { ExampleStep } from './types';

const durationMs = { movement: 1800, normal: 2400, complex: 3200, calculation: 3600 };

/** Playback only. Each step is a complete snapshot, so seeking never replays a game action. */
export class ExamplePlayer {
    index = 0;
    private timer?: ReturnType<typeof setTimeout>;
    private started = 0;
    private elapsed = 0;

    constructor(private readonly steps: readonly Pick<ExampleStep, 'pace'>[], private readonly changed: () => void) {}

    get count() { return this.steps.length; }
    get playing() { return this.timer !== undefined; }
    get finished() { return this.index === this.count - 1; }
    get duration() { return durationMs[this.steps[this.index].pace ?? 'normal']; }
    get elapsedMs() {
        if (this.finished) return this.duration;
        const running = this.playing ? performance.now() - this.started : 0;
        return Math.min(this.duration, this.elapsed + running);
    }

    private schedule() {
        this.started = performance.now();
        this.timer = setTimeout(() => {
            this.timer = undefined;
            this.index++;
            this.elapsed = 0;
            if (!this.finished) this.schedule();
            this.changed();
        }, this.duration - this.elapsed);
    }

    toggle() {
        if (this.playing) this.pause();
        else this.play();
    }

    play() {
        if (this.playing) return;
        if (this.finished) {
            this.index = 0;
            this.elapsed = 0;
        }
        if (!this.finished) this.schedule();
        this.changed();
    }

    pause() {
        if (!this.playing) return;
        this.elapsed = this.elapsedMs;
        this.dispose();
        this.changed();
    }

    seek(index: number) {
        this.dispose();
        this.index = Math.min(this.count - 1, Math.max(0, index));
        this.elapsed = 0;
        this.changed();
    }

    restart(autoplay: boolean) {
        this.dispose();
        this.index = 0;
        this.elapsed = 0;
        if (autoplay) this.play();
        else this.changed();
    }

    dispose() {
        clearTimeout(this.timer);
        this.timer = undefined;
    }
}
