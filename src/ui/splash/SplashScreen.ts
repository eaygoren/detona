import type { Screen } from '../../app/ScreenManager';
import { element } from '../dom';
import { blackHoleField, stillFrame } from './BlackHoleField';
import { LogoLayer } from './LogoLayer';
import { StarLayer } from './StarLayer';
import studioLogo from './black-hope.svg';

const artboard = { width: 1460, height: 1040 };
const timing = { motionMs: 6500, holdMs: 500, fadeMs: 500 };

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
        const context = !reduced.matches && logo.getContext('2d');
        const artwork = context ? new LogoLayer(context) : undefined;
        const background = artwork && stars && sky.getContext('2d');
        const field = background ? new StarLayer(background) : undefined;
        if (field) splash.append(sky);
        if (artwork) splash.append(logo);
        splash.append(image);
        root.append(splash);

        // The final SVG's animation is also the clock. Dropped frames never
        // put the two layers out of sync or delay the transition to the menu.
        const motionMs = artwork ? timing.motionMs : 0;
        const fadeStart = motionMs + timing.holdMs;
        const duration = fadeStart + timing.fadeMs;
        const clock = image.animate([
            { opacity: 1, offset: 0 },
            { opacity: 1, offset: fadeStart / duration },
            { opacity: 0, offset: 1 },
        ], { duration, fill: 'forwards' });

        let frame = 0;
        let width = 0, height = 0, scale = 1;
        function paint() {
            const elapsed = Number(clock.currentTime);
            if (!artwork || elapsed >= motionMs) {
                sky.hidden = logo.hidden = true;
                image.style.visibility = 'visible';
                return;
            }
            // Map only the moving portion onto the original choreography.
            const state = blackHoleField(stillFrame * (elapsed / motionMs));
            field?.draw(state, width, height, scale);
            artwork.draw(state, artboard.width, artboard.height);
            image.style.visibility = 'hidden';
            frame = requestAnimationFrame(paint);
        }
        function resize() {
            cancelAnimationFrame(frame);
            width = Math.max(1, splash.clientWidth);
            height = Math.max(1, splash.clientHeight);
            scale = Math.min(width / artboard.width, height / artboard.height);
            image.style.width = 930.96 * scale + 'px';
            if (field) fit(sky, width, height, devicePixelRatio);
            if (artwork) {
                const w = artboard.width * scale, h = artboard.height * scale;
                logo.style.width = w + 'px';
                logo.style.height = h + 'px';
                fit(logo, w, h, Math.max(2, devicePixelRatio));
            }
            paint();
        }
        scope.onDispose(() => {
            cancelAnimationFrame(frame);
            clock.cancel();
        });
        clock.addEventListener('finish', done, { once: true, signal });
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
