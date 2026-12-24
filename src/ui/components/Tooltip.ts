import { element } from '../dom';

export class Tooltip {
    private readonly node = element('div', 'tooltip');

    constructor(private readonly root: HTMLElement) {
        root.append(this.node);
    }

    show(text: string, target: HTMLElement, cell = false) {
        if (!text) return this.hide();
        const parent = this.root.getBoundingClientRect();
        const rect = target.getBoundingClientRect();
        const scale = parent.width / this.root.offsetWidth;
        this.node.textContent = text;
        this.node.classList.add('visible');
        const tooltip = this.node.getBoundingClientRect();
        const width = tooltip.width / scale;
        const center = (rect.x + rect.width / 2 - parent.x) / scale;
        // The top border of a panel row is its separator. Board hints touch the cell.
        const gap = cell || target.matches('.classic-stat, .nomad-stat') ? 0 : 15;
        const top = (rect.top - parent.top - tooltip.height) / scale - gap;
        const inset = parseFloat(getComputedStyle(this.root).paddingLeft);
        this.node.style.left = Math.max(inset, Math.min(this.root.offsetWidth - inset - width, center - width / 2)) + 'px';
        this.node.style.top = (top >= 0 ? top : (rect.bottom - parent.top) / scale + gap) + 'px';
    }

    hide() {
        this.node.classList.remove('visible');
    }
}
