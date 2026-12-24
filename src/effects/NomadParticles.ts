import type { Direction } from '../game/nomad/Wind';
import type { Position } from '../types/game';
import { element } from '../ui/dom';
import { icon } from '../ui/icon';
import { GUST_MS } from './NomadAvatar';
import { easeOut } from './WarpMotion';
import { Burst, ParticlePool } from './Burst';

const { PI, sin, cos } = Math;
const samples = (frame: (u: number) => Keyframe) => Array.from({ length: 13 }, (_, i) => frame(i / 12));
const move = (x: number, y: number) => `translate(${x}px,${y}px)`;

function supplyCurves(build: boolean) {
    const ring = samples(u => ({
        opacity: (1 - u) ** 2, transform: 'scale(' + (5 + (build ? 31 : 20) * easeOut(u)) / 18 + ')',
    }));
    const sparks = Array.from({ length: 13 }, (_, i) => {
        const angle = i * 2.4 + .37;
        return samples(u => {
            const r = 7 + (i % 3 * 4 + 12) * easeOut(u);
            const x = cos(angle) * r * (build ? .84 : 1);
            const y = sin(angle) * r * (build ? .55 : .94) - (build ? 29 : 11) * u;
            const power = sin(PI * u);
            return { transform: move(x, y) + ' scale(' + power * (i % 3 ? .72 : 1.22) + ')', opacity: power };
        });
    });
    return { ring, sparks };
}

// Normalized samples never depend on the board, camera, current stamina or screen size.
function createCurves() {
    return {
        collect: supplyCurves(false),
        build: supplyCurves(true),
        flash: samples(u => ({ opacity: .8 * sin(PI * u) })),
        orbs: Array.from({ length: 7 }, (_, i) => samples(u => ({
            opacity: sin(PI * u),
            transform: move(12 * u + 10 * sin(i) * sin(PI * u), 1 - 14 * u - 10 * (i % 3) * u * (1 - u)),
        }))),
        smoke: Array.from({ length: 4 }, (_, i) => samples(u => ({
            opacity: .47 * sin(PI * u),
            transform: move(6 * sin(4 * u + i), -8 - 26 * u) + ' scale(' + (.5 + u) + ')',
        }))),
        flight: Array.from({ length: 13 }, (_, i) => {
            const u = i / 12, a = u ** 1.32, b = 1 - a;
            return { a, b, start: b * b, control: 2 * b * a, end: a * a, power: Math.min(1, u * 8, (1 - u) * 10) };
        }),
        gusts: Array.from({ length: 8 }, (_, i) => Array.from({ length: 13 }, (_, j) => {
            const u = j / 12;
            return { u, cross: 6 + 12.5 * i + 1.8 * sin(i + u * PI), opacity: (i % 3 ? .35 : .65) * sin(PI * u) };
        })),
    };
}

let cached: ReturnType<typeof createCurves> | undefined;
const curves = () => cached ??= createCurves();

function streak(i: number) {
    const ns = 'http://www.w3.org/2000/svg';
    const gust = document.createElementNS(ns, 'svg');
    gust.setAttribute('class', 'wind-streak');
    gust.setAttribute('viewBox', '0 -16 92 32');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', i % 3 ? 'M0 0 Q20 -4 44 0 T91 0' : 'M0 1 Q19 -6 44 0 T71 -4 C78 -18 57 -15 64 -5');
    path.setAttribute('stroke', i % 2 ? '#b8fbff' : '#86dbff');
    path.setAttribute('stroke-width', i % 2 ? '1.4' : '2.2');
    gust.append(path);
    return gust;
}

const particles = (name: string, count: number) => new ParticlePool(() => element('span', 'supply-fx ' + name), count);

/** Reserve two overlapping crystal pickups and one depleted camp. Extra particles are temporary. */
export class NomadParticles extends Burst {
    readonly ring = particles('supply-ring', 3);
    readonly flash = particles('supply-ring flash', 3);
    readonly spark = particles('supply-spark', 39);
    readonly orb = particles('camp-orb', 7);
    readonly smoke = particles('camp-smoke', 4);
    readonly crystal = new ParticlePool(() => {
        const copy = element('span', 'supply-fx collected-crystal');
        copy.append(icon('crystal'));
        return copy;
    }, 2);
    readonly flight = new ParticlePool(() => element('span', 'energy-flight'), 16);
    readonly streaks = Array.from({ length: 8 }, (_, i) => new ParticlePool(() => streak(i), 1));

    prepare() {
        curves();
        for (const pool of [this.ring, this.flash, this.spark, this.orb, this.smoke, this.crystal, this.flight, ...this.streaks]) {
            pool.prepare();
        }
    }
}

/** Local effects stay on the cell, including its zoom, fog and numbered clue offset. */
export function supplyBurst(fx: NomadParticles, tile: HTMLElement, kind: 'crystal' | 'build' | 'camp', depleted = false) {
    const crystal = kind === 'crystal', build = kind === 'build';
    const host = tile.parentElement!;
    const small = !!tile.dataset.clue || (crystal && !!tile.textContent);
    const spawn = (pool: ParticlePool<HTMLSpanElement>, frames: Keyframe[], ms: number, delay = 0) => {
        const node = fx.spawn(host, pool, frames, ms, delay);
        node.classList.toggle('compact', small);
        return node;
    };
    const color = crystal ? '#68f7ff' : build ? '#ff9944' : '#ffd181';
    const duration = crystal ? 480 : build ? 740 : 420;
    const { ring, sparks } = build ? curves().build : curves().collect;
    const circle = spawn(fx.ring, ring, duration);
    circle.style.color = color;
    circle.style.height = build ? '29.5px' : '';
    spawn(fx.flash, curves().flash, duration).style.color = color;
    if (crystal) {
        // On a long walk the tile won't repaint until the final step. Retire the consumed icon now.
        if (tile.classList.contains('crystal')) tile.querySelector('.icon')?.remove();
        spawn(fx.crystal, [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 1, transform: 'translateY(-20%) scale(1.15)', filter: 'brightness(1.7)', offset: .4 },
            { opacity: 0, transform: 'translateY(-50%) scale(.09)' },
        ], 250);
    } else {
        if (depleted) host.classList.add('spent-camp');
        const fire = tile.querySelector('.icon');
        if (fire) {
            const lit = 'brightness(1.45) drop-shadow(0 0 5px #ff9944)';
            fx.animate(fire, [
                { scale: build ? .12 : 1, filter: 'none' },
                { scale: build ? 1.21 : 1.1, filter: lit, offset: .34 },
                { scale: depleted ? '.9 .72' : '.99 1.04', offset: .7 },
                { scale: 1, filter: depleted ? 'grayscale(.85)' : 'none' },
            ], build || depleted ? 540 : 420);
        }
    }
    sparks.forEach((frames, i) => {
        const delay = i % 4 * 31;
        spawn(fx.spark, frames, duration - delay, delay).style.background = i % 3 ? color : '#ffffdf';
    });
    if (kind === 'camp') curves().orbs.forEach((frames, i) => spawn(fx.orb, frames, 305 + 10 * i, i * 9));
    if (depleted) curves().smoke.forEach((frames, i) => spawn(fx.smoke, frames, 670 - i * 10, 195 + i * 65));
}

/** The transfer crosses the board's clipping boundary into the live HUD. */
export function sendEnergy(fx: NomadParticles, root: HTMLElement, sources: Position[], end: Position, crystal: boolean) {
    const count = crystal ? 8 : 4;
    for (let i = 0; i < count; i++) {
        const from = sources[i % sources.length];
        const dx = end.x - from.x, dy = end.y - from.y;
        const bend = Math.min(Math.hypot(dx, dy) * .36, 125) * (1 + (i - count / 2) * .14);
        const cx = (end.x + from.x) / 2 + (Math.abs(dy) >= Math.abs(dx) ? bend : 0);
        const cy = (end.y + from.y) / 2 - (Math.abs(dy) < Math.abs(dx) ? bend : 0);
        const frames = curves().flight.map(({ a, b, start, control, end: finish, power }) => {
            const x = start * from.x + control * cx + finish * end.x;
            const y = start * from.y + control * cy + finish * end.y;
            const angle = Math.atan2(b * (cy - from.y) + a * (end.y - cy), b * (cx - from.x) + a * (end.x - cx));
            return { transform: move(x, y) + ` rotate(${angle}rad) scale(${power * (i % 2 ? .78 : 1)})`, opacity: power };
        });
        const particle = fx.spawn(root, fx.flight, frames, crystal ? 386 : 278, crystal ? 93 + 15 * i : 25 + 9 * i);
        particle.style.color = crystal ? '#68f7ff' : '#67ffb7';
    }
}

export function windBurst(fx: Burst, items: NomadParticles, viewport: HTMLElement, direction: Direction, size: Position) {
    const vertical = direction === 'North' || direction === 'South';
    const positive = direction === 'South' || direction === 'East';
    const angle = vertical ? positive ? 90 : -90 : positive ? 0 : 180;
    const width = size.x / 100, height = size.y / 100;
    curves().gusts.forEach((path, i) => {
        const pose = ' rotate(' + angle + 'deg) scale(' + (i % 2 ? .6 : 1) + ')';
        const frames = path.map(({ u, cross, opacity }) => {
            const along = -15 + 130 * (positive ? u : 1 - u);
            return { transform: move((vertical ? cross : along) * width, (vertical ? along : cross) * height) + pose, opacity };
        });
        fx.spawn(viewport, items.streaks[i], frames, GUST_MS - 135, i % 4 * 45);
    });
}
