import { clamp, easeOut, smooth } from './WarpMotion';

export const LANDING = { kind: 'landing', start: 0, duration: 168 } as const;
const RECOVERY_MS = 152;
export const LANDING_MS = LANDING.duration + RECOVERY_MS;

/** The body descends under gravity. The arms tuck in later than the feet. */
export function landingFrame(time: number) {
    const down = clamp(time / LANDING.duration);
    const after = time - LANDING.duration;
    const fall = 1 - (.18 * down + .82 * down * down);
    const air = 1 - smooth((time - 53) / (LANDING.duration - 53));
    const impact = after > 0 && after < RECOVERY_MS
        ? Math.exp(-after / 68) * Math.sin(after * 2 * Math.PI / RECOVERY_MS) : 0;
    const sweep = (.65 + .35 * down) * (1 - smooth((time - 145) / (LANDING_MS - 145)));
    return { fall, air, impact, sweep, opacity: .72 + .28 * smooth(time / 54) };
}

/** Draw at the feet in the icon's own coordinates, including on compact portal cells. */
export function createLandingDust(svg: SVGSVGElement) {
    const ns = 'http://www.w3.org/2000/svg';
    const dust = document.createElementNS(ns, 'g');
    dust.dataset.part = 'dust';
    // Preview offsets are measured from the center of a 37 px tile, 3 px below the icon center.
    dust.setAttribute('transform', `translate(32 32) scale(${64 / 37}) translate(0 3)`);
    const grains = Array.from({ length: 6 }, (_, i) => {
        const grain = document.createElementNS(ns, 'ellipse');
        grain.setAttribute('fill', i % 2 ? '#ffefb7' : '#ffce72');
        grain.setAttribute('rx', i % 2 ? '.675' : '1.55');
        grain.setAttribute('ry', i % 2 ? '.675' : '.7');
        dust.append(grain);
        return grain;
    });
    svg.append(dust);
    return {
        draw(time: number) {
            const after = time - LANDING.duration;
            grains.forEach((grain, i) => {
                const j = i % 3, side = i < 3 ? -1 : 1;
                const u = clamp((after - 8 * j) / (RECOVERY_MS - 12 * j));
                const power = Math.sin(Math.PI * u);
                const x = side * (7.3 + (9.1 + 2 * j) * easeOut(u));
                const y = 12.8 - (2.3 + 2.1 * j) * 4 * u * (1 - u) + .8 * u;
                const angle = side * (12 - 19 * j + 17 * u);
                grain.setAttribute('transform', `translate(${x} ${y}) rotate(${angle}) scale(${Math.sqrt(power)})`);
                grain.setAttribute('opacity', String(.88 * power));
            });
        },
        remove: () => dust.remove(),
    };
}
