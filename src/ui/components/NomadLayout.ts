import type { AnimationManager } from '../../effects/AnimationManager';
import type { BoardView } from '../board/BoardView';
import { Camera } from '../board/Camera';
import { nomadLayout, type NomadLayoutKind } from '../viewport';
import type { NomadControls } from './NomadControls';
import type { Tooltip } from './Tooltip';

interface NomadView {
    root: HTMLElement;
    view: BoardView;
    controls: NomadControls;
    tooltip: Tooltip;
}

/** Recompose only when switching input layouts. Measure after CSS has sized the viewport. */
export function bindNomadLayout({ root, view, controls, tooltip }: NomadView,
    animations: AnimationManager, signal: AbortSignal) {
    if (view.config.preset) root.dataset.nomadPreset = view.config.preset;

    function layout(kind: NomadLayoutKind) {
        root.classList.toggle('mobile-nomad', kind !== 'desktop');
        root.classList.toggle('landscape-nomad', kind === 'landscape');
        root.classList.toggle('portrait-nomad', kind === 'portrait');
        root.classList.toggle('desktop-nomad', kind === 'desktop');
        controls.setLayout(kind);
    }

    let current = nomadLayout();
    layout(current);
    const camera = new Camera(view, animations, current, zoom => controls.showZoom(zoom));
    root.addEventListener('pointerdown', () => {
        if (current !== 'desktop') tooltip.hide();
    }, { capture: true, signal });
    root.addEventListener('click', event => {
        if (current === 'desktop' || !(event.target instanceof Element)) return;
        const stat = event.target.closest<HTMLElement>('button[data-hint]');
        if (stat) tooltip.show(stat.dataset.hint ?? '', stat);
    }, { signal });
    window.addEventListener('resize', () => {
        tooltip.hide();
        const next = nomadLayout();
        if (current !== next) {
            current = next;
            layout(current);
        }
        camera.resize(current);
    }, { signal });
    return camera;
}
