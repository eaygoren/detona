import { add, move, opacity, peak, randomSource, rotate, round, scale, step, transform, type Paint } from './scene';

function sunset(scene: SVGSVGElement) {
    const random = randomSource(3128);
    const forest = scene.querySelector('#mode-classic-forest')!;
    const stars = scene.querySelector('#mode-classic-dusk-stars')!;
    const embers = scene.querySelector('#mode-classic-embers')!;
    for (let i = 0; i < 73; i++) {
        const x = 12 * i + random() * 10;
        const y = 69 + 84 * Math.sin(x / 840 * Math.PI) + random() * 52;
        add(forest, 'use', { href: '#mode-classic-pine', width: 46, height: 113, x: x - 23, y });
    }
    for (let i = 0; i < 48; i++) {
        add(stars, 'circle', { cx: random() * 840, cy: 100 * random(), r: .75 + 1.25 * random(),
            fill: '#ffedcb', opacity: .3 + random() * .5 });
    }
    const colors = ['#ff9030', '#ffd86b', '#fff9ae', '#ff6223'];
    for (let i = 0; i < 125; i++) {
        const x = random() * 840, y = random() * 420;
        const distance = Math.abs(x - 400);
        if (y >= 345 || distance <= 130 || distance >= 368 || Math.abs(y - 318) <= 32 || (x >= 570 && x <= 722)) continue;
        const r = (random() * 1.9 + .7) * .89;
        if (r > 1.65) add(embers, 'circle', { cx: x, cy: y, r: r * 3.1, fill: 'url(#mode-classic-spark-field)', opacity: .56 });
        add(embers, 'rect', { x, y, width: r * 1.35, height: r * (i % 3 ? 1.7 : 4.4), rx: r * .67,
            fill: colors[i % 4], transform: `rotate(${(x - 420) * .11} ${x} ${y})` });
    }
}

// Work in square board units. Every edge, corner and number shares this projection.
const originX = 420;
const pitchX = 79, pitchY = 31, perspective = .1;
const margin = .045;

function project(col: number, row: number) {
    const depth = 1 / (1 - perspective * row);
    return { x: originX + col * pitchX * depth, y: 216 + row * pitchY * depth };
}

function tile(col: number, row: number) {
    const far = project(col, row + margin);
    const near = project(col, row + 1 - margin);
    const x = (far.x + near.x) / 2, y = (far.y + near.y) / 2;
    const width = project(col + .5, row + .5).x - project(col - .5, row + .5).x;
    const height = near.y - far.y;
    const shear = (near.x - far.x) / height;

    // Round the corners on the board plane, before projecting them to the screen.
    function outline(inset = 0, bevel = 0) {
        const left = -.5 + margin + inset, right = -left;
        const top = margin + inset + bevel, bottom = 1 - margin - inset;
        const r = .105 - inset;
        function point(u: number, v: number) {
            const p = project(col + u, row + v);
            return round(p.x) + ' ' + round(p.y);
        }
        return `M${point(left + r, top)}L${point(right - r, top)}Q${point(right, top)} ${point(right, top + r)}`
            + `L${point(right, bottom - r)}Q${point(right, bottom)} ${point(right - r, bottom)}`
            + `L${point(left + r, bottom)}Q${point(left, bottom)} ${point(left, bottom - r)}`
            + `L${point(left, top + r)}Q${point(left, top)} ${point(left + r, top)}Z`;
    }
    return { x, y, width, height, shear, outline, d: outline(), stroke: width * .019 };
}

type Tile = ReturnType<typeof tile>;

function cover(parent: Element, cell: Tile) {
    const lid = add(parent, 'g');
    add(lid, 'path', { d: cell.d, fill: 'url(#mode-classic-plate)', stroke: '#8090a4', 'stroke-width': cell.stroke });
    add(lid, 'path', { d: cell.outline(.012), fill: 'url(#mode-classic-sheen)' });
    add(lid, 'path', { d: cell.outline(.026, .075), fill: 'url(#mode-classic-plate)' });
    return lid;
}

function numberTile(parent: Element, cell: Tile, digit: number) {
    const socket = add(parent, 'g');
    add(socket, 'path', { d: cell.d, fill: 'url(#mode-classic-socket)', stroke: '#56617a', 'stroke-width': cell.stroke });
    const face = add(socket, 'g');
    // Both glyphs have a tight viewBox. Shear around the tile centre along its column.
    const width = cell.width * .31, height = cell.height * .7;
    add(face, 'use', {
        href: '#mode-classic-digit-' + digit, x: -width / 2, y: -height / 2, width, height,
        transform: move(cell.x, cell.y) + `matrix(1 0 ${round(cell.shear)} 1 0 0)`,
    });
    return { socket, face };
}

function reveal(parent: Element, cell: Tile, digit: number, delay: number): Paint {
    const { socket, face } = numberTile(parent, cell, digit);
    const lid = cover(parent, cell);
    const gleam = add(parent, 'path', { d: cell.d, fill: '#ffd25c38', stroke: '#ffe599', 'stroke-width': cell.stroke * 2 });
    const { x, y } = cell;
    const origin = move(x, y), back = move(-x, -y);
    return (t, strength) => {
        const elapsed = t - delay;
        const open = step(elapsed, 0, .29) * (1 - step(t + .45 * delay, 3.25, 3.59)) * strength;
        const lift = peak(elapsed, 0, .07, .23) * cell.height * .1 * strength;
        const pop = peak(elapsed, .12, .31, .52) * .32 * strength;
        transform(lid, move(x, y - lift) + scale(1 - open * .2, 1 - open * .97) + back);
        opacity(lid, 1 - step(open, .3, .92));
        opacity(socket, step(open, 0, .45));
        transform(face, origin + scale(.48 + open * .52 + pop) + back);
        opacity(gleam, strength * .95 * peak(elapsed, 0, .12, .48));
    };
}

function board(scene: SVGSVGElement): Paint {
    const field = scene.querySelector('#mode-classic-board')!;
    // Mirror the open cells and the reveal pairs. The lone rear number faces the flag.
    const digits: [row: number, col: number, digit: number, delay?: number][] = [
        [1, -2, 2, .31],
        [2, -3, 2, .13], [2, -2, 1], [2, 2, 2], [2, 3, 1, .68],
        [3, -2, 1, .49], [3, -1, 2], [3, 1, 1], [3, 2, 2, .87],
    ];
    const tiles: Paint[] = [];
    for (let row = 0; project(0, row).y < 460; row++) {
        for (let col = -6; col <= 6; col++) {
            if (project(Math.abs(col) - .5, row).x > 840) continue;
            const cell = tile(col, row);
            const entry = digits.find(([r, c]) => r === row && c === col);
            if (!entry) cover(field, cell);
            else if (entry[3] === undefined) numberTile(field, cell, entry[2]);
            else tiles.push(reveal(field, cell, entry[2], entry[3]));
        }
    }
    const anchor = tile(2, 1);
    transform(scene.querySelector('#mode-classic-marker')!, move(anchor.x, anchor.y) + scale(.95));
    return (t, strength) => tiles.forEach(paint => paint(t, strength));
}

function flag(scene: SVGSVGElement): Paint {
    const pin = scene.querySelector('#mode-classic-pin')!;
    const ring = scene.querySelector('#mode-classic-pinring')!;
    const rays = scene.querySelector('#mode-classic-pin-light')!;
    for (let i = 0; i < 8; i++) {
        const x = Math.cos(i * Math.PI / 4), y = Math.sin(i * Math.PI / 4);
        add(rays, 'path', { d: `M${22*x} ${8*y}l${16*x} ${6*y}`, stroke: '#fff59d',
            'stroke-linecap': 'round', 'stroke-width': 3.5 });
    }
    return (t, strength) => {
        const up = (step(t, .79, 1.11) - step(t, 1.57, 1.92)) * strength;
        const squash = strength * (peak(t, .67, .79, .91) * .11 + peak(t, 1.91, 1.99, 2.11) * .16
            - peak(t, 2.03, 2.14, 2.32) * .055);
        const y = -up * 91 - peak(t, 2, 2.11, 2.23) * strength * 7;
        const angle = strength * (6 * peak(t, .74, .99, 1.29) - 7 * peak(t, 1.5, 1.72, 1.95));
        transform(pin, move(0, y) + rotate(angle) + scale(1 - up * .31 + squash * .52, 1 - up * .22 - squash));
        opacity(pin, 1 - strength * step(t, .91, 1.11) * (1 - step(t, 1.57, 1.72)));
        const impact = step(t, 1.89, 2.27);
        transform(ring, scale(.45 + 1.02 * impact));
        opacity(ring, strength * peak(t, 1.88, 1.96, 2.31));
        transform(rays, scale(.7 + 1.53 * impact));
        opacity(rays, strength * peak(t, 1.91, 2, 2.28));
    };
}

function fuse(scene: SVGSVGElement): Paint {
    const glow = scene.querySelector('#mode-classic-glow')!;
    const warm = scene.querySelector('#mode-classic-warm')!;
    const glint = scene.querySelector('#mode-classic-glint')!;
    const core = scene.querySelector('#mode-classic-core')!;
    const wisps = scene.querySelector('#mode-classic-wisps')!.children;
    const tips = [[-31, .76], [-84, .74], [-161, .68], [29, .66]];
    const sparks = scene.querySelector('#mode-classic-sparks')!;
    const random = randomSource(42178);
    // Eight bursts of four sparks. Reuse the same sprites and turn each burst on successive passes.
    const particles = Array.from({ length: 32 }, (_, i) => {
        const node = add(sparks, 'use', { href: '#mode-classic-spark', opacity: 0 });
        random(); // Keep the original flight pattern after replacing the variable-width strokes.
        return {
            node, radius: 1.8 + random() * 2.7, start: Math.floor(i / 4) * .24 + random() * .085,
            speed: 125 + random() * 255, angle: (i % 4 + .8 * random()) * Math.PI / 2 - .5,
            life: .43 + random() * .44,
        };
    });
    return (t, strength) => {
        const heat = .66 + .18 * Math.sin(13*t) + .1 * Math.sin(23*t) + .06 * Math.cos(34*t);
        transform(glow, scale(1 + strength * (heat - .56) * .55));
        opacity(glow, Math.min(1, .91 + strength * (heat - .62) * .28));
        transform(core, rotate(-8 + 11 * strength * Math.cos(15*t)) + scale(.96 + strength * (heat - .64) * .38));
        tips.forEach(([angle, length], i) => {
            const pulse = .5 + .5 * Math.sin(13*t + 2.55*i);
            transform(wisps[i], rotate(angle + strength * 7 * Math.sin(6.3*t + 3*i))
                + scale(length + (pulse - .35) * .59 * strength, .85 + .22 * pulse * strength));
            opacity(wisps[i], .88 + strength * (.12 - .36 * pulse));
        });
        opacity(glint, strength * heat * .93);
        opacity(sparks, strength);
        if (!strength) return;
        opacity(warm, heat * .18);
        for (const p of particles) {
            const elapsed = t - p.start;
            const pass = Math.floor(elapsed / 1.92), dt = elapsed - pass * 1.92;
            if (elapsed < 0 || dt >= p.life) {
                opacity(p.node, 0);
                continue;
            }
            const angle = p.angle + pass * 2.398;
            const dx = Math.cos(angle) * p.speed, dy = Math.sin(angle) * p.speed * .72 - 87;
            const u = dt / p.life, previous = Math.max(0, dt - .082 * (1 - u) - .014);
            const x = dx * dt * (1 - dt * .38), y = dy * dt + 228 * dt * dt;
            const vx = x - dx * previous * (1 - previous * .38), vy = y - dy * previous - 228 * previous * previous;
            transform(p.node, move(x, y) + rotate(Math.atan2(vy, vx) * 180 / Math.PI)
                + scale(.31 + Math.hypot(vx, vy) * .038, (.52 + p.radius * .17) * (1 - .61 * u)));
            opacity(p.node, (1 - step(u, .32, 1)) * step(u, 0, .065));
        }
    };
}

export function classicScene(scene: SVGSVGElement): Paint {
    sunset(scene);
    const light = fuse(scene), reveal = board(scene), mark = flag(scene);
    return (time, strength) => {
        light(time, strength);
        reveal(time % 4.24, strength);
        mark(time % 4.24, strength);
    };
}
