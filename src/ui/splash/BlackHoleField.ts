export type Point = [number, number];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const progress = (t: number, start: number, end: number) => Math.min(1, Math.max(0, (t - start) / (end - start)));
export function ease(t: number, start: number, end: number) {
    const u = progress(t, start, end);
    return u ** 3 * (10 + u * (6 * u - 15));
}

// Coordinates relative to the centre of the Black Hope SVG viewBox.
export const letterO = { x: 210.98, y: 307.2193, scale: 0.24524 };
const symbol = { x: -16.30702, y: -95.79825, scale: 1.25439 };
export const radius = 210;
export const stillFrame = 4.02;

/** Both transparent layers sample the same instant, including after a resize. */
export function blackHoleField(time: number) {
    const focus = ease(time, 0.18, 1.93);
    const release = ease(time, 1.93, 3.65);
    const mass = focus * (1 - ease(time, 2.24, 3.91));
    const initial = letterO.scale * 1.17 * radius;
    const ring = Math.hypot(initial, focus * Math.sqrt((281 * 0.862) ** 2 - initial ** 2));
    return {
        time, mass, lensRadius: 281 * mass,
        x: mix(letterO.x * 1.17, symbol.x, ease(time, 0.27, 2.15)),
        y: mix(34, -16, focus) + (symbol.y + 16) * ease(time, 1.97, 3.74),
        shadow: mix(ring, radius * symbol.scale, ease(time, 2.11, 3.22)),
        stars: 1 - ease(time, 2.08, 2.87),
        glow: ease(time, 0.59, 1.68) * (1 - ease(time, 2.04, 2.91)),
        zoom: mix(1.17, 0.89, focus) + 0.11 * release,
        recenter: ease(time, 2.12, 3.67), release,
    };
}

export type BlackHoleField = ReturnType<typeof blackHoleField>;

/** Separation between the two projected images of a point behind the lens. */
export function separation(distance: number, field: BlackHoleField) {
    return Math.sqrt(distance ** 2 + 4 * field.lensRadius ** 2);
}

export function projectLetter(x: number, y: number, field: BlackHoleField, sign: 1 | -1): Point {
    const dx = (x - letterO.x) * field.zoom + (letterO.x - field.x) * field.recenter;
    const dy = y * field.zoom + (letterO.y - field.y) * field.release;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const scale = (1 + sign * separation(distance, field) / distance) / 2;
    return [dx * scale, dy * scale];
}
