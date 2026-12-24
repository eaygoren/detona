import { element, setCounter } from '../../../dom';
import type { ExamplePlayer } from './ExamplePlayer';

export function exampleProgress(player: ExamplePlayer) {
    const position = element('span', 'example-position');
    const dots = element('span', 'example-dots');
    dots.setAttribute('role', 'group');
    dots.setAttribute('aria-label', 'Example steps');
    const steps = Array.from({ length: player.count }, (_, index) => {
        const button = element('button', 'example-step');
        button.type = 'button';
        button.setAttribute('aria-label', 'Go to step ' + (index + 1));
        button.addEventListener('click', () => {
            if (index === player.index) player.pause();
            else player.seek(index);
        });
        const track = element('span', 'example-track');
        const fill = element('span', 'example-fill');
        track.append(fill);
        button.append(track);
        dots.append(button);
        return { button, fill };
    });
    let progress: Animation | undefined;

    function update(reducedMotion: boolean) {
        progress?.cancel();
        steps.forEach(({ button }, i) => {
            if (i === player.index) button.setAttribute('aria-current', 'step');
            else button.removeAttribute('aria-current');
            button.classList.toggle('past', i < player.index);
        });
        // Only the fill animates between player updates. The player owns all timing.
        const { fill } = steps[player.index];
        const elapsed = player.elapsedMs;
        const fraction = reducedMotion ? 1 : elapsed / player.duration;
        fill.style.transform = 'scaleX(' + fraction + ')';
        if (player.playing && !reducedMotion) {
            progress = fill.animate([{ transform: fill.style.transform }, { transform: 'scaleX(1)' }],
                { duration: player.duration - elapsed, fill: 'forwards' });
        }
        setCounter(position, (player.index + 1) + ' / ' + player.count);
    }

    return { dots, position, update, dispose: () => progress?.cancel() };
}
