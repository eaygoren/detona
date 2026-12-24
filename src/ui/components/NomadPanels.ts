import { difficultyNames } from '../../config/presets';
import type { Board } from '../../game/board/Board';
import { element } from '../dom';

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
