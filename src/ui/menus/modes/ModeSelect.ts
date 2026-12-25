import { element } from '../../dom';
import { action, backButton, cardHeading, modeSymbol, nextArrow } from '../CardMenu';
import { classicScene } from './classic';
import { nomadScene } from './nomad';
import { animateCard } from './scene';
import sunset from './classic.svg?raw';
import mountains from './nomad.svg?raw';

const modes = {
    Classic: {
        description: 'Read the numbers, flag the mines and clear every safe tile.',
        image: sunset,
        prepare: classicScene,
    },
    Nomad: {
        description: 'Move through the fog, reveal nearby tiles and teleport to survive.',
        image: mountains,
        prepare: nomadScene,
    },
};

function card(name: keyof typeof modes, select: () => void) {
    const mode = modes[name];
    const button = action('mode-card mode-' + name.toLowerCase(), select);
    const picture = element('span', 'mode-picture');
    picture.setAttribute('aria-hidden', 'true');
    // The bundled artwork is inline so the moving parts can be animated independently.
    picture.innerHTML = mode.image;
    const label = element('span', 'mode-label');
    label.append(modeSymbol(name), name, nextArrow());
    const description = element('span', 'mode-description', mode.description);
    description.id = 'mode-description-' + name.toLowerCase();
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-describedby', description.id);
    button.append(element('span', 'mode-surface'), picture, label, description);
    animateCard(button, mode.prepare(picture.querySelector('svg')!));
    return button;
}

export function modeSelect(select: (nomad: boolean) => void, back: () => void) {
    const section = element('section', 'card-menu mode-select');
    const choices = element('div', 'modes');
    choices.append(card('Classic', () => select(false)), card('Nomad', () => select(true)));
    section.append(cardHeading('Mode'), choices, backButton(back));
    return section;
}
