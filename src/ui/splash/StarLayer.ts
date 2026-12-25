import { separation, type BlackHoleField } from './BlackHoleField';

// Stable across frames, independent of the game's random number stream.
function sample(index: number, channel: number) {
    const value = Math.sin(index * 139.17 + channel * 7.67 + 39.5) * 42351.3;
    return value - Math.floor(value);
}

export class StarLayer {
    private readonly stars = Array.from({ length: 1200 }, (_, i) => ({
        u: sample(i, 1) - 0.5, v: sample(i, 2) - 0.5,
        light: sample(i, 3), phase: sample(i, 4) * 6, size: 0.78 + 2 * sample(i, 5) ** 3,
    }));

    constructor(private readonly ctx: CanvasRenderingContext2D) {}

    draw(field: BlackHoleField, width: number, height: number, scale: number) {
        const ctx = this.ctx;
        const { canvas } = ctx;
        canvas.hidden = !field.stars;
        if (!field.stars) return;
        ctx.resetTransform();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const sx = canvas.width / width * scale;
        const sy = canvas.height / height * scale;
        ctx.setTransform(sx, 0, 0, sy, canvas.width / 2 + field.x * sx, canvas.height / 2 + field.y * sy);
        ctx.fillStyle = ctx.strokeStyle = 'white';

        // Extend the source plane past the viewport by the entire drift distance.
        // The logo's bounds never constrain the sky, even in portrait.
        const spanX = width / scale + 420;
        const spanY = height / scale + 100;
        const count = Math.min(this.stars.length, Math.ceil(spanX * spanY / 5400));
        const size = Math.max(1, 0.53 / scale);
        for (let i = 0; i < count; i++) {
            const star = this.stars[i];
            const x = star.u * spanX + 135 * (field.time - 1.45) - field.x;
            const y = star.v * spanY + 23 * (field.time - 1.45) - field.y;
            const distance = Math.max(0.01, Math.hypot(x, y));
            const projected = (distance + separation(distance, field)) / 2;
            const factor = projected / distance;
            const span = Math.min(0.16, (factor - 1) * 0.018);
            ctx.globalAlpha = field.stars * (0.18 + 0.8 * star.light) * (0.84 + 0.16 * Math.sin(star.phase + field.time * 3));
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
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(0, 0, field.shadow, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
    }
}
