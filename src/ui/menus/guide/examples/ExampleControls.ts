import { element } from '../../../dom';
import type { ExamplePlayer } from './ExamplePlayer';
import { exampleProgress } from './ExampleProgress';

const paths = {
    play: 'M7 4L19 12 7 20Z',
    pause: 'M8 5V19M16 5V19',
    replay: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
    previous: 'M15 5 8 12 15 19',
    next: 'M9 5 16 12 9 19',
    close: 'M6 6 18 18M6 18 18 6',
    details: 'M10 5 3 12 10 19M3 12H21',
};

export function glyph(name: keyof typeof paths) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.classList.add('example-glyph');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', paths[name]);
    if (name === 'play') path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
}

export function control(name: keyof typeof paths, label: string, action: () => void) {
    const button = element('button', 'example-control');
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.append(glyph(name));
    button.addEventListener('click', action);
    return button;
}

export function exampleControls(player: ExamplePlayer, keyboard: boolean) {
    const node = element('div', 'example-controls');
    const replay = control('replay', 'Restart example', () => player.restart(true));
    const previous = control('previous', 'Previous step', () => player.seek(player.index - 1));
    const toggle = control('play', 'Play', () => player.toggle());
    toggle.classList.add('primary');
    const next = control('next', 'Next step', () => player.seek(player.index + 1));
    const progress = exampleProgress(player);
    const shortcuts = new Map([
        ['ArrowLeft', previous], [' ', toggle], ['ArrowRight', next],
    ]);
    if (keyboard) {
        for (const [key, button] of shortcuts) button.setAttribute('aria-keyshortcuts', key === ' ' ? 'Space' : key);
        previous.title += ' (←)';
        next.title += ' (→)';
    }
    function onKey(event: KeyboardEvent) {
        if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const button = shortcuts.get(event.key);
        if (!button) return;
        event.preventDefault();
        if (!event.repeat) button.click();
    }
    node.append(replay, previous, toggle, next, progress.dots, progress.position);

    function update(reducedMotion: boolean) {
        previous.disabled = player.index === 0;
        next.disabled = player.finished;
        const label = player.playing ? 'Pause' : player.finished ? 'Replay' : 'Play';
        toggle.setAttribute('aria-label', label);
        toggle.title = keyboard ? label + ' (Space)' : label;
        toggle.replaceChildren(glyph(player.playing ? 'pause' : 'play'));
        progress.update(reducedMotion);
    }
    return {
        node, update, onKey,
        dispose() {
            progress.dispose();
            node.remove();
        },
    };
}
