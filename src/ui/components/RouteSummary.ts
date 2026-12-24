import type { WalkPlan } from '../../game/modes/NomadMode';
import { element } from '../dom';
import { icon } from '../icon';

export class RouteSummary {
    readonly node = element('div', 'route-summary');
    private readonly steps = element('span');
    private readonly cost = element('strong');
    private readonly free = element('span', 'route-free');
    private readonly note = element('span', 'route-note');

    constructor() {
        this.node.setAttribute('role', 'status');
        const energy = element('span', 'route-energy');
        energy.append(icon('lightning', 'Stamina'), this.cost);
        this.node.append(this.steps, energy, this.free, this.note);
        this.node.hidden = true;
    }

    update(plan: WalkPlan | null, tunnel: boolean, remaining?: number) {
        this.node.hidden = !plan;
        if (!plan) return;
        const { state, route } = plan;
        this.node.dataset.state = state;
        const count = route?.steps.length ?? 0;
        this.steps.textContent = count === 1 ? '1 step' : count + ' steps';
        const restored = plan.state !== 'blocked' && plan.state !== 'short' && plan.recovered;
        const cost = route?.cost ?? 0;
        this.node.toggleAttribute('data-pickup', !!cost && !!restored);
        const debit = cost ? '−' + cost : String(cost);
        this.cost.textContent = !cost && restored ? '+' + restored
            : debit + (restored ? ' (+' + restored + ')' : '');
        this.cost.classList.toggle('recovery', !cost && !!restored);
        this.free.textContent = (route?.costs.filter(cost => cost === 0).length ?? 0) + ' free';
        this.note.textContent = state === 'blocked' ? 'No open path' : state === 'short' ? 'Not enough stamina'
            : state === 'last' ? 'Last stamina' : tunnel ? 'Free tunnel' : '';
        if (remaining !== undefined && !this.note.textContent) {
            this.note.append('Left ', element('b', '', String(remaining)));
        }
    }
}
