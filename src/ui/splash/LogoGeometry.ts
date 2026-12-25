import source from './black-hope.svg?raw';
import { radius, type Point } from './BlackHoleField';

// Sample the approved drawing once per splash. Subdivide at corners so the
// lens can bend the straight letter strokes without rounding their ends.
function trace(d: string, steps: number, refine = false) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    function sample(s: number): Point {
        const p = path.getPointAtLength(s);
        return [p.x, p.y];
    }
    const points = [sample(0)];
    function segment(start: number, end: number, a: Point, b: Point, depth: number) {
        if (depth > 0) {
            const half = (start + end) / 2, mid = sample(half);
            if (Math.hypot(a[0] + b[0] - 2 * mid[0], a[1] + b[1] - 2 * mid[1]) > 0.015) {
                segment(start, half, a, mid, depth - 1);
                segment(half, end, mid, b, depth - 1);
                return;
            }
        }
        points.push(b);
    }
    for (let i = 0; i < steps; i++) {
        const end = (i + 1) * length / steps;
        segment(i * length / steps, end, points[points.length - 1], sample(end), refine ? 9 : 0);
    }
    return points;
}

// Work in the emblem's own coordinates with the two tips on a horizontal line.
function contour(d: string, samples: number) {
    return trace(d, samples).map(([x, y]): Point => [
        (x - 389 - (y - 272)) * Math.SQRT1_2,
        (x - 389 + (y - 272)) * Math.SQRT1_2,
    ]);
}

export function interpolate(line: Point[], x: number) {
    let lo = 0, hi = line.length - 1;
    while (hi - lo > 1) {
        const mid = (hi + lo) >> 1;
        if (line[mid][0] < x) lo = mid;
        else hi = mid;
    }
    const [a, b] = line[lo], [c, d] = line[hi];
    return b + (x - a) * (d - b) / (c - a);
}

export function intersection(curve: Point[], thickness: number, lo: number, hi: number) {
    for (let i = 0; i < 20; i++) {
        const x = (lo + hi) / 2;
        if (Math.hypot(x, interpolate(curve, x) - thickness) < radius) lo = x;
        else hi = x;
    }
    return (lo + hi) / 2;
}

// The mark has three absolute cubic segments after the outer arc and one
// after the crescent arc. Keep their control points in the SVG only.
function cubic(d: string, index: number) {
    const parts = d.split('C');
    const start = parts[index].trim().split(/\s+/).slice(-2);
    return 'M' + start.join(' ') + ' C' + parts[index + 1];
}

export function logoGeometry() {
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
    const letters = Array.from(svg.querySelectorAll<SVGPathElement>('#letters path'), path => {
        const offset = path.transform.baseVal.getItem(0).matrix.e - 442.48;
        return path.getAttribute('d')!.split(/(?=M)/).map(d =>
            trace(d, 144, true).map(([x, y]): Point => [x + offset, y - 50]));
    });
    const shapes = Array.from(svg.querySelectorAll('#black-hole path'), p => p.getAttribute('d')!);
    const [outer, inner] = shapes[0].split('ZM');
    const outside = contour(cubic(outer, 0), 52);
    const sweep = contour(cubic(outer, 1), 240).reverse();
    const lower = contour(cubic(shapes[1], 0), 160);
    const pupil = contour('M' + inner, 400).map(([x, y]) => ({ x, y, inverse: 1 / Math.hypot(x, y) }));
    const start = outside[0][0], tip = outside[outside.length - 1][0];
    const profile = outside.map(([x, y]) => ({
        fraction: (x - start) / (tip - start), thickness: interpolate(sweep, x) - y,
    }));
    const slot = Array.from({ length: 401 }, (_, i) => {
        const x = i - 200;
        return { x, top: interpolate(sweep, x), bottom: interpolate(lower, x), lead: 0.23 * (1 - (x / 200) ** 2) };
    });
    return {
        letters, pupil, start, tip, profile, slot, sweep,
        side: intersection(sweep, 0, 170, radius),
        pieces: shapes.map(d => new Path2D(d)),
    };
}

export type LogoGeometry = ReturnType<typeof logoGeometry>;
