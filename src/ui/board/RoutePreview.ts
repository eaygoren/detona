import type { WalkPlan } from '../../game/modes/NomadMode';
import type { Position } from '../../types/game';
import type { BoardView } from './BoardView';

const svg = 'http://www.w3.org/2000/svg';

function coordinate(node: SVGElement, name: string, value: number) {
    const text = String(value);
    if (node.getAttribute(name) !== text) node.setAttribute(name, text);
}

/** A temporary drawing above the grid. No tile or gameplay state is changed by a preview. */
export class RoutePreview {
    readonly layer = document.createElementNS(svg, 'svg');
    private readonly marker = document.createElementNS(svg, 'rect');
    private readonly segments: SVGLineElement[] = [];
    private visible = 0;

    constructor(private readonly view: Pick<BoardView, 'grid' | 'size' | 'center'>) {
        this.layer.classList.add('route-layer');
        this.layer.setAttribute('aria-hidden', 'true');
        this.marker.setAttribute('width', String(view.size - 5));
        this.marker.setAttribute('height', String(view.size - 5));
        this.marker.setAttribute('rx', '6');
        view.grid.append(this.layer);
    }

    clear() {
        this.visible = 0;
        this.segments.length = 0;
        this.layer.replaceChildren();
        this.view.grid.classList.remove('planning');
    }

    draw(origin: Position, plan: WalkPlan) {
        const { state, route, target } = plan;
        const { size } = this.view;
        if (!this.marker.parentNode) {
            this.view.grid.classList.add('planning');
            this.layer.append(this.marker);
        }
        if (this.layer.dataset.state !== state) this.layer.dataset.state = state;
        // While scrubbing, reuse lines up to the longest route. clear() releases them all.
        const count = route?.steps.length ?? 0;
        for (let i = count; i < this.visible; i++) this.segments[i].style.display = 'none';
        let a = this.view.center(origin);
        route?.steps.forEach((step, index) => {
            const b = this.view.center(step);
            let segment = this.segments[index];
            if (!segment) {
                segment = document.createElementNS(svg, 'line');
                this.segments.push(segment);
                this.layer.insertBefore(segment, this.marker);
            } else if (index >= this.visible) {
                segment.style.display = '';
            }
            coordinate(segment, 'x1', a.x);
            coordinate(segment, 'y1', a.y);
            coordinate(segment, 'x2', b.x);
            coordinate(segment, 'y2', b.y);
            segment.classList.toggle('free', route.costs[index] === 0);
            segment.classList.toggle('headwind', route.costs[index] === 2);
            a = b;
        });
        this.visible = count;
        coordinate(this.marker, 'x', target.x * size + 1);
        coordinate(this.marker, 'y', target.y * size + 1);
        this.marker.classList.toggle('free', route?.cost === 0);
    }
}
