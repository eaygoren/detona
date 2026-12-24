import { paintTile } from '../../../board/CellView';
import { animateReveal, isReveal } from '../../../board/CellReveal';
import { element } from '../../../dom';
import { icon } from '../../../icon';
import { moveMine, tapRing } from './ExampleEffects';
import { cellCue, interactionCell, interactionCue } from './ExampleFeedback';
import { drawJourney } from './ExampleJourney';
import { drawExampleMap, drawExampleRoute, setExampleZoom } from './ExampleNavigation';
import type { ExampleScene, ExampleStep } from './types';

export class ExampleBoard {
    readonly node = element('div', 'example-field');
    private readonly grid = element('div', 'example-board');
    private readonly legend = element('div', 'example-legend', 'Demo view · Hidden mine');
    private readonly sharedFlags = new Set<number>();

    constructor() {
        this.grid.setAttribute('aria-hidden', 'true');
        this.node.append(this.grid, this.legend);
    }

    prepare(scene: ExampleScene) {
        this.legend.hidden = !scene.steps.some(step => step.hiddenMine !== undefined);
        // Reserve the same corner for the flag throughout the scene, even after the mine leaves.
        this.sharedFlags.clear();
        for (const { tiles, hiddenMine } of scene.steps) {
            if (hiddenMine !== undefined && tiles.flat()[hiddenMine] === 'flag') this.sharedFlags.add(hiddenMine);
        }
    }

    draw(step: ExampleStep, previous?: ExampleStep) {
        const { tiles, hiddenMine, highlight, effect } = step;
        const cols = tiles[0].length;
        const grid = this.grid;
        grid.style.setProperty('--cols', String(cols));
        grid.style.setProperty('--rows', String(tiles.length));
        grid.classList.remove('planning');
        setExampleZoom(grid, step.zoom, previous?.zoom);
        if (step.map) {
            drawExampleMap(grid, step.map, highlight, !!previous);
            return;
        }
        const oldTiles = previous?.tiles.flat();
        const action = previous && interactionCell(step, previous);
        const origin = highlight[0];
        grid.dataset.effect = effect ?? '';
        const cells = tiles.flat().map((name, index) => {
            const cell = element('div', 'example-cell');
            const tile = element('span');
            paintTile(tile, name);
            cell.append(tile);
            if (step.sight) cell.dataset.sight = step.sight[index];
            if (this.sharedFlags.has(index)) cell.classList.add('shared-flag');
            if (highlight.includes(index)) {
                cell.classList.add('emphasis');
                cell.dataset.cue = cellCue(step, index);
                if (effect) cell.dataset.effect = effect;
                if (effect === 'inspect') cell.append(icon('eye'));
                if (effect === 'absorb') cell.append(icon('shield'));
            }
            if (oldTiles && isReveal(oldTiles[index], name)) {
                cell.classList.add('revealing');
                animateReveal(tile, action ?? index, index, cols);
            } else if (oldTiles && name !== oldTiles[index]) {
                cell.classList.add('changed');
            }
            if (origin !== undefined) {
                const distance = Math.max(Math.abs(index % cols - origin % cols),
                    Math.abs(Math.floor(index / cols) - Math.floor(origin / cols)));
                cell.style.setProperty('--ring', String(distance));
                if (effect === 'scan' && distance <= 1) cell.classList.add('scanned');
            }
            return cell;
        });
        grid.replaceChildren(...cells);
        if (previous && action !== undefined) tapRing(cells[action], interactionCue(step, previous, action));
        drawJourney(grid, cells, step, previous);
        if (step.journey && step.preview) drawExampleRoute(grid, cols, tiles.length, step.journey.position, step.preview);
        if (step.zone) {
            const { x, y, radius } = step.zone;
            const outline = element('span', 'example-zone');
            const left = Math.max(0, x - radius);
            const top = Math.max(0, y - radius);
            const right = Math.min(cols, x + radius + 1);
            const bottom = Math.min(tiles.length, y + radius + 1);
            outline.style.left = left * 100 / cols + '%';
            outline.style.top = top * 100 / tiles.length + '%';
            outline.style.width = (right - left) * 100 / cols + '%';
            outline.style.height = (bottom - top) * 100 / tiles.length + '%';
            grid.append(outline);
        }
        this.legend.style.visibility = hiddenMine === undefined ? 'hidden' : 'visible';
        if (hiddenMine !== undefined) {
            const mine = icon('board-mine');
            mine.classList.add('example-ghost');
            const position = (i: number) => {
                const offset = this.sharedFlags.has(i) ? ' translate(16%, 16%) scale(.67)' : '';
                return `translate(${i % cols * 100}%, ${Math.floor(i / cols) * 100}%)${offset}`;
            };
            mine.style.transform = position(hiddenMine);
            grid.append(mine);
            const from = previous?.hiddenMine;
            if (from !== undefined && from !== hiddenMine) {
                moveMine(mine, position(from), position(hiddenMine));
            }
        }
    }
}
