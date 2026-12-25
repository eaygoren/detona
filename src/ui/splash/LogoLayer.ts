import { projectLetter, type BlackHoleField } from './BlackHoleField';
import { Emblem } from './Emblem';
import { logoGeometry } from './LogoGeometry';

// The live splash and the standalone SVG export share the logo's coordinates and timing.
export const logoMotion = { width: 1460, height: 1040, duration: 6500 };
export const haloStops = [[0, 1], [0.085, 0.68], [0.24, 0.29], [0.52, 0.075], [1, 0]];

export class LogoLayer {
    private readonly geometry = logoGeometry();
    private readonly emblem: Emblem;

    constructor(private readonly ctx: CanvasRenderingContext2D) {
        this.emblem = new Emblem(ctx, this.geometry);
    }

    private word(field: BlackHoleField, sign: 1 | -1) {
        const ctx = this.ctx;
        for (const glyph of this.geometry.letters) {
            ctx.beginPath();
            for (const contour of glyph) {
                for (let i = 0; i < contour.length; i++) {
                    const [x, y] = projectLetter(contour[i][0], contour[i][1], field, sign);
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.closePath();
            }
            ctx.fill('evenodd');
        }
    }

    private corona(r: number, intensity: number) {
        if (intensity < 0.001) return;
        const ctx = this.ctx;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        for (const [width, light] of [[0.29, 0.023], [0.145, 0.04], [0.066, 0.095], [0.03, 0.18], [0.009, 0.85]]) {
            ctx.globalAlpha = light * intensity;
            ctx.lineWidth = width * r;
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    private lensedLight({ time, lensRadius, glow }: BlackHoleField) {
        if (glow < 0.001) return;
        this.corona(lensRadius * 1.004, glow * 0.47);
        const ctx = this.ctx;
        const source = (time - 1.88) * 190, distance = Math.hypot(source, 7);
        const projected = (distance + Math.hypot(distance, 2 * lensRadius)) / 2;
        const span = Math.min(2.85, 19 / distance);
        ctx.save();
        ctx.globalAlpha = glow;
        for (let j = 0; j < 2; j++) {
            const angle = Math.atan2(7, source) + Math.PI * j;
            const r = projected - j * distance;
            ctx.beginPath();
            for (let i = 0; i <= 200; i++) {
                const u = i <= 100 ? i / 100 : (200 - i) / 100;
                const a = angle + span * (2 * u - 1);
                const width = 6 * Math.sqrt(Math.sin(Math.PI * u)) * (0.34 + 0.66 * u);
                const point = i <= 100 ? r - width : r + width;
                ctx.lineTo(point * Math.cos(a), point * Math.sin(a));
            }
            ctx.fill();
            const x = r * Math.cos(angle), y = r * Math.sin(angle);
            const halo = ctx.createRadialGradient(x, y, 0, x, y, 88);
            for (const [stop, light] of haloStops) {
                halo.addColorStop(stop, 'rgba(255,255,255,' + light * 0.76 + ')');
            }
            ctx.save();
            ctx.fillStyle = halo;
            ctx.fillRect(x - 88, y - 88, 176, 176);
            ctx.restore();
        }
        ctx.restore();
    }

    draw(field: BlackHoleField, width: number, height: number) {
        const ctx = this.ctx;
        const { canvas } = ctx;
        ctx.resetTransform();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.scale(canvas.width / width, canvas.height / height);
        ctx.translate(width / 2 + field.x, height / 2 + field.y);
        ctx.fillStyle = ctx.strokeStyle = 'white';
        this.lensedLight(field);
        if (field.mass > 0.001) {
            ctx.globalAlpha = field.mass * 0.87;
            this.word(field, -1);
            ctx.globalAlpha = 1;
        }
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(0, 0, field.shadow - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        this.corona(field.shadow, field.glow * 0.52);
        this.word(field, 1);
        this.emblem.main(field.time, field.shadow);
        this.emblem.returningO(field);
    }
}
