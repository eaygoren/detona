import { effectsOff } from '../../motion';

export type Paint = (seconds: number, strength: number) => void;

// Keep scenery stable between visits without touching the game's random sequence.
export function randomSource(seed: number) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

export function add<K extends keyof SVGElementTagNameMap>(
    parent: Element, tag: K, attrs: Record<string, string | number> = {},
) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    parent.append(node);
    return node;
}

export const round = (value: number) => Math.round(value * 1000) / 1000;
export const move = (x: number, y: number) => `translate(${round(x)} ${round(y)})`;
export const scale = (x: number, y = x) => `scale(${round(x)} ${round(y)})`;
export const rotate = (angle: number) => `rotate(${round(angle)})`;

export function transform(node: Element, value: string) {
    if (node.getAttribute('transform') !== value) node.setAttribute('transform', value);
}

export function opacity(node: Element, alpha: number) {
    const value = String(round(alpha));
    if (node.getAttribute('opacity') !== value) node.setAttribute('opacity', value);
}

export function step(t: number, start: number, end: number) {
    const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return x * x * (3 - 2 * x);
}

export function peak(t: number, start: number, top: number, end: number) {
    return step(t, start, top) * (1 - step(t, top, end));
}

/** Only active cards and their short return to rest need animation frames. */
export function animateCard(button: HTMLButtonElement, paint: Paint) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = 0;
    let time = 0;
    let strength = 0;

    trackCard(button, active => {
        if (active && !frame && !reduced.matches && !effectsOff()) frame = requestAnimationFrame(tick);
    });

    function tick(now: number) {
        frame = 0;
        if (!button.isConnected) return;
        const dt = last ? Math.min(.075, (now - last) / 1000) : .016;
        last = now;
        time += dt;
        const active = button.classList.contains('active') && !button.closest('[inert]');
        strength = reduced.matches || effectsOff() ? 0
            : Math.min(1, Math.max(0, strength + dt * (active ? 5.3 : -3.66)));
        paint(time, step(strength, 0, 1));
        if (strength > 0) frame = requestAnimationFrame(tick);
        else last = time = 0;
    }

    paint(0, 0);
}

/** CSS scenes and frame-based scenes share mouse, keyboard and touch behavior. */
export function trackCard(button: HTMLButtonElement, change?: (active: boolean) => void) {
    let over = false;
    function update() {
        const active = over || button.matches(':focus-visible');
        button.classList.toggle('active', active);
        change?.(active);
    }
    function leave() {
        over = false;
        update();
    }
    button.addEventListener('pointerenter', () => { over = true; update(); });
    button.addEventListener('pointerleave', leave);
    button.addEventListener('pointercancel', leave);
    button.addEventListener('pointerup', e => { if (e.pointerType === 'touch') leave(); });
    button.addEventListener('focus', update);
    button.addEventListener('blur', update);
}
