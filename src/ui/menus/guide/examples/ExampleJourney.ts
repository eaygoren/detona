import { element } from '../../../dom';
import { icon } from '../../../icon';
import { collectCrystal, lightCamp, portalPulse } from './ExampleEffects';
import type { ExampleStep } from './types';

const walk = { delay: 70, duration: 520, easing: 'cubic-bezier(.36, .02, .22, 1)', fill: 'backwards' } as const;
const warpDuration = 800;

export function arrivalTime(step: ExampleStep) {
    return step.warp ? warpDuration : walk.delay + walk.duration;
}

// Keep the explorer clear of numbers, fires and portals, including during the walk.
function pose(tile: string) {
    if (tile === 'campfire' || tile.startsWith('tunnel')) return 'translate(16%, 16%) scale(.56)';
    if (/^(normal|mutated|fuzzy)[1-8]$/.test(tile)) return 'translate(8%, 8%) scale(.67)';
    return 'translate(0%, 0%) scale(.83)';
}

function warp(explorer: HTMLElement, kind: 'teleport' | 'tunnel', from: string, to: string) {
    const tunnel = kind === 'tunnel';
    // The position changes only while invisible. A jump never traverses intervening tiles.
    const departure = tunnel ? 'rotate(145deg) scale(.1)' : 'scale(.1, 1.28)';
    const arrival = tunnel ? 'rotate(-145deg) scale(.1)' : 'scale(.1, 1.28)';
    explorer.animate([
        { transform: from, opacity: 1, easing: 'ease-in' },
        { transform: from + ' ' + departure, opacity: 0, offset: .41, easing: 'step-end' },
        { transform: to + ' ' + arrival, opacity: 0, offset: .5, easing: 'ease-out' },
        { transform: to + ' scale(1.05)', opacity: 1, offset: .87 },
        { transform: to, opacity: 1 },
    ], { duration: warpDuration });
}

export function drawJourney(grid: HTMLElement, cells: HTMLElement[], step: ExampleStep, prior?: ExampleStep) {
    if (!step.journey) return;
    const previous = prior?.journey;
    const { position, trail } = step.journey;
    const cols = step.tiles[0].length;
    const row = (i: number) => Math.floor(i / cols);
    const offset = (i: number) => `translate(${i % cols * 100}%, ${row(i) * 100}%)`;

    // Anchor the links to the cells so rotation and resizing need no layout measurements.
    function link(from: number, to: number, age: number) {
        const segment = element('span', 'example-trail');
        const dx = to % cols - from % cols;
        const dy = row(to) - row(from);
        segment.style.width = Math.hypot(dx, dy) * 100 + '%';
        segment.style.rotate = Math.atan2(dy, dx) + 'rad';
        segment.style.opacity = String(1 / age);
        cells[from].append(segment);
        return segment;
    }

    trail.forEach((from, i) => {
        const segment = link(from, trail[i + 1] ?? position, trail.length - i);
        if (from === previous?.position) {
            segment.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], walk);
        }
    });

    const explorer = element('span', 'example-explorer');
    const avatar = icon('nomad');
    const terrain = step.tiles[row(position)][position % cols];
    avatar.style.transform = pose(terrain);
    explorer.append(avatar);
    explorer.style.transform = offset(position);
    cells[position].classList.add('occupied');
    grid.append(explorer);
    if (!previous || !prior) return;

    const before = prior.tiles[row(position)][position % cols];
    const arrival = arrivalTime(step);
    if (terrain === 'campfire') {
        if (before !== 'campfire') lightCamp(cells[position], 120);
        else if (previous.position !== position) lightCamp(cells[position], arrival);
    }
    const start = pose(prior.tiles[row(previous.position)][previous.position % cols]);
    if (start !== pose(terrain)) {
        avatar.animate({ transform: [start, pose(terrain)] }, walk);
    }
    if (previous.position === position) return;

    const from = offset(previous.position);
    const to = offset(position);
    if (step.warp) {
        portalPulse(cells[previous.position], step.warp, 0);
        portalPulse(cells[position], step.warp, warpDuration * .5);
        warp(explorer, step.warp, from, to);
    } else {
        explorer.animate([{ transform: from }, { transform: to }], walk);
        const lean = Math.sign(position % cols - previous.position % cols) * 6;
        avatar.animate([
            { translate: '0 0', rotate: '0deg', scale: '1' },
            { translate: '0 -9%', rotate: lean + 'deg', offset: .42 },
            { translate: '0 2%', scale: '1.04 .96', offset: .84 },
            { translate: '0 0', rotate: '0deg', scale: '1' },
        ], walk);
    }
    if (previous.trail[previous.trail.length - 1] === position) {
        const retreat = link(position, previous.position, 1);
        retreat.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], walk)
            .onfinish = () => retreat.remove();
    }
    if (step.effect === 'pickup') collectCrystal(cells[position], arrival, before === 'crystal');
}
