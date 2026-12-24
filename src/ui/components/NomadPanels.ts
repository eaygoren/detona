import { difficultyNames } from '../../config/presets';
import type { Board } from '../../game/board/Board';
import { element } from '../dom';
import type { Direction } from '../../game/nomad/Wind';
import { angles } from './ExpeditionPanel';

/** Turn along the shortest arc. Initial placement and layout changes are instant. */
export function pointWind(image: HTMLElement, direction: Direction | null) {
    if (!direction) return;
    const angle = angles[direction];
    const previous = parseFloat(image.style.rotate);
    if (previous === angle) return;
    image.style.rotate = angle + 'deg';
    if (!Number.isFinite(previous) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const arc = (angle - previous + 540) % 360 - 180;
    image.animate([{ rotate: previous + 'deg' }, { rotate: previous + arc + 'deg' }],
        { duration: 415, easing: 'cubic-bezier(.33,1,.67,1)' });
    image.animate([{ scale: 1 }, { scale: 1.24, filter: 'drop-shadow(0 0 6px #8fe3ff)' }, { scale: 1 }], 420);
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
