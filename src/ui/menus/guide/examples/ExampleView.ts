import { iconLabels } from '../../../../config/icons';
import { element, setCounter } from '../../../dom';
import { icon } from '../../../icon';
import { effectsOff } from '../../../motion';
import { ExampleBoard } from './ExampleBoard';
import { exampleControls } from './ExampleControls';
import { counterCue } from './ExampleFeedback';
import { arrivalTime } from './ExampleJourney';
import { ExamplePlayer } from './ExamplePlayer';
import type { ExampleScene, ExampleStep } from './types';

export function exampleView(scenes: readonly ExampleScene[], desktopTrigger?: HTMLButtonElement) {
    const node = element('div', 'example-view');
    node.dataset.silent = '';
    const board = new ExampleBoard();
    const side = element('div', 'example-side');
    const choices = element('div', 'example-choices');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', 'Example scenarios');
    const counters = element('div', 'example-counters');
    const caption = element('p', 'example-caption');
    caption.setAttribute('aria-live', 'polite');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const staticView = () => effectsOff() || reduced.matches;
    const scope = new AbortController();
    let player: ExamplePlayer;
    let current: ExampleStep | undefined;
    let controls: ReturnType<typeof exampleControls>;

    function effects() {
        return [board.node, counters].flatMap(area => area.getAnimations({ subtree: true }));
    }

    function draw(step: ExampleStep, previous?: ExampleStep) {
        // Detached Web Animations can keep running or stay paused indefinitely.
        for (const animation of effects()) animation.cancel();
        node.toggleAttribute('data-static', staticView());
        board.draw(step, previous);
        current = step;
        caption.textContent = step.caption;
        counters.replaceChildren(...step.counters.map(counter => {
            const [name, value, rotation] = counter;
            const chip = element('span');
            const feedback = previous && counterCue(counter, previous, step);
            if (feedback) chip.dataset.feedback = feedback;
            if (feedback && step.journey && previous?.journey && step.journey.position !== previous.journey.position) {
                chip.style.animationDelay = (arrivalTime(step) - 130) + 'ms';
            }
            const number = element('strong');
            setCounter(number, value);
            const image = icon(name, iconLabels[name]);
            if (rotation !== undefined) image.style.rotate = rotation + 'deg';
            chip.append(image, number);
            return chip;
        }));
    }

    function select(scene: ExampleScene) {
        player?.dispose();
        controls?.dispose();
        board.prepare(scene);
        buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(scenes[i] === scene)));
        current = undefined;
        player = new ExamplePlayer(scene.steps, () => {
            const step = scene.steps[player.index];
            if (step !== current) {
                // Only a forward step can trigger a reveal, walk or pickup.
                const forward = scene.steps[player.index - 1] === current;
                draw(step, forward && !staticView() ? current : undefined);
            } else {
                for (const animation of effects()) {
                    if (player.playing) animation.play();
                    else animation.pause();
                }
            }
            controls.update(staticView());
        });
        controls = exampleControls(player, !!desktopTrigger);
        side.append(controls.node);
        player.restart(!staticView());
    }

    const buttons = scenes.map(scene => {
        const button = element('button', '', scene.label);
        button.type = 'button';
        button.addEventListener('click', () => select(scene));
        return button;
    });
    choices.append(...buttons);
    choices.hidden = scenes.length < 2;
    side.append(choices, counters, caption);
    node.append(board.node, side);
    select(scenes[0]);
    const { signal } = scope;
    if (desktopTrigger) {
        document.addEventListener('keydown', event => {
            const target = event.target;
            if (target === document.body || target === desktopTrigger || (target instanceof Node && node.contains(target))) {
                controls.onKey(event);
            }
        }, { signal });
    }
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) player.pause();
    }, { signal });
    reduced.addEventListener('change', () => {
        if (staticView()) {
            player.pause();
            if (current) draw(current);
        }
        controls.update(staticView());
    }, { signal });
    return {
        node,
        dispose() {
            scope.abort();
            player.dispose();
            controls.dispose();
            for (const animation of node.getAnimations({ subtree: true })) animation.cancel();
            node.remove();
        },
    };
}
