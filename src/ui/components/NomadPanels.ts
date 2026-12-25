import { difficultyNames } from '../../config/presets';
import type { Board } from '../../game/board/Board';
import { element } from '../dom';
import type { Direction } from '../../game/nomad/Wind';
import { angles } from './ExpeditionPanel';
import { reducedMotion } from '../motion';

/** Keep the glow and the original SVG on the same rotation axis in every layout. */
export class WindArrow {
    private readonly node = element('span', 'wind-arrow');
    private readonly glow = element('span', 'wind-glow');

    constructor(image: HTMLImageElement) {
        image.replaceWith(this.node);
        this.node.append(this.glow, image);
    }

    /** Turn along the shortest arc. Initial placement and layout changes are instant. */
    point(direction: Direction | null) {
        if (!direction) return;
        const angle = angles[direction];
        const previous = parseFloat(this.node.style.rotate);
        if (previous === angle) return;
        this.node.style.rotate = angle + 'deg';
        if (!Number.isFinite(previous) || reducedMotion()) return;
        const arc = (angle - previous + 540) % 360 - 180;
        this.node.animate([{ rotate: previous + 'deg' }, { rotate: previous + arc + 'deg' }],
            { duration: 415, easing: 'cubic-bezier(.33,1,.67,1)' });
        this.node.animate([{ scale: 1 }, { scale: 1.24 }, { scale: 1 }], 420);
        const dim = { opacity: 0, scale: .72 };
        this.glow.animate([dim, { opacity: 1, scale: 1 }, dim], 420);
    }

    cancel() {
        this.node.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    }
}

export function nomadButton(label: string, onClick: () => void, className = '') {
    const control = element('button', className, label);
    control.type = 'button';
    control.addEventListener('click', onClick);
    return control;
}

/** Nodes owned by the round. Layouts may move them but must return them on removal. */
export interface NomadSlots {
    map: HTMLElement;
    zoom: HTMLElement;
    kit: HTMLElement;
    summary: HTMLElement;
}

export function nomadTitle(board: Board) {
    const title = element('div', 'nomad-title');
    const { preset } = board.config;
    const level = preset ? difficultyNames[preset] : 'Custom';
    title.append(element('b', '', 'Nomad'), element('small', '', `${level} · ${board.width} × ${board.height}`));
    return title;
}
