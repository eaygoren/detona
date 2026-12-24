import type { Position } from '../../types/game';
import type { MobileControls } from '../components/MobileControls';
import type { BoardView } from './BoardView';
import { clampPan, scaleAt, type ZoomState } from './ClassicZoom';

const maxScale = 8;
const tapTolerance = 8;
const holdTime = 430;
const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y);

export function mobileAction(tool: MobileControls['tool'], revealed: boolean, held: boolean) {
    // A hold on a number should never open its neighbors.
    if (revealed) return held || tool === 'insight' ? null : 'open';
    return held && tool === 'open' ? 'flag' : tool;
}

export function initialZoom(cols: number) {
    return scaleAt({ scale: 1, x: 0, y: 0 }, cols >= 50 ? 5 : cols >= 25 ? 2 : 1, 0.5, 0.5);
}

// Fingers are in CSS pixels. Pan offsets are fractions of the visible square.
export function pinch(state: ZoomState, before: Position[], after: Position[], size: number) {
    const [a, b] = before;
    const [c, d] = after;
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    const scale = Math.min(maxScale, Math.max(1, state.scale * distance(c, d) / Math.max(1, distance(a, b))));
    const ratio = scale / state.scale;
    return clampPan(scale, (c.x + d.x) / (2 * size) - (x / size - state.x) * ratio,
        (c.y + d.y) / (2 * size) - (y / size - state.y) * ratio);
}

interface Handlers {
    commit(target: Position, longPress: boolean, cell: HTMLElement): void;
    preview(target: Position | null): void;
}

export function bindMobileInput(view: BoardView, controls: MobileControls, handlers: Handlers, signal: AbortSignal) {
    const { viewport, camera } = view;
    const fingers = new Map<number, Position>();
    let tap: { origin: Position; cell: HTMLElement; target: Position; held: boolean } | undefined;
    let hold: number | undefined;
    let state = initialZoom(view.config.cols);

    function apply(next: ZoomState) {
        state = next;
        // The same camera is used by desktop Nightmare after a view change.
        viewport.style.setProperty('--magnification', String(state.scale));
        camera.style.setProperty('--mobile-pan', state.scale === 1 ? '' :
            `translate(calc(${state.x} * var(--travel)), calc(${state.y} * var(--travel)))`);
        controls.updateZoom(state.scale, maxScale);
    }

    apply(state);
    const zoom = (scale: number) => apply(scaleAt(state, Math.min(maxScale, Math.max(1, scale)), 0.5, 0.5));
    controls.minus.addEventListener('click', () => zoom(Math.ceil(state.scale) - 1), { signal });
    controls.plus.addEventListener('click', () => zoom(Math.floor(state.scale) + 1), { signal });
    controls.fit.addEventListener('click', () => zoom(1), { signal });

    function cancelTap() {
        clearTimeout(hold);
        tap?.cell.classList.remove('holding');
        tap = undefined;
        handlers.preview(null);
    }

    function cancel() {
        if (!fingers.size) return;
        fingers.clear();
        cancelTap();
    }

    function point(event: PointerEvent) {
        const rect = viewport.getBoundingClientRect();
        return { x: event.clientX - rect.left - viewport.clientLeft, y: event.clientY - rect.top - viewport.clientTop };
    }

    viewport.addEventListener('pointerdown', event => {
        if (!controls.active || event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        viewport.setPointerCapture(event.pointerId);
        const origin = point(event);
        fingers.set(event.pointerId, origin);
        cancelTap();
        if (fingers.size !== 1 || !(event.target instanceof HTMLElement)) return;
        const target = view.point(event.target);
        if (!target) return;
        tap = { target, origin, cell: event.target, held: false };
        if (controls.tool !== 'open') return;
        handlers.preview(target);
        hold = window.setTimeout(() => {
            if (!tap) return;
            tap.held = true;
            tap.cell.classList.add('holding');
            handlers.preview(null);
        }, holdTime);
    }, { signal, capture: true });

    viewport.addEventListener('pointermove', event => {
        const old = fingers.get(event.pointerId);
        if (!old) return;
        const next = point(event);
        if (tap && distance(tap.origin, next) < tapTolerance) return;
        if (tap) cancelTap();
        const before = [...fingers.values()];
        fingers.set(event.pointerId, next);
        const size = viewport.clientWidth;
        if (fingers.size === 2) apply(pinch(state, before, [...fingers.values()], size));
        else if (fingers.size === 1 && state.scale > 1) {
            apply(clampPan(state.scale, state.x + (next.x - old.x) / size, state.y + (next.y - old.y) / size));
        }
    }, { signal });

    viewport.addEventListener('pointerup', event => {
        if (!fingers.delete(event.pointerId)) return;
        const pending = tap;
        cancelTap();
        if (pending && controls.active && distance(pending.origin, point(event)) < tapTolerance) {
            handlers.commit(pending.target, pending.held, pending.cell);
        }
    }, { signal });
    viewport.addEventListener('pointercancel', cancel, { signal });
    // Prevent a fast drag from suppressing the next button tap as a scroll stop.
    viewport.addEventListener('touchmove', event => {
        if (controls.active && event.cancelable) event.preventDefault();
    }, { signal, passive: false });
    viewport.addEventListener('lostpointercapture', event => {
        if (fingers.has(event.pointerId)) cancel();
    }, { signal });
    window.addEventListener('blur', cancel, { signal });
    window.addEventListener('resize', cancel, { signal });
    signal.addEventListener('abort', cancel, { once: true });
}
