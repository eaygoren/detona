import { isMobileView } from '../viewport';
import type { BoardView } from './BoardView';

// Pan offsets are fractions of the viewport, so resizing preserves the focal point.
export interface ZoomState { scale: number; x: number; y: number }

export function clampPan(scale: number, x: number, y: number): ZoomState {
    const clamp = (value: number) => Math.max(1 - scale, Math.min(0, value));
    return { scale, x: clamp(x), y: clamp(y) };
}

export function zoomAt(current: ZoomState, delta: number, x: number, y: number) {
    const scale = Math.max(1, Math.min(4, current.scale * Math.exp(-delta * 0.002)));
    return scaleAt(current, scale, x, y);
}

export function scaleAt(current: ZoomState, scale: number, x: number, y: number) {
    const ratio = scale / current.scale;
    return clampPan(scale, x - (x - current.x) * ratio, y - (y - current.y) * ratio);
}

export function bindClassicZoom({ viewport, camera }: BoardView, signal: AbortSignal) {
    let state = { scale: 1, x: 0, y: 0 };
    let space = false;
    let drag: { id: number; x: number; y: number } | undefined;

    function apply(next: ZoomState) {
        state = next;
        camera.style.transform = state.scale === 1 ? ''
            : `translate(${100 * state.x}%, ${100 * state.y}%) scale(${state.scale})`;
    }

    function release() {
        if (drag) viewport.releasePointerCapture(drag.id);
        drag = undefined;
        space = false;
        viewport.classList.remove('pan-ready', 'panning');
    }

    function reset() {
        release();
        apply({ scale: 1, x: 0, y: 0 });
    }

    viewport.addEventListener('wheel', event => {
        if (isMobileView() || event.ctrlKey || drag) return;
        event.preventDefault();
        const rect = viewport.getBoundingClientRect();
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
        apply(zoomAt(state, event.deltaY * unit,
            (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height));
    }, { passive: false, signal });

    window.addEventListener('keydown', event => {
        if (isMobileView() || event.ctrlKey || event.altKey || event.metaKey) return;
        if (event.key === '0') reset();
        if (event.code !== 'Space') return;
        event.preventDefault();
        space = true;
        viewport.classList.add('pan-ready');
    }, { signal });
    window.addEventListener('keyup', event => {
        if (event.code === 'Space') release();
    }, { signal });
    window.addEventListener('blur', release, { signal });
    window.addEventListener('resize', () => {
        if (isMobileView()) reset();
    }, { signal });

    // Capture before the grid handles reveal/flag so a pan can't open a cell.
    viewport.addEventListener('pointerdown', event => {
        if (!space) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.button !== 0 || drag) return;
        viewport.setPointerCapture(event.pointerId);
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
        viewport.classList.add('panning');
    }, { capture: true, signal });
    viewport.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;
        const rect = viewport.getBoundingClientRect();
        apply(clampPan(state.scale, state.x + (event.clientX - drag.x) / rect.width,
            state.y + (event.clientY - drag.y) / rect.height));
        drag.x = event.clientX;
        drag.y = event.clientY;
    }, { signal });
    viewport.addEventListener('lostpointercapture', () => {
        drag = undefined;
        viewport.classList.remove('panning');
    }, { signal });
}
