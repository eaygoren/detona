import type { PresetName } from '../../../types/game';
import { element } from '../../dom';
import { add, move, randomSource, round, scale } from '../modes/scene';
import easy from './easy.svg?raw';
import normal from './normal.svg?raw';
import hard from './hard.svg?raw';
import nightmare from './nightmare.svg?raw';

const artwork = { small: easy, medium: normal, large: hard, massive: nightmare };

export function landscape(preset: PresetName) {
    const picture = element('span', 'level-picture');
    picture.setAttribute('aria-hidden', 'true');
    picture.innerHTML = artwork[preset];
    const svg = picture.querySelector('svg')!;
    if (preset === 'large') {
        bridge(svg.querySelector('.level-bridge')!);
        dust(svg.querySelector('.level-dust')!);
    }
    if (preset === 'massive') eruption(svg.querySelector('.level-eruption')!);
    if (preset !== 'small') particles(svg, preset);
    return picture;
}

function particles(svg: SVGSVGElement, preset: Exclude<PresetName, 'small'>) {
    const snow = preset === 'medium';
    const random = randomSource({ medium: 7927, large: 8806, massive: 9685 }[preset]);
    const layer = add(svg, 'g', { class: 'level-particles' });
    for (let i = 0; i < (snow ? 45 : 27); i++) {
        const x = round(10 + random() * 300), y = round(12 + random() * 193);
        const period = round(1.8 + random() * 2.6), delay = round(random() * 5);
        const style = `--period:${period}s;--delay:-${delay}s;opacity:${round(random() * .6 + .15)}`;
        if (snow) {
            add(layer, 'circle', { cx: x, cy: y, r: round(.7 + random() * 1.6), fill: '#f3ffff', style });
        } else {
            add(layer, 'path', { d: `M${x} ${y}l2 -6 1 5 -3 4Z`, fill: i % 3 ? '#ffb648' : '#ff7755', style });
        }
    }
    svg.querySelector('.level-walker')!.before(layer);
}

// Each span starts at its own suspension point. Match its slope to the next
// point at each keyframe, keeping both ends anchored to the cliffs.
function bridge(parent: SVGElement) {
    const spans = 20, step = 177 / spans;
    const sag = (t: number) => 96 * t * (1 - t);
    const offset = (t: number, depth: number, wave: number) => 4 * t * (1 - t) * (depth + wave * (2 * t - 1));
    const phases = [[4.6, -1.9], [-4.25, 2.1], [2.65, 1.9], [-2.8, -2.5]];
    for (let k = 0; k < spans; k++) {
        const t = k / spans, u = (k + 1) / spans, dy = sag(u) - sag(t);
        const anchor = add(parent, 'g', { transform: move(69 + 177 * t, 116 + sag(t)) });
        const bay = add(anchor, 'g', { class: 'level-span' });
        phases.forEach(([depth, wave], i) => {
            const height = offset(t, depth, wave);
            const angle = Math.atan((offset(u, depth, wave) - height) / step) * 180 / Math.PI;
            bay.style.setProperty('--pose-' + i, `translateY(${round(height)}px) skewY(${round(angle)}deg)`);
        });
        add(bay, 'path', { d: `M0 0l${step} ${dy}`, stroke: '#361c2a', 'stroke-width': 1.95 });
        add(bay, 'path', { d: 'M0 0v15', stroke: '#4e2333', 'stroke-width': 1.65 });
        add(bay, 'path', { d: `M0 15l${step} ${dy}`, stroke: '#351b2d', 'stroke-width': 5 });
        add(bay, 'path', {
            d: `M1.3 ${14 + dy * .15}l6.3 ${dy * .71}`, stroke: k % 3 ? '#ed9044' : '#ffc05e',
            'stroke-width': 3.2, 'stroke-linecap': 'butt',
        });
    }
}

function dust(parent: SVGElement) {
    const random = randomSource(573);
    const layers = [[108, 4.95, -1.95, .76, .85], [153, 4.18, -.72, .78, 1.13], [126, 5.75, -4.38, .51, .69]];
    for (const [y, period, delay, opacity, size] of layers) {
        const bed = add(parent, 'g', { transform: move(0, y), opacity });
        const stream = add(bed, 'g', { class: 'level-sand', style: `--period:${period}s;--delay:${delay}s` });
        const cloud = add(stream, 'g', { transform: 'rotate(-6) ' + scale(size) });
        add(cloud, 'use', { href: '#level-dust-cloud' });
        for (let i = 0; i < 15; i++) {
            const x = round(random() * 137 - 73), y = round(random() * 26 - 16);
            add(cloud, 'path', {
                stroke: i % 2 ? '#ffe69f' : '#ffc666', 'stroke-width': round(.9 + random() * 1.25),
                d: `M${x} ${y}l${round(random() * 4 + .7)} -.3`, opacity: round(.5 + .42 * random()),
            });
        }
    }
}

function eruption(parent: SVGElement) {
    const random = randomSource(919);
    for (let i = 0; i < 23; i++) {
        const direction = i % 2 ? 1 : -1, spread = random();
        const reach = direction * (8 + 62 * spread), height = (16 + 33 * random()) * (1 - .26 * spread);
        const size = .48 + random() * .7, x = 178 + direction * (random() * 11 - 2);
        const origin = add(parent, 'g', { transform: move(x, 57 - (x - 178) * .12) });
        const jet = add(origin, 'g', { class: 'level-jet' });
        const style = jet.style;
        style.setProperty('--reach', round(reach) + 'px');
        style.setProperty('--peak', -round(height) + 'px');
        style.setProperty('--life', round(1.02 + height * .015 + random() * .35) + 's');
        style.setProperty('--phase', -round(i * .224 + random() * .13) + 's');
        style.setProperty('--tilt', round(direction * (9 + spread * 20)) + 'deg');
        style.setProperty('--side', direction * 90 + 'deg');
        style.setProperty('--fall', direction * 159 + 'deg');
        const cinder = add(jet, 'g', { class: 'level-cinder' });
        add(cinder, 'use', { href: '#level-coal', transform: scale(size), color: i % 3 ? '#ff8627' : '#ff4b18' });
    }
}
