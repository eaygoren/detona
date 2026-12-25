import type { Screen } from '../../app/ScreenManager';
import { element } from '../dom';
import { effectsOff } from '../motion';
import { blackHoleField, ease, mix, progress, stillFrame } from './BlackHoleField';
import { LogoLayer, logoMotion } from './LogoLayer';
import { StarLayer } from './StarLayer';
import studioLogo from './black-hope.svg';

const timing = {
    starsStart: 300, starsReady: 1100,
    wordStart: 800, wordReady: 1600,
    motionStart: 1900, motionMs: logoMotion.duration, holdMs: 500, fadeMs: 500,
};
// Accelerate from 1100 to 2700 ms, centered on the lens animation's time zero.
const starHalfRamp = stillFrame * (timing.motionStart - timing.starsReady) / timing.motionMs;

function fit(canvas: HTMLCanvasElement, width: number, height: number, density: number) {
    // Limit backing stores on very large displays without cropping the viewport.
    const ratio = Math.min(density, Math.sqrt(4_000_000 / (width * height)));
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
}

export function splashScreen(done: () => void, { stars = true } = {}): Screen {
    return (root, scope) => {
        const { signal } = scope;
        const splash = element('button', 'splash');
        splash.type = 'button';
        splash.setAttribute('aria-label', 'Black Hope · Skip intro');
        const image = element('img');
        image.alt = 'Black Hope';
        image.src = studioLogo;
        const sky = element('canvas', 'splash-stars');
        const logo = element('canvas', 'splash-logo');
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const still = effectsOff();
        const context = !still && !reduced.matches && logo.getContext('2d');
        const artwork = context ? new LogoLayer(context) : undefined;
        const background = artwork && stars && sky.getContext('2d');
        const field = background ? new StarLayer(background, starHalfRamp) : undefined;
        if (field) splash.append(sky);
        if (artwork) splash.append(logo);
        splash.append(image);
        root.append(splash);

        // The final SVG's animation is also the clock. Dropped frames never
        // put the two layers out of sync or delay the transition to the menu.
        const motionEnd = artwork ? timing.motionStart + timing.motionMs : 0;
        const fadeStart = motionEnd + timing.holdMs;
        const duration = fadeStart + timing.fadeMs;
        const clock = still ? undefined : image.animate([
            { opacity: 0, offset: 0 },
            { opacity: 1, offset: 200 / duration },
            { opacity: 1, offset: fadeStart / duration },
            { opacity: 0, offset: 1 },
        ], { duration, fill: 'forwards' });

        let frame = 0;
        let width = 0, height = 0, scale = 1;
        let cachedWord = false;
        function paint() {
            const elapsed = Number(clock?.currentTime ?? 0);
            if (!artwork || elapsed >= motionEnd) {
                sky.hidden = logo.hidden = true;
                image.style.visibility = 'visible';
                return;
            }
            image.style.visibility = 'hidden';
            // Negative time keeps the lens at rest while the stars drift in.
            const time = stillFrame * (elapsed - timing.motionStart) / timing.motionMs;
            const state = blackHoleField(time);
            const reveal = progress(elapsed, timing.starsStart, timing.starsReady);
            const word = ease(elapsed, timing.wordStart, timing.wordReady);
            field?.draw(state, width, height, scale, reveal, word);
            // The opening word is static. Reuse its pixels until the lens starts.
            if (!cachedWord || time >= 0) {
                artwork.draw(state, logoMotion.width, logoMotion.height);
                cachedWord = time < 0;
            }
            logo.style.opacity = String(word);
            logo.style.scale = word === 1 ? '' : String(mix(0.98, 1, word));
            frame = requestAnimationFrame(paint);
        }
        function resize() {
            cancelAnimationFrame(frame);
            width = Math.max(1, splash.clientWidth);
            height = Math.max(1, splash.clientHeight);
            scale = Math.min(width / logoMotion.width, height / logoMotion.height);
            image.style.width = 930.96 * scale + 'px';
            if (field) fit(sky, width, height, devicePixelRatio);
            if (artwork) {
                const w = logoMotion.width * scale, h = logoMotion.height * scale;
                logo.style.width = w + 'px';
                logo.style.height = h + 'px';
                fit(logo, w, h, Math.max(2, devicePixelRatio));
                cachedWord = false;
            }
            paint();
        }
        scope.onDispose(() => {
            cancelAnimationFrame(frame);
            clock?.cancel();
        });
        if (clock) clock.addEventListener('finish', done, { once: true, signal });
        else {
            const timeout = window.setTimeout(done, duration);
            scope.onDispose(() => clearTimeout(timeout));
        }
        splash.addEventListener('click', done, { signal });
        window.addEventListener('keydown', event => {
            if (event.repeat || !['Escape', 'Enter', ' '].includes(event.key)) return;
            event.preventDefault();
            done();
        }, { signal });
        window.addEventListener('resize', resize, { signal });
        reduced.addEventListener('change', done, { signal });
        resize();
    };
}
