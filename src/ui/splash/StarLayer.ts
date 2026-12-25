import { ease, progress, separation, type BlackHoleField } from './BlackHoleField';

// Integrate a smoothstep velocity curve so frame drops and resizing never shift the sky.
export function starDrift(time: number, halfRamp: number) {
    if (time >= halfRamp) return time;
    const u = progress(time, -halfRamp, halfRamp);
    return 0.12 * time + 0.88 * halfRamp * u ** 3 * (2 - u);
}

// Stable across frames, independent of the game's random number stream.
function sample(index: number, channel: number) {
    const value = Math.sin(index * 139.17 + channel * 7.67 + 39.5) * 42351.3;
    return value - Math.floor(value);
}

export class StarLayer {
    private readonly stars = Array.from({ length: 1200 }, (_, i) => {
        const light = sample(i, 3), size = sample(i, 5);
        return {
            u: sample(i, 1) - 0.5, v: sample(i, 2) - 0.5,
            light, size: 0.78 + 2 * size ** 3,
            parallax: 0.78 + 0.22 * (light + size),
            phase: sample(i, 4) * 2 * Math.PI, frequency: 1.8 + 2.4 * sample(i, 7),
            delay: sample(i, 6) * 0.55,
        };
    });

    constructor(private readonly ctx: CanvasRenderingContext2D, private readonly halfRamp: number) {}

    draw(field: BlackHoleField, width: number, height: number, scale: number, reveal: number, word: number) {
        const ctx = this.ctx;
        const { canvas } = ctx;
        canvas.hidden = !field.stars || !reveal;
        if (canvas.hidden) return;
        ctx.resetTransform();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const sx = canvas.width / width * scale;
        const sy = canvas.height / height * scale;
        ctx.setTransform(sx, 0, 0, sy, canvas.width / 2 + field.x * sx, canvas.height / 2 + field.y * sy);
        ctx.fillStyle = ctx.strokeStyle = 'white';

        // The nearest stars can travel 1.57 × 1.22 × 135 ≈ 259 units to either side.
        const spanX = width / scale + 540;
        const spanY = height / scale + 100;
        const count = Math.min(this.stars.length, Math.ceil(spanX * spanY / 5400));
        const size = Math.max(1, 0.53 / scale);
        const drift = starDrift(field.time, this.halfRamp) - 1.45;
        for (let i = 0; i < count; i++) {
            const star = this.stars[i];
            const fade = reveal === 1 ? 1 : ease(reveal, star.delay, star.delay + 0.45);
            if (!fade) continue;
            const travel = drift * star.parallax;
            const x = star.u * spanX + 135 * travel - field.x;
            const y = star.v * spanY + 23 * travel - field.y;
            const distance = Math.max(0.01, Math.hypot(x, y));
            const projected = (distance + separation(distance, field)) / 2;
            const factor = projected / distance;
            const span = Math.min(0.16, (factor - 1) * 0.018);
            const twinkle = 0.84 + 0.16 * Math.sin(star.phase + field.time * star.frequency);
            ctx.globalAlpha = fade * field.stars * (0.18 + 0.8 * star.light) * twinkle;
            ctx.beginPath();
            if (span * projected < 3) {
                ctx.arc(x * factor, y * factor, star.size * size, 0, Math.PI * 2);
                ctx.fill();
            } else {
                const angle = Math.atan2(y, x);
                ctx.lineWidth = (1 + star.light * 2.4) * size;
                ctx.arc(0, 0, projected, angle - span, angle + span);
                ctx.stroke();
            }
            const reflection = projected - distance;
            if (reflection > field.shadow) {
                const angle = Math.atan2(-y, -x);
                ctx.globalAlpha *= 0.6;
                ctx.beginPath();
                ctx.lineWidth = 1.7 * size;
                ctx.arc(0, 0, reflection, angle - span, angle + span);
                ctx.stroke();
            }
        }
        // Reveal the hole inside the O with the lettering, never before it.
        ctx.globalAlpha = word;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(0, 0, field.shadow, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    }
}
