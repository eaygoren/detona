import type { Position } from '../types/game';

export const TELEPORT = { cross: 108, duration: 300 };
export const TUNNEL = { cross: 150, duration: 450 };
export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const easeOut = (u: number) => 1 - (1 - u) ** 3;
export function smooth(n: number) {
    const u = clamp(n);
    return u * u * (3 - 2 * u);
}

export function teleportFrame(ms: number) {
    const { cross, duration } = TELEPORT;
    const exit = ms >= cross;
    const u = clamp(exit ? (ms - cross) / (duration - cross) : ms / cross);
    const back = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
    return {
        opacity: exit ? smooth(u / .65) : 1 - smooth((u - .16) / .84),
        width: exit ? .09 + .91 * back : 1 - .95 * smooth(u),
        height: exit ? 1 + .2 * (1 - u) : 1 + .18 * smooth(u),
        light: exit ? 1 - smooth(u / .56) : smooth(u / .92),
    };
}

export interface TunnelPose {
    air: number;
    spin: number;
    impact: number;
}

/** Both endpoints use local tile coordinates. The portal sits in the corner on numbered tiles. */
export function tunnelFrame(ms: number, direction: number, anchor: Position, portal: Position,
    entry?: Position & { scale: number }) {
    const { cross, duration } = TUNNEL;
    let dx = anchor.x - portal.x, dy = anchor.y - portal.y;
    if (ms < cross) {
        let size = 1;
        if (entry) {
            const remaining = 1 - smooth(ms / 100);
            dx += (entry.x - anchor.x) * remaining;
            dy += (entry.y - anchor.y) * remaining;
            size += (entry.scale - 1) * remaining;
        }
        const u = clamp(ms / cross);
        const pull = u * u;
        const angle = pull * direction * Math.PI * .85;
        const ring = 1 - smooth(u);
        return {
            x: portal.x + ring * (dx * Math.cos(angle) - dy * Math.sin(angle)),
            y: portal.y + ring * (dx * Math.sin(angle) + dy * Math.cos(angle)),
            turn: direction * 268 * pull, scale: size * (1 - smooth(u ** 1.7)),
            opacity: 1 - smooth((u - .68) / .32), ring,
            spin: Math.sin(Math.PI * u), air: 0, impact: 0,
        };
    }
    const jump = 208;
    const u = clamp((ms - cross) / jump);
    const landed = ms - cross - jump;
    const settle = duration - cross - jump;
    const air = 4 * u * (1 - u);
    const impact = landed > 0 && landed < settle
        ? Math.exp(-landed / 47) * Math.sin(landed * 2 * Math.PI / settle) : 0;
    return {
        x: portal.x + dx * (1 - (1 - u) ** 2),
        y: portal.y + dy * u - 12 * air + 1.35 * impact,
        turn: -direction * 124 * (1 - easeOut(u)), scale: .12 + .88 * easeOut(u),
        opacity: smooth(u / .23), ring: smooth(u / .72),
        spin: 1 - smooth(u / .78), air, impact,
    };
}
