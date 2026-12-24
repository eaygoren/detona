import { element, logo } from '../dom';

export function credits() {
    const section = element('section', 'credits');
    const details = element('div', 'credits-details');
    details.append(
        element('h2', '', 'Sounds'),
        element('p', '', 'Serge Quadrado Music\nLesiakower from pixabay.com\nUniversfield from pixabay.com\nAudioAtlant from pixabay.com'),
        element('hr'), element('h2', '', 'Tech Stack'),
        element('p', '', 'HTML · CSS · TypeScript · GSAP · Howler.js · Vite · Tauri'),
        element('hr'), element('p', 'copyright', '© 2026 Black Hope. All rights reserved.'),
    );
    section.append(
        logo('game_logo_small', 'credits-logo', 'Detona'),
        details,
        logo('black_hope_logo_small', 'studio-logo', 'Black Hope'),
    );
    return section;
}
