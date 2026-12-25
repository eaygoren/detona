// Export the same white-on-transparent logo motion that plays over the splash sky.
// Run only when the mark or choreography changes. The game keeps its live renderer.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const target = new URL('../src/ui/splash/black-hope-animated.svg', import.meta.url);
const server = await createServer({ root, server: { host: '127.0.0.1', port: 0, hmr: false, open: false } });
let browser;
try {
    await server.listen();
    browser = await chromium.launch({ channel: process.env.QA_BROWSER || 'chrome' });
    const page = await browser.newPage();
    await page.route('**/export.html', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
    await page.goto(server.resolvedUrls.local[0] + 'export.html');
    const svg = await page.evaluate(exportLogo);
    if (process.argv.includes('--check')) {
        const saved = await readFile(target, 'utf8');
        if (saved.replaceAll('\r\n', '\n') !== svg) throw Error('Run npm run export:logo to update the animated SVG');
    } else {
        await writeFile(target, svg);
    }
    console.log('Black Hope SVG', svg.length, 'bytes');
} finally {
    await browser?.close();
    await server.close();
}

async function exportLogo() {
    const { blackHoleField, stillFrame } = await import('/src/ui/splash/BlackHoleField.ts');
    const { LogoLayer, logoMotion, haloStops } = await import('/src/ui/splash/LogoLayer.ts');
    const { default: source } = await import('/src/ui/splash/black-hope.svg?raw');
    const mark = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    const [x, y, w, h] = mark.getAttribute('viewBox').split(' ').map(Number);
    const { width, height, duration } = logoMotion;
    const letterCount = mark.querySelectorAll('#letters path').length;
    const finalX = (width - w) / 2 - x, finalY = (height - h) / 2 - y;
    const steps = Math.round(stillFrame * 100);
    const unit = 10; // Store integer tenths of a design unit in the SVG paths.
    const frames = [];

    // Record the canvas renderer's vector commands. Use the browser's transform
    // stack, including the change of basis between the droplet and its pupil.
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.canvas.width = width;
    ctx.canvas.height = height;
    const layer = new LogoLayer(ctx);
    let frame, paths, matrix, clip, arc;
    ctx.beginPath = () => { paths = []; };
    ctx.moveTo = (x, y) => {
        matrix = ctx.getTransform();
        paths.push([]);
        ctx.lineTo(x, y);
    };
    ctx.lineTo = (x, y) => {
        if (!paths.length) return ctx.moveTo(x, y);
        paths.at(-1).push([matrix.a * x + matrix.c * y + matrix.e, matrix.b * x + matrix.d * y + matrix.f]);
    };
    ctx.arc = (x, y, r, start, end) => {
        const { e, f } = ctx.getTransform();
        arc = [e, f, r];
        const count = end - start > Math.PI ? 128 : 64;
        for (let i = 0; i <= count; i++) {
            const a = start + i / count * (end - start);
            ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
        }
    };
    ctx.clip = () => { clip = paths; };
    ctx.stroke = () => frame.rings.push([...arc, ctx.lineWidth, ctx.globalAlpha]);
    ctx.fillRect = (x, y, w, h) => {
        const { e, f } = ctx.getTransform();
        frame.halos.push([e + x + w / 2, f + y + h / 2, ctx.globalAlpha]);
    };
    ctx.fill = rule => {
        if (ctx.globalCompositeOperation === 'destination-out') frame.shadow = arc;
        else if (rule instanceof Path2D) {
            // The renderer uses the two original SVG paths when fully open.
            if (frame.symbol) return;
            const { a, b, c, d, e, f } = ctx.getTransform();
            frame.symbol = [a, b, c, d, e, f];
        } else if (rule !== 'evenodd') frame.flares.push(paths);
        else if (ctx.globalAlpha < 1) {
            frame.reflection.push(...paths);
            frame.reflect = ctx.globalAlpha;
        } else if (frame.letters.length < letterCount) frame.letters.push(paths);
        else {
            const key = frame.main || frame.symbol ? 'drop' : 'main';
            if (key === 'drop') {
                // traceDroplet varies the sample count as the neck stretches.
                for (let i = 0; i < paths.length - 1; i++) paths[i] = resample(paths[i]);
            }
            frame[key] = paths;
            if (clip) frame[key + 'Slit'] = clip;
            clip = null;
        }
    };
    function resample(line) {
        return Array.from({ length: 241 }, (_, i) => {
            const t = i / 240 * (line.length - 1), j = Math.min(Math.floor(t), line.length - 2);
            return line[j].map((a, k) => a + (line[j + 1][k] - a) * (t - j));
        });
    }

    for (let i = 0; i <= steps; i++) {
        frame = { i, rings: [], halos: [], flares: [], reflection: [], letters: [] };
        layer.draw(blackHoleField(i / 100), width, height);
        if (frame.letters.length !== letterCount) throw Error('Unexpected lettering at frame ' + i);
        frames.push(frame);
    }

    // Keep the same vertices throughout each morph. A point may be removed
    // only if it stays close to the interpolating segment at every instant.
    function simplify(lines, tolerance) {
        const keep = [0];
        function split(a, b) {
            let error = tolerance ** 2, at;
            for (const points of lines) {
                const p = points[a], q = points[b];
                const dx = q[0] - p[0], dy = q[1] - p[1];
                const length = dx*dx + dy*dy || 1;
                for (let i = a + 1; i < b; i++) {
                    const x = points[i][0] - p[0], y = points[i][1] - p[1];
                    const u = Math.max(0, Math.min(1, (x*dx + y*dy) / length));
                    const distance = (x-u*dx)**2 + (y-u*dy)**2;
                    if (distance > error) { error = distance; at = i; }
                }
            }
            if (at) { split(a, at); split(at, b); }
            else keep.push(b);
        }
        split(0, lines[0].length - 1);
        return keep;
    }

    // Also drop redundant keyframes, bounding the error in screen coordinates.
    const round = n => Number(n.toFixed(4));
    const ms = i => round(i * duration / steps) + 'ms';
    function animate(name, rows, data, format, tolerance = .18) {
        const last = rows.length - 1;
        if (!last) return '';
        const keep = [0];
        function split(a, b) {
            let error = tolerance, at;
            for (let i = a + 1; i < b; i++) {
                const u = (i-a)/(b-a);
                for (let k = 0; k < data[i].length; k++) {
                    const delta = Math.abs(data[i][k] - (data[a][k]*(1-u) + data[b][k]*u));
                    if (delta > error) { error = delta; at = i; }
                }
            }
            if (at) { split(a, at); split(at, b); }
            else keep.push(b);
        }
        split(0, last);
        return '<animate attributeName="' + name + '" begin="' + ms(rows[0].i) +
            '" dur="' + ms(last) + '" fill="freeze" keyTimes="' + keep.map(i => round(i/last)).join(';') +
            '" values="' + keep.map(i => format(data[i])).join(';') + '"/>';
    }

    function path(rows, get, prefix = '') {
        const shapes = rows.map(get);
        const corners = shapes[0].map((_, k) => simplify(shapes.map(shape => shape[k]), .16));
        const data = shapes.map(shape => corners.flatMap((indices, k) => indices.flatMap(i => shape[k][i])));
        function format(values) {
            let pos = 0;
            return prefix + corners.map(indices => {
                let x = 0, y = 0;
                const points = indices.map(() => {
                    const px = Math.round(values[pos++] * unit), py = Math.round(values[pos++] * unit);
                    const pair = [px-x, py-y];
                    x = px; y = py;
                    return pair;
                });
                return 'M' + points[0].join(' ') + 'l' + points.slice(1).flat().join(' ').replaceAll(' -','-') + 'Z';
            }).join('');
        }
        return '<path transform="scale(' + 1 / unit + ')" d="' + format(data[0]) + '">' +
            animate('d', rows, data, format) + '</path>';
    }

    function scalar(name, rows, get, tolerance = .1) {
        return animate(name, rows, rows.map(f => [get(f)]), v => round(v[0]), tolerance);
    }
    function show(from, to, body) {
        return '<g display="none"><set attributeName="display" to="inline" begin="' + ms(from) +
            '" end="' + ms(to) + '"/>' + body + '</g>\n';
    }
    // Split where the number of contours changes (e.g. when the droplet detaches).
    function symbol(key) {
        const slit = key + 'Slit';
        const id = f => f[key] ? f[key].map(line => line.length).join('-') + !!f[slit] : '';
        let svg = '';
        for (let i = 0; i < steps;) {
            const kind = id(frames[i]);
            let j = i + 1;
            while (j < steps && id(frames[j]) === kind) j++;
            if (kind) {
                const rows = frames.slice(i, j);
                let shape = path(rows, f => f[key]);
                if (rows[0][slit]) {
                    const name = key + i;
                    const bounds = 'M0 0H' + width * unit + 'V' + height * unit + 'H0Z';
                    shape = '<clipPath id="' + name + '" clip-rule="evenodd">' +
                        path(rows, f => f[slit], bounds) + '</clipPath>' +
                        '<g clip-path="url(#' + name + ')">' + shape + '</g>';
                }
                svg += show(i,j,shape);
            }
            i = j;
        }
        return svg;
    }

    const halo = '<radialGradient id="halo">' +
        haloStops.map(([p, a]) =>
            '<stop offset="' + p + '" stop-color="white" stop-opacity="' + round(a*.76) + '"/>').join('') +
        '</radialGradient>';
    function circle(rows, get, style) {
        return '<circle ' + style + '>' + ['cx','cy','r'].map((name, j) =>
            scalar(name, rows, f => get(f)[j])).join('') + '</circle>';
    }
    const light = frames.filter(f => f.rings.length);
    function corona(start) {
        return show(light[0].i, light.at(-1).i + 1, Array.from({length:5}, (_,j) => {
            const get = f => f.rings[start+j];
            return '<g fill="none" stroke="white">' + scalar('stroke-width', light, f => get(f)[3]) +
                scalar('opacity', light, f => get(f)[4], .002) + circle(light, get, '') + '</g>';
        }).join('\n'));
    }
    const shine = show(light[0].i, light.at(-1).i + 1, scalar('opacity',light,f=>f.halos[0][2],.002) +
        [0,1].map(j => path(light, f => f.flares[j]) +
            circle(light, f => [f.halos[j][0],f.halos[j][1],88], 'fill="url(#halo)"')).join('\n'));
    const mirrored = frames.filter(f => f.reflection.length);
    const reflection = show(mirrored[0].i, mirrored.at(-1).i+1,
        scalar('opacity', mirrored, f => f.reflect, .002) + path(mirrored, f => f.reflection));
    const logo = mark.querySelector('g').outerHTML;
    const original = '<g id="still" transform="translate(' + round(finalX) + ' ' + round(finalY) + ')">' + logo + '</g>';
    const symbolPath = mark.querySelector('#black-hole').innerHTML;
    const end = frames.findLast(f => f.drop).i + 1;
    function openSymbol(f) {
        return '<g transform="matrix(' + f.symbol.map(n => n.toFixed(7)).join(' ') + ')">' + symbolPath + '</g>';
    }
    const scene = [
        '<g mask="url(#shadow)">',corona(0),shine,reflection,'</g>',corona(5),
        ...frames[0].letters.map((_, j) => path(frames.slice(0,end), f => f.letters[j])),
        show(0, frames.find(f=>f.main).i, openSymbol(frames[0])),
        symbol('main'), show(frames.findLast(f=>f.main).i+1, end, openSymbol(frames[end-1])),
        symbol('drop'),
    ].join('\n');
    const svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' +
            width + ' ' + height + '" role="img" aria-label="Black Hope">',
        '<title>Black Hope</title>',
        '<!-- Generated by npm run export:logo from the game splash. Transparent, plays once. -->',
        '<defs>', original, halo,
        '<mask id="shadow" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">',
        '<rect width="100%" height="100%" fill="white"/>', circle(frames, f => f.shadow, 'fill="black"'),
        '</mask></defs>',
        '<use href="#still"><set attributeName="display" to="none" begin="0s" end="' + ms(end) + '"/></use>',
        '<g fill="white" fill-rule="evenodd">', show(0,end,scene), '</g>', '</svg>', '',
    ].join('\n');
    if (svg.includes('NaN') || new DOMParser().parseFromString(svg,'image/svg+xml').querySelector('parsererror'))
        throw Error('Invalid animated SVG');
    return svg;
}
