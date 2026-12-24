import gsap from 'gsap';
import type { Direction } from '../game/nomad/Wind';
import artwork from '../../public/assets/icons/nomad.svg?raw';
import { createLandingDust, LANDING, LANDING_MS, landingFrame } from './NomadLanding';
import { clamp, smooth, type TunnelPose } from './WarpMotion';

type Move = { kind: 'walk' | 'reveal'; start: number; duration: number };
type Motion = Move | typeof LANDING;
const SETTLE_MS = 170;
const { PI, sin, cos } = Math;
export const GUST_MS = 780;
export const walkGrowMs = (duration: number) => Math.min(65, duration * .44);
interface Gust { direction: Direction; start: number }

/** Milliseconds on the round's animation clock. The feet alternate every 100 ms,
 * even when a long route crosses multiple cells in one stride. */
export function avatarPose(time: number, motion?: Motion, tunnel?: TunnelPose) {
    const walking = motion?.kind === 'walk';
    const jumping = motion?.kind === 'reveal';
    const landing = motion?.kind === 'landing' && time < LANDING_MS ? landingFrame(time) : undefined;
    const elapsed = motion ? time - motion.start : 0;
    const duration = motion?.duration ?? 0;
    const landed = elapsed - duration;
    const progress = jumping ? clamp(elapsed / duration) : 0;
    const flight = landing?.air ?? tunnel?.air ?? 4 * progress * (1 - progress);
    const gait = walking ? smooth(elapsed / 46) * smooth(-landed / 48) : 0;
    const phase = elapsed * PI / 100;
    const stride = gait ? cos(phase) * gait : 0;
    const lift = gait ? sin(phase) * gait : 0;
    const impact = landing?.impact ?? tunnel?.impact ??
        (landed > 0 && landed < 152 ? Math.exp(-landed / 62) * sin(landed * 2 * PI / 152) : 0);
    const sweep = landing ? landing.sweep : tunnel ? tunnel.spin + .45 * flight
        : walking ? smooth(elapsed / 105) * (1 - smooth((landed + 25) / 170))
        : jumping ? smooth(elapsed / 125) * (1 - smooth((landed + 15) / (SETTLE_MS + 15))) : 0;
    const rest = (1 - gait) * (1 - flight);
    const breath = sin(time * PI / 1100) * rest;
    const nod = cos(time * PI / 1100) * rest;
    const blink = smooth(1 - Math.abs(time % 4400 - 1250) / 82);
    const dip = impact * (landing ? 6.5 : jumping || tunnel ? 4.7 : 3.4);
    const pitch = landing ? -4 * flight + 3.2 * impact : 5.5 * gait + 4 * flight + 2.7 * impact;
    const rise = .92 * breath + 3 * lift * lift + (landing ? 1.6 : 1.5) * flight;
    return { stride, lift, flight, impact, sweep, breath, nod, blink, dip, pitch, rise, gait, landing };
}

const translate = (x: number, y: number) => `translate(${x} ${y})`;
const rotate = (angle: number, x: number, y: number) => `rotate(${angle} ${x} ${y})`;
const scaleAt = (sx: number, sy: number, x: number, y: number) =>
    `${translate(x, y)} scale(${sx} ${sy}) ${translate(-x, -y)}`;

function createRenderer(svg: Element) {
    const part = (name: string) => svg.querySelector(`[data-part="${name}"]`)!;
    const shadow = part('shadow'), body = part('body'), torso = part('torso'), head = part('head');
    const boot1 = part('boot1'), boot2 = part('boot2'), arm1 = part('arm1'), arm2 = part('arm2');
    const eyes = part('eyes'), tail = part('tail');

    // All pivots are in the icon's 64 × 64 coordinates. Its shadow stays on the board.
    return (time: number, motion: Motion | undefined, edges: DOMTokenList, tunnel?: TunnelPose, gust?: Gust) => {
        const atTop = edges.contains('at-top');
        const { stride, lift, flight, impact, sweep, breath, nod, blink, dip, pitch, rise, gait, landing } =
            avatarPose(time, motion, tunnel);
        if (landing) {
            const { fall, opacity } = landing;
            shadow.setAttribute('transform', scaleAt(1 - .54 * fall, 1 - .31 * fall, 33, 59));
            shadow.setAttribute('opacity', String(.58 - .39 * fall));
            body.setAttribute('opacity', String(opacity));
            // The top row has no headroom. Lift the feet by scaling around the hood.
            const scale = 1 - .22 * fall;
            body.setAttribute('transform', atTop ? scaleAt(scale, scale, 32, 5) : translate(0, -25 * fall));
            boot1.setAttribute('transform', translate(-3 * flight, -3 * flight) + rotate(20 * flight, 25, 54));
            boot2.setAttribute('transform', translate(3 * flight, -.3 * flight) + rotate(-19 * flight, 42, 54));
            arm1.setAttribute('transform', rotate(42 * flight + 2 * nod + 15 * impact, 20, 40));
            arm2.setAttribute('transform', rotate(-46 * flight - 2 * nod - 15 * impact, 45, 40));
            head.setAttribute('transform', translate(.36 * nod, -.49 * rise + .75 * impact)
                + rotate(1.3 * nod + 3 * flight + 3.5 * impact, 32, 37));
        } else {
            const spin = tunnel?.spin ?? 0;
            shadow.setAttribute('transform', scaleAt(1 - flight * .36 - .055 * Math.abs(lift), 1 - .22 * flight, 33, 59));
            shadow.setAttribute('opacity', String(tunnel ? .58 * (1 - flight) * (1 - spin) : .58 - .31 * flight));
            // The tunnel arc already moves the whole icon, including its shadow.
            body.setAttribute('transform', translate(0, tunnel ? 0 : -flight * (atTop ? 3 : 17)));
            boot1.setAttribute('transform', translate(5.1 * stride - 3 * flight, -4.6 * Math.max(0, -lift) - 2.3 * flight)
                + rotate(15 * lift + 24 * flight, 25, 54));
            boot2.setAttribute('transform', translate(-5.1 * stride + 3 * flight, -4.6 * Math.max(0, lift) + .25 * flight)
                + rotate(-15 * lift - 24 * flight, 42, 54));
            arm1.setAttribute('transform', rotate(24 * stride + 35 * flight + 2 * nod + 20 * spin, 20, 40));
            arm2.setAttribute('transform', rotate(-24 * stride - 39 * flight - 2 * nod - 20 * spin, 45, 40));
            head.setAttribute('transform', translate(.36 * nod, -.49 * rise + .35 * impact)
                + rotate(-1.2 * gait + 1.3 * nod - 2.5 * flight, 32, 37));
        }
        const stretch = 1 + dip * (landing ? .011 : .009) - breath * .005;
        const squash = 1 - dip * (landing ? .022 : .019) + breath * .008;
        torso.setAttribute('transform', translate(0, -.63 * rise) + rotate(pitch, 32, 54)
            + scaleAt(stretch, squash, 32, 55));
        eyes.setAttribute('transform', scaleAt(1, 1 - .93 * blink, 35, 29));

        // The knot stays attached to the coat as the free end swings.
        const wave = time * PI / 800;
        const flutter = 2.2 * sin(wave) + 1.3 * sin(2 * wave + .2) + 1.6 * lift;
        const reach = landing ? (edges.contains('at-left') ? 4 : 7) : 8;
        let x = 2 - reach * sweep + 1.1 * cos(wave);
        let y = 49 + flutter + (landing ? -21 * sweep : -14 * sweep + 4 * flight);
        let bend = 42 - (landing ? 9 : 4.5) * sweep + 1.55 * sin(wave + 1.5);
        if (gust) {
            const power = sin(PI * clamp((time - gust.start) / GUST_MS));
            const { direction } = gust;
            const facing = edges.contains('west') ? -1 : 1;
            const dx = direction === 'East' ? facing : direction === 'West' ? -facing : 0;
            const dy = direction === 'South' ? 1 : direction === 'North' ? -1 : 0;
            x += (dx < 0 ? -13 : 6) * power;
            y += ((dy ? dy * 10 : -13) + 3.5 * sin(time / 42)) * power;
            bend += (dy > 0 ? 4 : -6) * power;
        }
        tail.setAttribute('d', `M17 38C12 39 10 ${bend} ${x} ${y} L${x + 7} ${y - 1 + 4.8 * sweep}`
            + `L${x + 6} ${y + 6 + 4 * sweep} C15 ${bend + 13} 21 51 26 39Z`);
    };
}

/** Camera owns board coordinates. Only the SVG inside the cell moves here. */
export class NomadAvatar {
    readonly reduced = matchMedia('(prefers-reduced-motion: reduce)');
    readonly icon: SVGSVGElement;
    tunnelPose?: TunnelPose;
    private readonly draw: ReturnType<typeof createRenderer>;
    private active = false;
    private motion?: Motion;
    private dust?: ReturnType<typeof createLandingDust>;
    private gust?: Gust;
    private startedAt = 0;
    private lastFrame = 0;

    constructor(private readonly host: HTMLElement, signal: AbortSignal) {
        const source = new DOMParser().parseFromString(artwork, 'image/svg+xml');
        const svg = this.icon = document.importNode(source.querySelector('svg')!, true);
        svg.classList.add('icon');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Nomad');
        host.append(svg);
        this.draw = createRenderer(svg);
        this.reduced.addEventListener('change', this.sync, { signal });
        signal.addEventListener('abort', () => {
            gsap.ticker.remove(this.tick);
            this.rest();
        }, { once: true });
    }

    setActive(active: boolean) {
        if (this.active === active) return;
        this.active = active;
        if (active) {
            this.startedAt = gsap.ticker.time;
            // Camera and overlay have placed the marker. Draw the first pose before paint.
            if (!this.reduced.matches) {
                this.motion = LANDING;
                this.tick(this.startedAt);
            }
        }
        // Let the last safe reveal land before the expedition summary.
        if (!active && this.motion && this.motion !== LANDING) return;
        this.sync();
    }

    private readonly sync = () => {
        if (this.active && !this.reduced.matches) {
            gsap.ticker.add(this.tick);
        } else {
            gsap.ticker.remove(this.tick);
            this.gust = undefined;
            this.rest();
            this.draw(0, undefined, this.host.classList);
        }
    };

    blow(direction: Direction) {
        if (this.active && !this.reduced.matches) {
            this.gust = { direction, start: (gsap.ticker.time - this.startedAt) * 1000 };
        }
    }

    play(kind: Move['kind'], seconds: number) {
        if (!this.active || this.reduced.matches) return;
        if (this.motion === LANDING) this.rest();
        this.motion = { kind, start: (gsap.ticker.time - this.startedAt) * 1000, duration: seconds * 1000 };
        this.host.classList.toggle('hopping', kind === 'reveal');
        this.host.classList.toggle('walking', kind === 'walk');
        if (kind === 'walk') this.host.style.setProperty('--walk-grow', walkGrowMs(this.motion.duration) + 'ms');
    }

    rest() {
        if (this.motion === LANDING) {
            this.dust?.remove();
            this.dust = undefined;
            this.icon.querySelector('[data-part="body"]')!.removeAttribute('opacity');
            if (this.lastFrame < LANDING_MS) this.draw(this.lastFrame, undefined, this.host.classList);
        }
        this.motion = undefined;
        this.tunnelPose = undefined;
        this.host.classList.remove('hopping', 'walking');
        this.host.style.removeProperty('--walk-grow');
    }

    private readonly tick = (seconds: number) => {
        const time = (seconds - this.startedAt) * 1000;
        if (this.gust && time - this.gust.start >= GUST_MS) this.gust = undefined;
        if (!this.motion && !this.tunnelPose && !this.gust && time - this.lastFrame < 1000 / 30) return;
        this.lastFrame = time;
        if (this.motion?.kind === 'landing') {
            if (time >= LANDING_MS) this.rest();
            else if (time > LANDING.duration) {
                this.dust ??= createLandingDust(this.icon);
                this.dust.draw(time);
            }
        } else if (this.motion && time >= this.motion.start + this.motion.duration + SETTLE_MS) {
            this.rest();
            if (!this.active) return this.sync();
        }
        this.draw(time, this.motion, this.host.classList, this.tunnelPose, this.gust);
    };
}
