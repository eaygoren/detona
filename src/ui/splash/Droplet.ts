import { ease, letterO, mix, projectLetter, radius, type BlackHoleField } from './BlackHoleField';

export const dropStart = 2.71;
const pinchTime = 3.142;
export const dropEnd = 3.245;

/** Work along the radius from the large mark to the moving O. */
export function dropletPose(field: BlackHoleField) {
    const { time, shadow } = field;
    const [x, y] = projectLetter(letterO.x, 0, field, 1);
    const pull = ease(time, 2.61, 3.5);
    const grow = letterO.scale * ease(time, 2.57, 3.37);
    const stretch = ease(time, 2.65, 3.02) * (1 - ease(time, 3.07, 3.47));
    return {
        angle: Math.atan2(y, x) - 0.24 * (1 - pull),
        distance: mix(shadow - 13, Math.hypot(x, y), pull),
        scaleX: grow * (1 + 0.29 * stretch),
        scaleY: grow * (1 - 0.19 * stretch),
    };
}

/** Add the joined surface to the current path. After the pinch the two
 * rounded ends retract independently until only the regular ellipse remains. */
export function traceDroplet(ctx: CanvasRenderingContext2D, { time, shadow }: BlackHoleField,
    { distance, scaleX, scaleY }: ReturnType<typeof dropletPose>) {
    const a = radius * scaleX;
    const aspectSquared = (scaleX / scaleY) ** 2;
    const gap = distance - a - shadow;
    const tension = 22 * ease(time, 2.71, 2.89) + 15 * ease(time, 2.87, 3.08);
    const remaining = (pinchTime - time) / 0.135;
    // At the midpoint the blended distance is gap/2 - blend/4.
    // Crossing twice the gap closes the neck without leaving a hairline.
    const pinch = 2 * gap + 27 * Math.sign(remaining) * Math.abs(remaining) ** 1.32;
    const blend = Math.max(0.00001, mix(tension, pinch, ease(time, 2.956, 3.045))
        * (1 - ease(time, pinchTime, 3.225)));

    function surface(x: number, y: number) {
        const ring = Math.sqrt(x * x + y * y) - shadow;
        const dx = x - distance;
        const bead = Math.sqrt(dx * dx + y * y * aspectSquared) - a;
        const overlap = Math.max(0, blend - Math.abs(ring - bead));
        return Math.min(ring, bead) - overlap * overlap / (4 * blend);
    }

    function edge(inside: number, outside: number) {
        for (let i = 0; i < 22; i++) {
            const mid = (inside + outside) / 2;
            if (surface(mid, 0) < 0) inside = mid;
            else outside = mid;
        }
        return (inside + outside) / 2;
    }

    function contour(from: number, to: number) {
        // Sample more densely at the rounded ends, then mirror the upper half.
        const count = Math.max(90, Math.ceil((to - from) * 2.15));
        const points = new Float64Array(2 * (count + 1));
        for (let i = 0; i <= count; i++) {
            const x = mix(from, to, 0.5 - 0.5 * Math.cos(Math.PI * i / count));
            let lo = 0, hi = 128;
            for (let j = 0; j < 18; j++) {
                const y = (lo + hi) / 2;
                if (surface(x, y) < 0) lo = y;
                else hi = y;
            }
            points[2 * i] = x;
            points[2 * i + 1] = lo;
            if (i === 0) ctx.moveTo(x, lo);
            else ctx.lineTo(x, lo);
        }
        for (let i = count; i >= 0; i--) ctx.lineTo(points[2 * i], -points[2 * i + 1]);
        ctx.closePath();
    }

    const near = shadow - 17, far = edge(distance, distance + a + shadow);
    const mid = shadow + gap / 2;
    if (gap > 0 && surface(mid, 0) > 0) {
        contour(near, edge(shadow, mid));
        contour(edge(distance, mid), far);
    } else contour(near, far);
}
