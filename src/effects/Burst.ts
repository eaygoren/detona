/** Only idle elements are capped. A crowded route never steals a live particle. */
export class ParticlePool<T extends Element> {
    private readonly idle: T[] = [];

    constructor(private readonly create: () => T, private readonly limit: number) {}

    prepare() {
        while (this.idle.length < this.limit) this.idle.push(this.create());
    }

    take() { return this.idle.pop() ?? this.create(); }

    release(node: T) {
        node.remove();
        if (this.idle.length < this.limit) this.idle.push(node);
    }
}

/** Cancel only the effects we own. A round has independent item, meter and wind bursts. */
export class Burst {
    private readonly active = new Map<Animation, () => void>();

    animate(node: Element, frames: Keyframe[], duration: number, delay = 0, release?: () => void) {
        const animation = node.animate(frames, { duration, delay, fill: 'backwards' });
        const done = () => {
            if (!this.active.delete(animation)) return;
            animation.onfinish = animation.oncancel = null;
            release?.();
        };
        this.active.set(animation, done);
        animation.onfinish = animation.oncancel = done;
        return animation;
    }

    spawn<T extends Element>(host: Element, pool: ParticlePool<T>, frames: Keyframe[], duration: number, delay = 0) {
        const node = pool.take();
        node.setAttribute('aria-hidden', 'true');
        host.append(node);
        this.animate(node, frames, duration, delay, () => pool.release(node));
        return node;
    }

    clear() {
        // The cancel event is asynchronous. Release now, before the next burst borrows these nodes.
        for (const [animation, done] of this.active) {
            done();
            animation.cancel();
        }
    }
}
