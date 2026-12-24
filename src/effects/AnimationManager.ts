import gsap from 'gsap';
import type { Scope } from '../core/Scope';

/** Track complete timelines, including delayed calls, only while they belong to the active round. */
export class AnimationManager {
    private readonly active = new Set<gsap.core.Timeline>();

    constructor(scope: Scope) {
        scope.onDispose(() => {
            for (const timeline of this.active) timeline.kill();
            this.active.clear();
        });
    }

    timeline(complete?: () => void) {
        const timeline = gsap.timeline({
            onComplete: () => {
                this.active.delete(timeline);
                complete?.();
            },
            onInterrupt: () => this.active.delete(timeline),
        });
        this.active.add(timeline);
        return timeline;
    }
}
