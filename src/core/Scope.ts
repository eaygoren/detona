/** Own listeners, delayed callbacks and animation timelines for a screen or a round. */
export class Scope {
    private readonly controller = new AbortController();
    readonly signal = this.controller.signal;

    onDispose(callback: () => void) {
        this.signal.addEventListener('abort', callback, { once: true });
    }

    dispose() {
        this.controller.abort();
    }
}
