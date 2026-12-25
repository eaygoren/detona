import type { NomadMode, WalkPlan } from '../../game/modes/NomadMode';
import { element, setCounter } from '../dom';

/** Use the planner's capped pickups. A rejected route never awards a pickup. */
export function projectStamina(stamina: number, plan: WalkPlan | null) {
    const cost = plan?.route?.cost ?? 0;
    const gain = plan && (plan.state === 'ready' || plan.state === 'last') ? plan.recovered : 0;
    return { paid: Math.max(0, stamina - cost), remaining: Math.max(0, stamina - cost + gain) };
}

export class StaminaMeter {
    readonly track = element('div', 'stamina-track');
    readonly glow = element('span', 'stamina-glow');
    readonly fill = element('span', 'stamina-fill');
    readonly strip = element('div', 'stamina-strip');
    readonly current = element('span', 'stamina-current');
    readonly bolt: HTMLElement;
    private fillAnimation?: Animation;
    private readonly forecast?: HTMLElement;
    private readonly trail = element('div', 'return-trail');
    private readonly free = element('strong');

    constructor(private readonly mode: NomadMode, value: HTMLElement, summary: HTMLElement, inlineForecast = false) {
        this.bolt = value.parentElement!.querySelector<HTMLElement>('.icon')!;
        value.classList.add('stamina-value');
        value.append(this.current, element('small', '', ' / ' + mode.capacity));
        if (inlineForecast) {
            this.forecast = element('span', 'stamina-after');
            this.forecast.hidden = true;
            value.append(this.forecast);
        }
        // Clip the fill and forecasts, but let the recovery glow extend beyond the rail.
        const rail = element('span', 'stamina-rail');
        rail.append(this.fill, element('span', 'cost'), element('span', 'gain'));
        this.track.append(this.glow, rail);
        this.trail.append('Return trail', this.free);
        this.strip.append(this.trail, summary);
    }

    update(playing: boolean) {
        const { stamina, capacity, trail } = this.mode;
        setCounter(this.current, stamina);
        this.current.classList.toggle('low', stamina <= 3);
        const level = !playing || stamina > 3 || stamina <= 0 ? 'normal' : stamina === 1 ? 'last' : 'low';
        this.track.dataset.level = this.bolt.parentElement!.dataset.level = level;
        this.free.textContent = trail.length + ' free';
        this.free.dataset.steps = String(trail.length);
        this.track.style.setProperty('--energy', 100 * stamina / capacity + '%');
        this.preview(null);
    }

    trackFill(animation: Animation) {
        this.fillAnimation = animation;
        const release = () => {
            // A new fill may have started before the previous cancellation settles.
            if (this.fillAnimation === animation) this.fillAnimation = undefined;
        };
        animation.finished.then(release, release);
    }

    preview(plan: WalkPlan | null) {
        // A new route forecast always starts at the committed value.
        if (plan && this.fillAnimation) {
            this.fillAnimation.cancel();
            this.fillAnimation = undefined;
        }
        const { stamina, capacity } = this.mode;
        if (this.trail.hidden !== !!plan) this.trail.hidden = !!plan;
        const state = plan?.state ?? 'idle';
        if (this.track.dataset.state !== state) this.track.dataset.state = state;
        const { paid, remaining } = projectStamina(stamina, plan);
        if (this.forecast) {
            const hide = !plan || state === 'blocked' || state === 'short';
            if (this.forecast.hidden !== hide) this.forecast.hidden = hide;
            this.forecast.classList.toggle('recovery', remaining > stamina);
            setCounter(this.forecast, ' → ' + remaining);
        }
        const { style } = this.track;
        const paidWidth = 100 * paid / capacity + '%';
        const endWidth = 100 * remaining / capacity + '%';
        if (style.getPropertyValue('--paid') !== paidWidth) style.setProperty('--paid', paidWidth);
        if (style.getPropertyValue('--end') !== endWidth) style.setProperty('--end', endWidth);
        return remaining;
    }
}
