import type { EnergyChange, Outcome } from '../game/GameEngine';
import type { NomadMode, Pickup } from '../game/modes/NomadMode';
import type { Position } from '../types/game';
import type { BoardView } from '../ui/board/BoardView';
import type { NomadControls } from '../ui/components/NomadControls';
import type { StaminaMeter } from '../ui/components/StaminaMeter';
import { element } from '../ui/dom';
import { Burst } from './Burst';
import { NomadParticles, sendEnergy, supplyBurst, windBurst } from './NomadParticles';

const ease = 'cubic-bezier(.33,1,.67,1)';

/** Use the label's space only when the amounts would overlap text or the wind arrow. */
function amountScale(meter: StaminaMeter, group: HTMLElement) {
    const value = meter.current.parentElement!;
    const wind = value.closest('.portrait-energy')?.querySelector('[data-stat="wind"]');
    const rect = group.getBoundingClientRect();
    if (wind ? rect.right + 6 < wind.getBoundingClientRect().left
        : rect.left > value.previousElementSibling!.getBoundingClientRect().right + 3) return;
    const room = value.getBoundingClientRect().left - meter.bolt.getBoundingClientRect().right - 9;
    return Math.min(1, room / rect.width);
}

const rise = [
    { opacity: 0, transform: 'translateY(.35em)' },
    { opacity: 1, transform: 'translateY(-.04em) scale(1.18)', offset: .14 },
    { opacity: 1, transform: 'translateY(-.4em)', offset: .62 },
    { opacity: 0, transform: 'translateY(-.65em)' },
];

class Amounts {
    readonly group = element('span', 'stamina-delta');
    private readonly cost = element('span', 'energy-cost');
    private readonly gain = element('span', 'energy-gain');

    mount(meter: StaminaMeter, change: EnergyChange) {
        this.group.classList.remove('compact');
        this.group.style.scale = '';
        this.group.setAttribute('aria-hidden', 'true');
        if (change.spent) {
            this.cost.textContent = '−' + change.spent;
            this.group.append(this.cost);
        }
        if (change.gain) {
            this.gain.textContent = '+' + change.gain;
            this.group.append(this.gain);
        }
        meter.current.parentElement!.append(this.group);
    }

    play(fx: Burst, gainDelay: number, scale?: number) {
        if (scale !== undefined) {
            this.group.classList.add('compact');
            this.group.style.scale = String(scale);
        }
        const duration = this.gain.parentElement ? gainDelay + 650 : 650;
        if (this.cost.parentElement) fx.animate(this.cost, rise, 650, 0, () => this.cost.remove());
        if (this.gain.parentElement) fx.animate(this.gain, rise, 650, gainDelay, () => this.gain.remove());
        fx.animate(this.group, [{ transform: 'translateY(.1em)' }, { transform: 'translateY(-.1em)' }],
            duration, 0, () => this.group.remove());
    }
}

/** The numeric counter is already final. Animate only the fill and the two signed amounts. */
function energyMeter(fx: Burst, meter: StaminaMeter, change: EnergyChange, capacity: number,
    amounts: Amounts, scale?: number) {
    const { before, spent, gain, chord, pickups } = change;
    const crystal = pickups.some(item => item.kind === 'crystal' && item.gain);
    const grant = crystal ? 455 : chord.length ? 125 : 245;
    const gainDelay = crystal ? 210 : grant - 35;
    amounts.play(fx, gainDelay, scale);
    const duration = gain ? grant + 290 : 300;
    const frame = (n: number, ms: number) => ({
        width: 100 * Math.max(n, 0) / capacity + '%', offset: ms / duration, easing: ease,
    });
    const paid = before - spent;
    const frames = [frame(before, 0)];
    if (spent) frames.push(frame(paid, Math.min(300, gain ? grant : duration)));
    if (gain) {
        if (!spent || grant > 300) frames.push(frame(paid, grant));
        frames.push(frame(paid + gain, duration));
        const glow = [{ filter: 'none' }, { filter: 'drop-shadow(0 0 5px #60ffc6)' }, { filter: 'none' }];
        fx.animate(meter.track, glow, 425, grant - 65);
        fx.animate(meter.bolt, [{ scale: 1 }, { scale: 1.14, filter: 'drop-shadow(0 0 6px #63fbb4)' },
            { scale: 1 }], 425, grant - 65);
        fx.animate(meter.current, [{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], 425, grant - 65);
    }
    meter.trackFill(fx.animate(meter.fill, frames, duration));
}

/** Presentation only. Route steps and camera arrivals provide the actual pickup locations. */
export class NomadFeedback {
    private readonly items = new NomadParticles();
    private readonly amounts = new Amounts();
    private prepared = false;
    private readonly meter = new Burst();
    private readonly wind = new Burst();

    constructor(private readonly root: HTMLElement, private readonly view: BoardView,
        private readonly controls: NomadControls, private readonly mode: NomadMode) {
        const { signal } = view;
        const clear = () => {
            this.items.clear();
            this.meter.clear();
            this.wind.clear();
            const arrow = root.querySelector('[data-stat="wind"] .icon');
            arrow?.getAnimations().forEach(animation => animation.cancel());
        };
        signal.addEventListener('abort', clear, { once: true });
        view.explorer!.reduced.addEventListener('change', clear, { signal });
        window.addEventListener('resize', clear, { signal });
    }

    // Wait until the first reveal has returned. A quick pickup can also use the pools immediately.
    private prepare() {
        if (this.prepared) return;
        this.prepared = true;
        const { signal, explorer } = this.view;
        const warm = () => {
            if (!signal.aborted && !explorer!.reduced.matches) this.items.prepare();
        };
        if (typeof requestIdleCallback === 'function') {
            const id = requestIdleCallback(warm);
            signal.addEventListener('abort', () => cancelIdleCallback(id), { once: true });
        } else {
            const id = window.setTimeout(warm, 100);
            signal.addEventListener('abort', () => clearTimeout(id), { once: true });
        }
    }

    // Sample once per arrival. Between pickups camera and HUD geometry can both change.
    private measureTransfers(pickups: Pickup[], chord: Position[]) {
        const crystals = pickups.filter(item => item.kind === 'crystal' && item.gain);
        if (!crystals.length && !chord.length) return;
        const root = this.root.getBoundingClientRect();
        const track = this.controls.meter.track.getBoundingClientRect();
        const end = {
            x: track.left - root.left + track.width * this.mode.stamina / this.mode.capacity,
            y: track.top - root.top + track.height / 2,
        };
        const source = (point: Position, crystal: boolean) => {
            const tile = this.view.tileAt(point);
            // Measure the cell, as the tile itself can still be springing open.
            const cell = tile.parentElement!.getBoundingClientRect();
            const fraction = crystal && (tile.dataset.clue || tile.textContent) ? 9 / 40 : 18.5 / 40;
            return { x: cell.left - root.left + cell.width * fraction, y: cell.top - root.top + cell.height * fraction };
        };
        const origins = chord.map(point => source(point, false));
        const gems = crystals.map(point => source(point, true));
        return () => {
            if (origins.length) sendEnergy(this.items, this.root, origins, end, false);
            for (const gem of gems) sendEnergy(this.items, this.root, [gem], end, true);
        };
    }

    collect(item: Pickup) {
        if (this.view.explorer!.reduced.matches) return;
        if (item.kind === 'crystal' && item.gain) this.measureTransfers([item], [])?.();
        supplyBurst(this.items, this.view.tileAt(item), item.kind, item.depleted);
    }

    play({ energy, result, windChanged }: Outcome) {
        if (this.view.explorer!.reduced.matches) return;
        const { position, wind, capacity } = this.mode;
        if (!position) return;
        this.prepare();
        const { viewport } = this.view;
        const meter = this.controls.meter;
        const change = energy && (energy.spent || energy.gain) ? energy : undefined;
        if (change) {
            this.meter.clear();
            this.amounts.mount(meter, change);
        }

        // After the signed numbers are present, batch all layout reads before the first animation.
        const scale = change && amountScale(meter, this.amounts.group);
        const size = windChanged && wind.direction && { x: viewport.clientWidth, y: viewport.clientHeight };
        // Earlier stops have already played inside Camera.walk.
        const here = energy?.pickups.filter(p => this.mode.standingAt(p.x, p.y)) ?? [];
        const transfer = energy && this.measureTransfers(here, energy.chord);

        if (size && wind.direction) {
            this.wind.clear();
            windBurst(this.wind, this.items, viewport, wind.direction, size);
            this.view.explorer!.blow(wind.direction);
        }
        if (change) energyMeter(this.meter, meter, change, capacity, this.amounts, scale);
        if (!energy) return;
        if (result === 'nomadCamp') supplyBurst(this.items, this.view.tileAt(position), 'build');
        transfer?.();
        for (const item of here) supplyBurst(this.items, this.view.tileAt(item), item.kind, item.depleted);
    }
}
