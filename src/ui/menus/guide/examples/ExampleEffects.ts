import { element } from '../../../dom';
import { icon } from '../../../icon';
import type { ExampleCue } from './types';

/** Transient nodes live inside the current board snapshot and use its playback clock. */
function transient(node: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) {
    const animation = node.animate(frames, { fill: 'both', ...options });
    animation.onfinish = animation.oncancel = () => node.remove();
}

export function tapRing(cell: HTMLElement, cue: ExampleCue) {
    const ring = element('span', 'example-tap');
    ring.dataset.cue = cue;
    cell.append(ring);
    transient(ring, [
        { scale: '.22', opacity: 0 },
        { scale: '.45', opacity: 1, offset: .18 },
        { scale: '1.13', opacity: 0 },
    ], { duration: 475, easing: 'ease-out' });
}

export function moveMine(mine: HTMLElement, from: string, to: string) {
    // Let the reveal register first. Keep the arc independent of the flag's corner offset.
    mine.animate([
        { transform: from },
        { transform: to },
    ], { delay: 150, duration: 740, easing: 'cubic-bezier(.46, .02, .19, 1)', fill: 'backwards' });
    mine.animate([
        { translate: '0 0' },
        { translate: '0 -9%', offset: .4 },
        { translate: '0 2%', offset: .8 },
        { translate: '0 0' },
    ], { delay: 150, duration: 740, easing: 'ease-in-out' });
}

export function portalPulse(cell: HTMLElement, kind: 'teleport' | 'tunnel', delay: number) {
    const ring = element('span', 'example-portal ' + kind);
    cell.append(ring);
    const tunnel = kind === 'tunnel';
    transient(ring, [
        { scale: '.38', opacity: 0, rotate: '0deg' },
        { scale: '.92', opacity: 1, rotate: tunnel ? '100deg' : '0deg', offset: .42 },
        { scale: tunnel ? '1.16' : '1.4', opacity: 0, rotate: tunnel ? '260deg' : '0deg' },
    ], { delay, duration: 530, easing: 'ease-out' });
}

export function collectCrystal(cell: HTMLElement, arrival: number, exposed: boolean) {
    const crystal = icon('crystal');
    crystal.classList.add('example-collection');
    cell.append(crystal);
    transient(crystal, [
        { opacity: exposed ? 1 : 0, transform: 'translateY(0) scale(1)' },
        { opacity: 1, transform: 'translateY(-24%) scale(1.12)', offset: .24 },
        { opacity: 1, transform: 'translateY(-78%) scale(.93)', offset: .64 },
        { opacity: 0, transform: 'translateY(-108%) scale(.36)' },
    ], { delay: arrival - 130, duration: 720, easing: 'ease-out' });
    sparks(cell, 'crystal', arrival);
}

export function lightCamp(cell: HTMLElement, delay: number) {
    cell.querySelector('.campfire .icon')?.animate([
        { scale: '1', filter: 'brightness(1)' },
        { scale: '1.14', filter: 'brightness(1.35) drop-shadow(0 0 5px #ff9944)', offset: .33 },
        { scale: '.97 1.04', filter: 'brightness(1.12)', offset: .65 },
        { scale: '1', filter: 'brightness(1)' },
    ], { delay, duration: 740, easing: 'ease-in-out' });
    sparks(cell, 'ember', delay);
}

function sparks(cell: HTMLElement, kind: 'crystal' | 'ember', delay: number) {
    const ember = kind === 'ember';
    const layer = element('span', 'example-sparks spark-' + kind);
    cell.append(layer);
    const spread = [-1, .5, 1, -.45];
    for (const [i, x] of spread.entries()) {
        const spark = element('i');
        layer.append(spark);
        const rise = (ember ? 75 : 55) + i % 2 * 22;
        spark.style.left = (ember ? 35 : 50) + x * 11 + '%';
        spark.style.top = (ember ? 35 : 42) + '%';
        const flight = spark.animate([
            { translate: '0 0', opacity: 0, scale: '.3' },
            { opacity: 1, scale: '1.15', offset: .32 },
            { translate: `${x * (ember ? 160 : 320)}% -${rise * 8}%`, opacity: 0, scale: '.45' },
        ], { delay: delay + i * 48, duration: 580, fill: 'both', easing: 'ease-out' });
        if (i === spread.length - 1) flight.onfinish = () => layer.remove();
    }
}
