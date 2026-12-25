import { element } from '../dom';

const paths = {
    start: 'M5.5 5a2 2 0 0 1 3-1.73l12 7a2 2 0 0 1 0 3.46l-12 7a2 2 0 0 1-3-1.73Z',
    guide: 'M12 5.75C9.6 4.1 6.3 3.6 3.2 4.25A1.5 1.5 0 0 0 2 5.72V17.1a1 1 0 0 0 1.2.98' +
        'C6.3 17.43 9.6 17.93 12 19.58C14.4 17.93 17.7 17.43 20.8 18.08A1 1 0 0 0 22 17.1V5.72' +
        'a1.5 1.5 0 0 0-1.2-1.47C17.7 3.6 14.4 4.1 12 5.75ZM12 5.75V19.58',
    achievements: 'M7.5 3h9a1.5 1.5 0 0 1 1.5 1.5V9a6 6 0 0 1-12 0V4.5A1.5 1.5 0 0 1 7.5 3Z' +
        'M6 5H3a1 1 0 0 0-1 1v1a5 5 0 0 0 5 5M18 5h3a1 1 0 0 1 1 1v1a5 5 0 0 1-5 5M12 15v6m-4.5 0h9',
    settings: 'M11.1 2L12.9 2Q14 2 14.2 3.1C14.5 4.8 15.3 5.2 16.7 4.2Q17.7 3.5 18.4 4.3' +
        'L19.7 5.6Q20.5 6.3 19.8 7.3C18.9 8.7 19.2 9.5 20.9 9.8Q22 10 22 11.1' +
        'L22 12.9Q22 14 20.9 14.2C19.2 14.5 18.9 15.3 19.8 16.7Q20.5 17.7 19.7 18.4' +
        'L18.4 19.7Q17.7 20.5 16.7 19.8C15.3 18.9 14.5 19.2 14.2 20.9Q14 22 12.9 22' +
        'L11.1 22Q10 22 9.8 20.9C9.5 19.2 8.7 18.9 7.3 19.8Q6.3 20.5 5.6 19.7' +
        'L4.3 18.4Q3.5 17.7 4.2 16.7C5.2 15.3 4.8 14.5 3.1 14.2Q2 14 2 12.9' +
        'L2 11.1Q2 10 3.1 9.8C4.8 9.5 5.2 8.7 4.2 7.3Q3.5 6.3 4.3 5.6' +
        'L5.6 4.3Q6.3 3.5 7.3 4.2C8.7 5.2 9.5 4.8 9.8 3.1Q10 2 11.1 2Z',
    credits: 'M2 20a7.25 6.5 0 0 1 14.5 0M16 3.75a3.75 3.75 0 0 1 0 7.25M18 14.1c2.4 1.12 4 3.25 4 5.9',
    next: 'M3 4l6 6-6 6',
};

const ns = 'http://www.w3.org/2000/svg';

function glyph(name: keyof typeof paths) {
    const svg = document.createElementNS(ns, 'svg');
    const next = name === 'next';
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', next ? '0 0 12 20' : '0 0 24 24');
    svg.classList.add(next ? 'home-arrow' : 'home-icon');
    function path(d: string) {
        const node = document.createElementNS(ns, 'path');
        node.setAttribute('d', d);
        svg.append(node);
        return node;
    }
    const outline = path(paths[name]);
    if (name === 'start') outline.classList.add('solid');
    if (name === 'guide') {
        path('M5.5 8.5q1.5 0 3 .5m-3 3.5q1.5 0 3 .5m7-4q1.5-.5 3-.5m-3 4.5q1.5-.5 3-.5')
            .setAttribute('stroke-width', '1.6');
    }
    if (name === 'achievements') {
        path('M12 5.5l1.1 2.1 2.35.4-1.7 1.65.4 2.35L12 10.9 9.85 12l.4-2.35L8.55 8l2.35-.4Z')
            .classList.add('solid');
    }
    if (name === 'settings' || name === 'credits') {
        const circle = document.createElementNS(ns, 'circle');
        const gear = name === 'settings';
        circle.setAttribute('cx', gear ? '12' : '9.25');
        circle.setAttribute('cy', gear ? '12' : '7.25');
        circle.setAttribute('r', gear ? '3.5' : '3.75');
        svg.append(circle);
    }
    return svg;
}

export function homeButton(name: Exclude<keyof typeof paths, 'next'>, label: string, click: () => void) {
    const control = element('button', name === 'start' ? 'home-action start' : 'home-action');
    control.type = 'button';
    control.addEventListener('click', click);
    control.append(element('span', 'home-surface'), glyph(name), element('span', 'home-label', label), glyph('next'));
    return control;
}
