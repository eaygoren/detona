import type { Scope } from '../../core/Scope';
import type { Services } from '../../app/Services';
import { element } from '../dom';
import { effectsOff } from '../motion';
import { isMobileView } from '../viewport';
import { drawTerrain, halo, mapSize, type MapSize } from './RouteTerrain';

// Waypoints follow the free space around each menu layout. Every third stop is a beacon.
const routes = {
    desktop: [[-.07,.95],[.076,.755],[.18,.694],[.214,.496],[.077,.301],[.186,.077],[.318,-.01],
        [.66,-.05],[.844,.16],[.95,.295],[.843,.505],[.774,.77],[.907,.87],[1.06,.83]],
    phone: [[-.08,1.01],[.237,.85],[.091,.732],[.129,.518],[.079,.346],[.168,.258],[.047,.163],
        [.38,-.064],[.927,.12],[.854,.277],[.912,.486],[.923,.697],[.716,.834],[.922,1.047]],
    tablet: [[-.08,.995],[.128,.797],[.208,.605],[.09,.485],[.129,.315],[.079,.17],[.265,.042],
        [.545,-.073],[.913,.085],[.824,.399],[.89,.666],[.754,.826],[.859,.935],[1.08,.945]],
    phoneWide: [[-.074,.60],[.111,.795],[.326,.892],[.49,.604],[.457,.263],[.237,.13],[.094,-.055],
        [.716,-.09],[.853,.061],[.935,.247],[.903,.586],[.971,.835],[1.06,.93]],
    tabletWide: [[-.07,.969],[.156,.84],[.078,.687],[-.025,.421],[.108,.214],[.31,.127],[.50,.002],
        [.768,-.042],[.892,.111],[.957,.27],[.927,.51],[.957,.769],[.82,.903],[.69,1.07]],
};

function surface(canvas: HTMLCanvasElement, size: MapSize, pad = 0) {
    const w = size.width + 2 * pad, h = size.height + 2 * pad;
    const minimum = size.layout === 'phone' ? 2 : size.layout === 'tablet' ? 1.5 : 1.25;
    const density = Math.min(Math.max(minimum, devicePixelRatio), 2, Math.sqrt(2400000 / (w * h)));
    canvas.width = Math.max(1, Math.round(w * density));
    canvas.height = Math.max(1, Math.round(h * density));
    const ctx = canvas.getContext('2d')!;
    ctx.scale(canvas.width / w, canvas.height / h);
    ctx.translate(pad, pad);
    return ctx;
}

function drawRoute(ctx: CanvasRenderingContext2D, path: SVGPathElement, lights: HTMLElement, size: MapSize) {
    const { width: w, height: h, layout, unit: u } = size;
    const wide = w > h;
    const route = layout === 'desktop' || !wide ? routes[layout]
        : layout === 'tablet' ? routes.tabletWide : routes.phoneWide;
    const points = route.map(([x, y]) => [x * w, y * h]);
    let curve = 'M' + points[0].join(' ');
    for (let i = 0; i < points.length - 1; i++) {
        const [x, y] = points[i], [xx, yy] = points[i + 1];
        const a = points[i - 1] ?? points[i], b = points[i + 2] ?? points[i + 1];
        curve += ' C' + [x + (xx - a[0]) * .215, y + (yy - a[1]) * .215,
            xx - (b[0] - x) * .215, yy - (b[1] - y) * .215, xx, yy].join(' ');
    }
    path.setAttribute('d', curve);
    path.setAttribute('stroke-width', String(2.85 * u));
    path.setAttribute('stroke-dasharray', [6 * u, 10 * u].join(' '));
    path.style.setProperty('--dash', -16 * u + 'px');
    ctx.fillStyle = '#b8e9d641';
    for (let x = 20; x < w; x += 80 * u) for (let y = 25; y < h; y += 80 * u) {
        ctx.fillRect(x - 3, y - .6, 6, 1.2);
        ctx.fillRect(x - .6, y - 3, 1.2, 6);
    }
    lights.replaceChildren();
    points.forEach(([x, y], i) => {
        if (x < 0 || x > w || y < 0 || y > h) return;
        const beacon = i % 3 === 1;
        if (beacon) {
            halo(ctx, x, y, 45 * u, '255,123,32', .34);
            ctx.beginPath();
            ctx.arc(x, y, 17 * u, 0, 2 * Math.PI);
            ctx.lineWidth = 1.55 * u;
            ctx.strokeStyle = '#ff99474f';
            ctx.stroke();
            const lamp = element('span');
            lamp.style.left = x + 'px';
            lamp.style.top = y + 'px';
            lamp.style.width = 94 * u + 'px';
            lights.append(lamp);
        }
        ctx.beginPath();
        ctx.arc(x, y, (beacon ? 10 : 5.3) * u, 0, 2 * Math.PI);
        ctx.fillStyle = '#102131';
        ctx.fill();
        ctx.strokeStyle = beacon ? '#ff9947e3' : '#ffe7baad';
        ctx.lineWidth = (beacon ? 2.3 : 1.7) * u;
        ctx.stroke();
        if (beacon) {
            ctx.beginPath();
            ctx.arc(x, y, 4 * u, 0, 2 * Math.PI);
            ctx.fillStyle = '#ffb270';
            ctx.fill();
        }
    });

    // Keep the route quiet beneath the logo and controls, even when the terrain moves.
    if (layout === 'desktop') {
        halo(ctx, w * .5, h * .46, w * .51, '12,14,32', 1, 1.04);
        halo(ctx, w * .5, h * .6, w * .385, '13,15,34', .9, 1.7);
    } else if (wide) {
        halo(ctx, w * .273, h * .46, w * .296, '12,14,32', .97, .47 * h / (w * .296));
        halo(ctx, w * .725, h * .5, w * .233, '13,15,34', .98, .73 * h / (w * .233));
        halo(ctx, w * .47, h * .545, w * .44, '13,15,34', .66, .59 * h / (w * .44));
    } else {
        halo(ctx, w * .5, h * .5, w * .53, '12,14,32', 1, .70 * h / (w * .53));
        halo(ctx, w * .5, h * .53, w * .408, '13,15,34', .82, .59 * h / (w * .408));
        halo(ctx, w * .5, h * .17, w * .58, '13,15,34', .65, .167 * h / (w * .58));
    }
}

/** The menu owns one full-viewport backdrop outside the scaled desktop stage. */
export function mountMenuRoute(services: Services, scope: Scope) {
    const { signal } = scope;
    const node = element('div', 'menu-route');
    node.setAttribute('aria-hidden', 'true');
    const terrain = element('canvas', 'route-terrain');
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const path = document.createElementNS(ns, 'path');
    svg.append(path);
    const pins = element('canvas');
    const lights = element('div', 'route-beacons');
    node.append(terrain, svg, pins, lights);
    document.body.prepend(node);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let previous = '';
    let frame = 0;
    function paint() {
        frame = 0;
        const size = mapSize(Math.max(innerWidth, 1), Math.max(innerHeight, 1), isMobileView());
        const { width, height, layout, unit } = size;
        const key = [width, height, layout, devicePixelRatio].join('/');
        if (key === previous) return;
        previous = key;
        const pad = layout === 'desktop' ? 48 * unit : layout === 'tablet' ? 36 : 24;
        node.style.setProperty('--pad', pad + 'px');
        node.style.setProperty('--drift-x', 28 * unit + 'px');
        node.style.setProperty('--drift-y', 13 * unit + 'px');
        drawTerrain(surface(terrain, size, pad), size, pad);
        drawRoute(surface(pins, size), path, lights, size);
    }
    function motion() {
        node.classList.toggle('moving', !effectsOff() && !reduced.matches);
        node.classList.toggle('paused', document.hidden);
    }
    paint();
    motion();
    window.addEventListener('resize', () => { frame ||= requestAnimationFrame(paint); }, { signal });
    document.addEventListener('visibilitychange', motion, { signal });
    reduced.addEventListener('change', motion, { signal });
    scope.onDispose(services.events.on('effectsChanged', motion));
    scope.onDispose(() => {
        cancelAnimationFrame(frame);
        node.remove();
    });
    return node;
}
