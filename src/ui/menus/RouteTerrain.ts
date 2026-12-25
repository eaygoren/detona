export type MapLayout = 'desktop' | 'phone' | 'tablet';
export interface MapSize {
    width: number;
    height: number;
    layout: MapLayout;
    unit: number;
}

export function mapSize(width: number, height: number, mobile: boolean): MapSize {
    const layout = !mobile ? 'desktop' : Math.min(width, height) >= 600 ? 'tablet' : 'phone';
    const unit = layout === 'desktop' ? height / 900 : layout === 'tablet' ? .91 : .59;
    return { width, height, layout, unit };
}

// A fixed field keeps the map stable across redraws without consuming the game's random stream.
let seed = 1817;
const noise = Float32Array.from({ length: 65536 }, () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
});
const smooth = (v: number) => v * v * (3 - 2 * v);
function sample(x: number, y: number) {
    const a = Math.floor(x), b = Math.floor(y);
    const p = smooth(x - a), q = smooth(y - b);
    const left = (a & 255) + (b & 255) * 256, right = ((a + 1) & 255) + (b & 255) * 256;
    return (noise[left] * (1 - p) + noise[right] * p) * (1 - q)
        + (noise[(left + 256) & 65535] * (1 - p) + noise[(right + 256) & 65535] * p) * q;
}

function terrain(x: number, y: number) {
    let sum = 0, weight = .5;
    for (let octave = 0; octave < 6; octave++) {
        sum += sample(x, y) * weight;
        const nextX = 1.71 * x + 1.17 * y + 19;
        y = 1.71 * y - 1.17 * x + 73;
        x = nextX;
        weight *= .53;
    }
    return sum;
}

export function halo(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number,
    rgb: string, power: number, stretch = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, stretch);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, 'rgba(' + rgb + ',' + power + ')');
    gradient.addColorStop(.35, 'rgba(' + rgb + ',' + power * .52 + ')');
    gradient.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
}

const horizontal = [
    [.08, .23, 194, .62], [.952, .69, 214, .59], [.28, 1.11, 174, .27], [.67, -.09, 200, .28],
];
const vertical = [
    [.067, .315, 188, .58], [.924, .745, 218, .60], [.96, .035, 175, .29], [.07, .965, 184, .34],
];

function heightField(size: MapSize) {
    const { width, height, layout, unit } = size;
    if (layout === 'desktop') return (px: number, py: number) => {
        const x = (px - width / 2) / (1600 * unit) + .5, y = py / height;
        return .37 * terrain(x * 4, y * 4) + .54 * sample(x * 4.05 + 3, y * 2.8 + 2)
            + .61 * Math.exp(-(((px - .1 * width) / (320 * unit)) ** 2 + ((y - .35) * 3) ** 2))
            + .5 * Math.exp(-(((px - .93 * width) / (340 * unit)) ** 2 + ((y - .61) * 3) ** 2));
    };
    const hills = (width > height ? horizontal : vertical).map(([x, y, radius, strength]) =>
        ({ x: x * width, y: y * height, radius: radius * unit, strength }));
    // Sample both axes at the same pitch. Only the hills' anchors depend on the aspect ratio.
    return (px: number, py: number) => {
        const x = px / (310 * unit), y = py / (310 * unit);
        let z = .32 * terrain(x, y) + .47 * sample(.94 * x + 3, .94 * y + 2);
        for (const hill of hills) {
            const dx = (px - hill.x) / hill.radius, dy = (py - hill.y) / hill.radius;
            z += hill.strength * Math.exp(-dx * dx - dy * dy);
        }
        return z;
    };
}

/** Marching squares needs only the current row and the preceding one. Draw once per viewport. */
export function drawTerrain(ctx: CanvasRenderingContext2D, size: MapSize, pad: number) {
    const { width: w, height: h, unit, layout } = size;
    ctx.fillStyle = '#0b1627';
    ctx.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
    if (layout === 'desktop') {
        halo(ctx, w * .045, h * .37, 664 * unit, '15,80,87', .64, .95);
        halo(ctx, w * .963, h * .75, 624 * unit, '24,73,97', .76, .9);
    } else {
        const hills = w > h ? horizontal : vertical;
        halo(ctx, w * hills[0][0], h * hills[0][1], 448 * unit, '15,80,87', .65);
        halo(ctx, w * hills[1][0], h * hills[1][1], 446 * unit, '24,73,97', .76);
    }
    const elevation = heightField(size);
    const count = layout === 'desktop' ? 31 : layout === 'tablet' ? 26 : 23;
    const step = Math.max(pad / 12, Math.sqrt(w * h / 180000));
    const cols = Math.ceil((w + 2 * pad) / step) + 1;
    const paths: Path2D[] = [];
    let previous = new Float32Array(cols), row = new Float32Array(cols);
    for (let y = -pad; y < h + pad + step; y += step) {
        for (let i = 0; i < cols; i++) row[i] = elevation(i * step - pad, y) * count;
        if (y > -pad) for (let i = 1; i < cols; i++) {
            const a = previous[i - 1], b = previous[i], d = row[i - 1], e = row[i];
            const x = (i - 1) * step - pad;
            const max = Math.max(a, b, d, e);
            for (let t = Math.ceil(Math.min(a, b, d, e)); t <= max; t++) {
                const path = paths[t] ??= new Path2D();
                let start = true;
                const cross = (px: number, py: number) => {
                    if (start) path.moveTo(px, py);
                    else path.lineTo(px, py);
                    start = !start;
                };
                if ((a < t) !== (b < t)) cross(x + step * (t - a) / (b - a), y - step);
                if ((b < t) !== (e < t)) cross(x + step, y - step + step * (t - b) / (e - b));
                if ((d < t) !== (e < t)) cross(x + step * (t - d) / (e - d), y);
                if ((a < t) !== (d < t)) cross(x, y - step + step * (t - a) / (d - a));
            }
        }
        [previous, row] = [row, previous];
    }
    paths.forEach((path, i) => {
        ctx.strokeStyle = i % 5 ? '#78daca40' : '#93ebd96b';
        ctx.lineWidth = (i % 5 ? 1.36 : 1.93) * unit;
        ctx.stroke(path);
    });
}
