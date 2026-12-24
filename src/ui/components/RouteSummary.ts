import type { WalkPlan } from '../../game/modes/NomadMode';
import { element } from '../dom';
import { icon } from '../icon';

function setText(node: HTMLElement, text: string) {
    if (node.textContent === text) return;
    // Keep plain text nodes in place. Replacing children can invalidate the entire board.
    if (text && node.firstChild instanceof Text && !node.firstChild.nextSibling) node.firstChild.data = text;
    else node.textContent = text;
}

export class RouteSummary {
    readonly node = element('div', 'route-summary');
    private readonly steps = element('span');
    private readonly cost = element('strong');
    private readonly free = element('span', 'route-free');
    private readonly note = element('span', 'route-note');
    private readonly left = element('b');

    constructor() {
        this.node.setAttribute('role', 'status');
        const energy = element('span', 'route-energy');
        energy.append(icon('lightning', 'Stamina'), this.cost);
        this.node.append(this.steps, energy, this.free, this.note);
        this.node.hidden = true;
    }

    update(plan: WalkPlan | null, tunnel: boolean, remaining?: number) {
        if (this.node.hidden !== !plan) this.node.hidden = !plan;
        if (!plan) return;
        const { state, route } = plan;
        if (this.node.dataset.state !== state) this.node.dataset.state = state;
        const count = route?.steps.length ?? 0;
        setText(this.steps, count === 1 ? '1 step' : count + ' steps');
        const restored = plan.state !== 'blocked' && plan.state !== 'short' && plan.recovered;
        const cost = route?.cost ?? 0;
        this.node.toggleAttribute('data-pickup', !!cost && !!restored);
        const debit = cost ? '−' + cost : String(cost);
        setText(this.cost, !cost && restored ? '+' + restored
            : debit + (restored ? ' (+' + restored + ')' : ''));
        this.cost.classList.toggle('recovery', !cost && !!restored);
        setText(this.free, (route?.costs.filter(cost => cost === 0).length ?? 0) + ' free');
        const note = state === 'blocked' ? 'No open path' : state === 'short' ? 'Not enough stamina'
            : state === 'last' ? 'Last stamina' : tunnel ? 'Free tunnel' : '';
        if (remaining !== undefined && !note) {
            if (!this.left.parentNode) this.note.replaceChildren('Left ', this.left);
            setText(this.left, String(remaining));
        } else setText(this.note, note);
    }
}
