import { element } from '../dom';

const symbols = {
    Classic: `<g fill="none" stroke="currentColor" stroke-width="2.35" stroke-linejoin="round" stroke-linecap="round">
          <circle cx="13" cy="19" r="10"/>
          <path d="M6.9 18.8a6.1 6.1 0 0 1 4.4-5.6M16.4 9.3l2-3.1 6 4.3-2.6 3M21 8l1.6-2.2M26 3l1.5-1.2m.3 5.2 2.3.4M21 2l-.4-1"/>
        </g>`,
    Nomad: `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.15">
          <circle cx="16" cy="16" r="13"/>
          <path d="M16 3v2.6M16 26.4V29M3 16h2.6M26.4 16H29M22.3 9.7l-3.5 9.1-9.1 3.5 3.5-9.1z"/>
          <path d="M22.3 9.7 13.2 13.2l5.6 5.6z" fill="currentColor" stroke-width="1"/>
        </g>`,
};

export function glyph(className: string, viewBox: string, markup: string) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add(className);
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = markup;
    return svg;
}

export function action(className: string, click: () => void) {
    const control = element('button', className);
    control.type = 'button';
    control.addEventListener('click', click);
    return control;
}

export function modeSymbol(name: keyof typeof symbols) {
    return glyph('mode-symbol', '0 0 32 32', symbols[name]);
}

export function nextArrow() {
    return glyph('mode-next', '0 0 20 24', '<path d="m6 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>');
}

export function cardHeading(name: string) {
    const heading = element('h1');
    const title = element('span', '', 'Select ');
    title.append(element('strong', '', name));
    heading.append(title);
    return heading;
}

export function backButton(back: () => void) {
    const previous = action('mode-back', back);
    previous.append(glyph('mode-back-arrow', '0 0 24 24', '<path d="M20.5 12H4m6.8-6.8L4 12l6.8 6.8" stroke="currentColor" stroke-width="2.25" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'), 'Back');
    return previous;
}
