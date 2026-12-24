import type { AnimationManager } from './AnimationManager';

// Both noise fields travel right. Reset each one only while the other is fully visible.
export function animateLogoDistortion(animations: AnimationManager) {
    const filter = document.querySelector('#distortion');
    if (!filter) return;
    const noise = filter.querySelectorAll('feTurbulence');
    const offsets = filter.querySelectorAll('feOffset');
    const blend = filter.querySelector('feComposite')!;
    const phase = { value: 0 };
    const previous = [1, 1];

    function advance(index: number, progress: number) {
        if (progress < previous[index]) {
            noise[index].setAttribute('seed', String(Math.floor(Math.random() * 65536)));
        }
        previous[index] = progress;
        offsets[index].setAttribute('dx', String(progress * 48));
    }

    function update() {
        advance(0, phase.value);
        advance(1, (phase.value + 0.5) % 1);
        const weight = (1 - Math.cos(phase.value * 2 * Math.PI)) / 2;
        blend.setAttribute('k2', String(weight));
        blend.setAttribute('k3', String(1 - weight));
    }

    update();
    return animations.timeline().to(phase, { value: 1, duration: 2, repeat: -1, ease: 'none', onUpdate: update });
}
