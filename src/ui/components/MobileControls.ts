import { element } from '../dom';
import { icon } from '../icon';

type Tool = 'open' | 'flag' | 'insight';

function control(label: string, text = '') {
    const button = element('button', '', text);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    return button;
}

export class MobileControls {
    readonly zoom = element('div', 'classic-zoom');
    readonly minus = control('Zoom out', '−');
    readonly fit = control('Fit board');
    readonly plus = control('Zoom in', '+');
    readonly actions = element('footer', 'mobile-actions');
    private readonly buttons = {
        open: control('Reveal', 'Reveal'),
        flag: control('Flag', 'Flag'),
        insight: control('Insight', 'Insight'),
    };
    private previous: 'open' | 'flag' = 'open';
    private selected: Tool = 'open';

    constructor() {
        this.zoom.append(this.minus, this.fit, this.plus);
        this.buttons.open.prepend(element('i', 'reveal-symbol'));
        this.buttons.flag.prepend(icon('board-flag'));
        this.buttons.insight.prepend(icon('eye'));
        for (const key of Object.keys(this.buttons) as Tool[]) {
            const button = this.buttons[key];
            button.dataset.tool = key;
            button.addEventListener('click', () => {
                this.select(key === 'insight' && key === this.selected ? this.previous : key);
            });
            this.actions.append(button);
        }
        this.select('open');
    }

    get active() { return this.actions.isConnected; }
    get tool() { return this.selected; }

    private select(tool: Tool) {
        this.selected = tool;
        if (tool !== 'insight') this.previous = tool;
        for (const button of Object.values(this.buttons)) {
            button.setAttribute('aria-pressed', String(button.dataset.tool === tool));
        }
    }

    usedInsight() {
        this.select(this.previous);
    }

    update(charges: number, gameOver: boolean) {
        this.buttons.open.disabled = this.buttons.flag.disabled = gameOver;
        this.buttons.insight.disabled = !charges || gameOver;
        if (this.buttons.insight.disabled && this.selected === 'insight') this.usedInsight();
    }

    updateZoom(scale: number, maximum: number) {
        const label = Number(scale.toFixed(1)) + '×';
        if (this.fit.textContent !== label) this.fit.textContent = label;
        this.minus.disabled = scale <= 1;
        this.plus.disabled = scale >= maximum;
    }
}
