import { difficultyNames, NOMAD_PRESETS, PRESETS } from '../../config/presets';
import type { GameConfig } from '../../types/game';
import { button, element, menuTitle } from '../dom';
import { icon } from '../icon';

export function modeSelect(select: (nomad: boolean) => void) {
    const section = element('section', 'selection');
    section.append(menuTitle('Select', 'Mode'));
    const choices = element('div', 'choices modes');
    const classic = button('Classic', () => select(false));
    const nomad = button('Nomad', () => select(true), 'nomad-button');
    classic.prepend(icon('bomb'), ' ');
    nomad.prepend(icon('compass'), ' ');
    choices.append(
        classic,
        element('p', '', 'The full Detona experience with all mechanics'),
        nomad,
        element('p', '', 'Explore the board with limited visibility\nMove, reveal adjacent cells, teleport to survive'),
    );
    section.append(choices);
    return section;
}

export function difficultySelect(nomad: boolean, start: (config: GameConfig) => void) {
    const section = element('section', 'selection');
    const heading = menuTitle(nomad ? 'Nomad — Select' : 'Select', 'Difficulty');
    if (nomad) heading.prepend(icon('compass'), ' ');
    section.append(heading);
    const choices = element('div', 'choices difficulty');
    for (const config of Object.values(nomad ? NOMAD_PRESETS : PRESETS)) {
        const title = difficultyNames[config.preset];
        const choice = button(title, () => start(config), config.preset);
        choice.dataset.size = ` (${config.cols}×${config.rows})`;
        choices.append(choice);
    }
    section.append(choices);
    return section;
}
