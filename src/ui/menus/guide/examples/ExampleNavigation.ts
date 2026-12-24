import type { WalkPlan } from '../../../../game/modes/NomadMode';
import { drawMap } from '../../../board/MapRenderer';
import { RoutePreview } from '../../../board/RoutePreview';
import { element } from '../../../dom';
import { tapRing } from './ExampleEffects';
import { point } from './expedition';
import type { ExampleStep } from './types';

export function drawExampleRoute(grid: HTMLDivElement, cols: number, rows: number, origin: number, plan: WalkPlan) {
    // The SVG viewBox scales the game renderer's cell coordinates to the guide panel.
    const size = 40;
    const preview = new RoutePreview({
        grid, size, center: ({ x, y }) => ({ x: (x + .5) * size, y: (y + .5) * size }),
    });
    preview.layer.setAttribute('viewBox', `0 0 ${cols * size} ${rows * size}`);
    preview.draw(point(origin, cols), plan);
}

export function drawExampleMap(grid: HTMLElement, map: NonNullable<ExampleStep['map']>, highlight: readonly number[], animate: boolean) {
    const { source, selected } = map;
    const canvas = element('canvas', 'example-map');
    canvas.width = source.width * 72;
    canvas.height = source.height * 72;
    drawMap(canvas, source, null, selected ?? null, false);
    grid.replaceChildren(canvas);
    if (selected && animate) {
        const target = element('span', 'example-map-target');
        target.style.left = selected.x * 100 / source.width + '%';
        target.style.top = selected.y * 100 / source.height + '%';
        grid.append(target);
        tapRing(target, 'special');
    }
    for (const index of highlight) {
        const { x, y } = point(index, source.width);
        const ring = element('span', 'example-map-ring');
        ring.style.left = (x + .5) * 100 / source.width + '%';
        ring.style.top = (y + .5) * 100 / source.height + '%';
        grid.append(ring);
    }
}

export function setExampleZoom(grid: HTMLElement, zoom?: number, previous?: number) {
    if (!zoom && !grid.classList.contains('example-zoom')) return;
    grid.classList.toggle('example-zoom', !!zoom);
    // This node survives a seek. Discard any unfinished camera movement.
    for (const animation of grid.getAnimations()) animation.cancel();
    grid.style.transform = zoom ? `scale(${zoom})` : '';
    if (zoom && previous && previous !== zoom) {
        grid.animate([{ transform: `scale(${previous})` }, { transform: grid.style.transform }],
            { duration: 650, easing: 'ease-in-out' });
    }
}
