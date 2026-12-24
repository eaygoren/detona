import type { WalkPlan } from '../../game/modes/NomadMode';
import type { Position } from '../../types/game';
import type { BoardView } from './BoardView';

const svg = 'http://www.w3.org/2000/svg';

/** A temporary drawing above the grid. No tile or gameplay state is changed by a preview. */
export class RoutePreview {
    readonly layer = document.createElementNS(svg, 'svg');

    constructor(private readonly view: Pick<BoardView, 'grid' | 'size' | 'center'>) {
        this.layer.classList.add('route-layer');
        this.layer.setAttribute('aria-hidden', 'true');
        view.grid.append(this.layer);
    }

    clear() {
        this.layer.replaceChildren();
        this.view.grid.classList.remove('planning');
    }

    draw(origin: Position, plan: WalkPlan) {
        const { state, route, target } = plan;
        const { size } = this.view;
        this.view.grid.classList.add('planning');
        this.layer.replaceChildren();
        this.layer.dataset.state = state;
        let a = this.view.center(origin);
        route?.steps.forEach((step, index) => {
            const b = this.view.center(step);
            const segment = document.createElementNS(svg, 'line');
            segment.setAttribute('x1', String(a.x));
            segment.setAttribute('y1', String(a.y));
            segment.setAttribute('x2', String(b.x));
            segment.setAttribute('y2', String(b.y));
            if (route.costs[index] === 0) segment.classList.add('free');
            if (route.costs[index] === 2) segment.classList.add('headwind');
            this.layer.append(segment);
            a = b;
        });
        const marker = document.createElementNS(svg, 'rect');
        marker.setAttribute('x', String(target.x * size + 1));
        marker.setAttribute('y', String(target.y * size + 1));
        marker.setAttribute('width', String(size - 5));
        marker.setAttribute('height', String(size - 5));
        marker.setAttribute('rx', '6');
        if (route?.cost === 0) marker.classList.add('free');
        this.layer.append(marker);
    }
}
