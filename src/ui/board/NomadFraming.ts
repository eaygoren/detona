import type { GameConfig, Position } from '../../types/game';

export const TILE_GAP = 3;
export const MAX_ZOOM = 3.5;
const desktopRevealZoom = { small: 1, medium: 1, large: 1.4, massive: 2.2 };
const mobileRevealZoom = { small: 1, medium: 1.6, large: 2.4, massive: 3.4 };

export function desktopZoom(preset: GameConfig['preset'], started: boolean, manual?: number) {
    return manual ?? (started && preset ? desktopRevealZoom[preset] : 1);
}

/** Keep a deliberate zoom choice across rotations and the first reveal. */
export function mobileZoom(preset: GameConfig['preset'], started: boolean, manual?: number) {
    return manual ?? (started && preset ? mobileRevealZoom[preset] : 1);
}

export function nextZoom(zoom: number, delta: number, minimum = 1) {
    const next = delta === 0 ? minimum : zoom - Math.sign(delta) * 0.2;
    return Math.max(minimum, Math.min(MAX_ZOOM, next));
}

/** Nomad presets are square. The trailing gap is part of each step. Add one leading gap. */
export function frameBoard(center: Position, boardSize: number, viewport: number, zoom: number) {
    const side = boardSize + TILE_GAP;
    const span = 1 / zoom;
    const start = (coordinate: number) => Math.max(0,
        Math.min(1 - span, (coordinate + TILE_GAP / 2) / side - span / 2));
    const left = start(center.x);
    const top = start(center.y);
    const extent = viewport * zoom;
    return { left, top, x: -left * extent, y: -top * extent, scale: extent / side };
}
