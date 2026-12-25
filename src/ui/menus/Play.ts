import { difficultyNames, NOMAD_PRESETS, PRESETS } from '../../config/presets';
import type { GameConfig, PresetName } from '../../types/game';
import { element } from '../dom';
import { action, backButton, cardHeading, glyph, modeSymbol, nextArrow } from './CardMenu';
import { trackCard } from './modes/scene';
import { landscape } from './difficulty/landscape';
import shared from './difficulty/shared.svg?raw';

function statistics(config: GameConfig) {
    const stats = element('span', 'level-stats');
    const size = element('span');
    size.append(glyph('level-grid', '0 0 24 24', `
        <g stroke="currentColor" fill="none" stroke-width="2">
            <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="3.25"/>
            <path d="M9 3v18M15 3v18M3 9h18M3 15h18" stroke-width="1.5"/>
        </g>`), `${config.cols}×${config.rows}`);
    const count = element('span');
    count.append(modeSymbol('Classic'), String(config.mines));
    stats.append(size, count);
    return stats;
}

function card(config: GameConfig & { preset: PresetName }, rank: number, start: (config: GameConfig) => void) {
    const name = difficultyNames[config.preset];
    const control = action('level-card ' + config.preset, () => start(config));
    control.setAttribute('aria-label', name);
    control.setAttribute('aria-description', `${config.cols} by ${config.rows}, ${config.mines} mines`);

    const details = element('span', 'level-details');
    const pips = element('span', 'level-pips');
    pips.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 4; i++) pips.append(element('i', i <= rank ? 'lit' : ''));
    const title = element('span', 'level-name', name);
    title.append(nextArrow());
    details.append(pips, title, statistics(config));
    control.append(element('span', 'level-surface'), landscape(config.preset), details);
    trackCard(control);
    return control;
}

export function difficultySelect(nomad: boolean, start: (config: GameConfig) => void, back: () => void) {
    const section = element('section', 'card-menu difficulty-select');
    const mode = nomad ? 'Nomad' : 'Classic';
    section.dataset.mode = mode;
    section.innerHTML = shared;
    const header = element('header');
    const subtitle = element('span', 'level-mode');
    subtitle.append(modeSymbol(mode), mode);
    header.append(cardHeading('Difficulty'), subtitle);
    const choices = element('div', 'difficulty');
    const presets = Object.values(nomad ? NOMAD_PRESETS : PRESETS);
    presets.forEach((config, rank) => choices.append(card(config, rank, start)));
    section.append(header, choices, backButton(back));
    return section;
}
