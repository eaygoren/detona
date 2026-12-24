import { element } from '../../../dom';
import { icon } from '../../../icon';
import { fadeIn } from '../../transitions';
import type { GuideTopic } from '../topics';
import { control, glyph } from './ExampleControls';
import { exampleView } from './ExampleView';

/** One active example per guide. A phone rotation can reflow the underlying article. */
export function guideExamples(section: HTMLElement, signal: AbortSignal) {
    let cleanup: (() => void) | undefined;

    function close() {
        if (!cleanup) return false;
        cleanup();
        cleanup = undefined;
        return true;
    }
    signal.addEventListener('abort', close, { once: true });

    function attach(topic: GuideTopic, panel: HTMLElement, touch: boolean) {
        const scenes = topic.examples;
        if (!scenes?.length) return;
        const rows = panel.querySelector('dl')!;
        const trigger = element('button', 'example-trigger');
        trigger.type = 'button';
        const label = () => trigger.replaceChildren(glyph('play'), touch ? 'Watch Example' : 'Example');
        label();
        if (touch) {
            trigger.setAttribute('aria-haspopup', 'dialog');
            rows.before(trigger);
        } else {
            trigger.setAttribute('aria-expanded', 'false');
            panel.querySelector('header')!.append(trigger);
        }
        trigger.addEventListener('click', () => {
            if (close()) return;
            const view = exampleView(scenes, touch ? undefined : trigger);
            if (!touch) {
                trigger.replaceChildren(glyph('details'), 'Details');
                trigger.setAttribute('aria-expanded', 'true');
                rows.hidden = true;
                rows.after(view.node);
                fadeIn(view.node, 160);
                cleanup = () => {
                    const restoreFocus = view.node.contains(document.activeElement) || document.activeElement === document.body;
                    view.dispose();
                    label();
                    trigger.setAttribute('aria-expanded', 'false');
                    rows.hidden = false;
                    if (restoreFocus) trigger.focus({ preventScroll: true });
                    fadeIn(rows, 160);
                };
                return;
            }
            const dialog = element('dialog', 'example-dialog');
            dialog.setAttribute('aria-label', topic.title + ' example');
            const title = element('h2', '', topic.title);
            title.prepend(icon(topic.icon));
            title.append(control('close', 'Close example', close));
            dialog.append(title, view.node);
            section.append(dialog);
            cleanup = () => {
                view.dispose();
                dialog.close();
                dialog.remove();
                section.querySelector<HTMLButtonElement>('.example-trigger')?.focus({ preventScroll: true });
            };
            dialog.addEventListener('cancel', event => {
                event.preventDefault();
                close();
            });
            dialog.addEventListener('click', event => {
                if (event.target !== dialog) return;
                const box = dialog.getBoundingClientRect();
                if (event.clientX < box.left || event.clientX > box.right ||
                    event.clientY < box.top || event.clientY > box.bottom) close();
            });
            dialog.showModal();
            fadeIn(dialog, 160);
        });
    }
    return { attach, close };
}
