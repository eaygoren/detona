import { element } from '../dom';

const REVEAL_MS = 240;
// Back Out with a peak of 1.02 when starting at 0.85.
const BACK_OUT = 'cubic-bezier(.33333, 1.672, .66667, 1)';
const WAVE_MS = 320;

/** A scan, flag or clue change does not uncover a cell. */
export function isReveal(before: string, after: string) {
    return (before === 'hidden' || before === 'marked') &&
        after !== 'hidden' && after !== 'marked' && after !== 'flag';
}

/** Keep nearby steps distinct without making a large flood take seconds. */
export function revealDelay(origin: number, index: number, cols: number) {
    if (origin === index) return 0;
    const dx = index % cols - origin % cols;
    const dy = Math.floor(index / cols) - Math.floor(origin / cols);
    // A slight clockwise offset separates neighbors at the same distance.
    const phase = (Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI);
    const distance = Math.hypot(dx, dy) + phase * .5;
    return Math.round(WAVE_MS * (1 - Math.exp(-distance / 7)));
}

/** Keep the closed face intact until the wave arrives, then spring the open tile into place. */
export function animateReveal(tile: HTMLElement, origin: number, index: number, cols: number) {
    const delay = revealDelay(origin, index, cols);
    if (delay) {
        const cover = element('span', 'reveal-cover');
        tile.append(cover);
        const hold = cover.animate({ scale: ['1', '0'] }, {
            duration: delay, easing: 'step-end', fill: 'forwards',
        });
        hold.onfinish = hold.oncancel = () => cover.remove();
    }
    // Independent scale keeps the guide's distortion and pickup transforms intact.
    tile.animate({ scale: ['0.85', '1'] }, {
        duration: REVEAL_MS, delay, easing: BACK_OUT,
    });
}
