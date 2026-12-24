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
    readonly strip = element('div', 'stamina-strip');
    private readonly current = element('span');
    private readonly forecast?: HTMLElement;
    private readonly trail = element('div', 'return-trail');
    private readonly free = element('strong');

    constructor(private readonly mode: NomadMode, value: HTMLElement, summary: HTMLElement, inlineForecast = false) {
        value.append(this.current, element('small', '', ' / ' + mode.capacity));
        if (inlineForecast) {
            this.forecast = element('span', 'stamina-after');
            this.forecast.hidden = true;
            value.append(this.forecast);
        }
        this.track.append(element('span', 'cost'), element('span', 'gain'));
        this.trail.append('Return trail', this.free);
        this.strip.append(this.trail, summary);
    }

    update() {
        const { stamina, capacity, trail } = this.mode;
        setCounter(this.current, stamina);
        this.current.classList.toggle('low', stamina <= 3);
        this.free.textContent = trail.length + ' free';
        this.free.dataset.steps = String(trail.length);
        this.track.style.setProperty('--energy', 100 * stamina / capacity + '%');
        this.preview(null);
    }

    preview(plan: WalkPlan | null) {
        const { stamina, capacity } = this.mode;
        this.trail.hidden = !!plan;
        this.track.dataset.state = plan?.state ?? 'idle';
        const { paid, remaining } = projectStamina(stamina, plan);
        if (this.forecast) {
            this.forecast.hidden = !plan || plan.state === 'blocked' || plan.state === 'short';
            this.forecast.classList.toggle('recovery', remaining > stamina);
            setCounter(this.forecast, ' → ' + remaining);
        }
        this.track.style.setProperty('--paid', 100 * paid / capacity + '%');
        this.track.style.setProperty('--end', 100 * remaining / capacity + '%');
        return remaining;
    }
}
