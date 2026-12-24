import type { IconName } from '../../config/icons';
import { difficultyNames } from '../../config/presets';
import type { Board } from '../../game/board/Board';
import { MUTATION_START } from '../../game/mechanics/MutationZone';
import type { GameConfig } from '../../types/game';
import { element, setCounter } from '../dom';
import { icon } from '../icon';
import { hudHints } from './hints';
import type { MobileControls } from './MobileControls';

function panel(side: string, heading: string) {
    const node = element('section', 'classic-panel ' + side);
    node.append(element('h2', '', heading));
    return node;
}

function row(parent: HTMLElement, image: IconName, name: string, hint: string, interactive: boolean) {
    const item = element(interactive ? 'button' : 'div', 'classic-stat');
    if (interactive) item.setAttribute('aria-label', name + ' information');
    const value = element('strong');
    item.dataset.hint = hint;
    item.dataset.stat = image;
    item.append(icon(image), element('span', '', name), value);
    parent.append(item);
    return value;
}

function controls(nightmare: boolean) {
    const footer = element('footer', 'classic-controls');
    for (const [key, action] of [['left', 'Reveal'], ['right', 'Flag'], ['middle', 'Insight']]) {
        const item = element('span', 'control-hint', action);
        const mouse = element('i', 'mouse-' + key);
        mouse.setAttribute('aria-label', key + ' click');
        mouse.setAttribute('role', 'img');
        item.prepend(mouse);
        footer.append(item);
    }
    if (nightmare) {
        for (const hint of ['Scroll to zoom', 'Space + drag to pan', '0 to fit']) {
            footer.append(element('span', 'control-hint', hint));
        }
    }
    return footer;
}

export class ClassicPanels {
    private readonly layer = element('div', 'classic-overlay');
    private readonly shields: HTMLElement;
    private readonly magnets: HTMLElement;
    private readonly insight: HTMLElement;
    private readonly distortion: HTMLElement;
    private readonly mutation = element('span');
    private readonly mutationUnit = element('span', 'mutation-unit');

    constructor(root: HTMLElement, config: GameConfig, private readonly mobile?: MobileControls) {
        const title = element('div', 'classic-title');
        const level = config.preset ? difficultyNames[config.preset] : 'Custom';
        title.append(element('b', '', 'Classic'), element('small', '', `${level} · ${config.cols} × ${config.rows}`));
        const powers = panel('powers', 'Power-ups');
        const field = panel('field', 'Field');
        const hints = hudHints(config.movingMines, !!mobile);
        this.shields = row(powers, 'shield', 'Shields', hints.shield, !!mobile);
        this.magnets = row(powers, 'magnet', 'Magnets', hints.magnet, !!mobile);
        this.insight = row(powers, 'eye', 'Insight', hints.insight, !!mobile);
        row(field, 'shuffle', mobile ? 'Moving' : 'Moving mines', hints.movingMine, !!mobile)
            .textContent = String(config.movingMines);
        this.distortion = row(field, 'board-distortion', 'Distortion', hints.distortionMine, !!mobile);
        const mutation = row(field, 'dna', 'Mutation', config.mutationZone
            ? hints.mutationZone : 'Mutation is disabled on Easy.', !!mobile);
        if (config.mutationZone) {
            mutation.append(this.mutation, this.mutationUnit);
        } else {
            mutation.textContent = 'Off';
            mutation.parentElement!.classList.add('off');
        }
        if (mobile) {
            const info = element('div', 'mobile-info');
            info.append(title, powers, field, mobile.zoom);
            this.layer.append(info, mobile.actions);
        } else {
            this.layer.append(title, powers, field, controls(config.preset === 'massive'));
        }
        root.append(this.layer);
    }

    update(board: Board) {
        const { config, mutationZone } = board;
        setCounter(this.shields, `${board.collectedShields}/${config.shields}`);
        setCounter(this.magnets, `${board.collectedMagnets}/${config.magnets}`);
        setCounter(this.insight, board.insightCharges);
        this.mobile?.update(board.insightCharges, board.gameOver);
        setCounter(this.distortion, `${board.triggeredDistortions}/${config.distortionMines}`);
        if (config.mutationZone) {
            const moves = Math.max(0, MUTATION_START - board.moveCount);
            const size = mutationZone ? 2 * mutationZone.radius + 1 : 0;
            setCounter(this.mutation, size ? `${size}×${size}` : moves);
            const unit = size ? '' : moves === 1 ? ' move' : ' moves';
            if (this.mutationUnit.textContent !== unit) this.mutationUnit.textContent = unit;
        }
    }

    remove() {
        this.layer.remove();
    }
}
