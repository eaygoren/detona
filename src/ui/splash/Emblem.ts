import { ease, mix, progress, radius, type BlackHoleField } from './BlackHoleField';
import { dropEnd, dropletPose, dropStart, traceDroplet } from './Droplet';
import { interpolate, intersection, type LogoGeometry } from './LogoGeometry';

const quarterTurn = Math.PI / 4;

/** Main symbol and the smaller O share the same outline, aperture and slit. */
export class Emblem {
    constructor(private readonly ctx: CanvasRenderingContext2D, private readonly geometry: LogoGeometry) {}

    private outline(stretch: number) {
        const { ctx } = this;
        const { profile, side, tip, sweep, start } = this.geometry;
        const thickness = stretch ** 1.38;
        const extent = mix(side, tip, stretch);
        const base = intersection(sweep, profile[0].thickness * thickness, side, start);
        const theta = Math.acos(base / radius), join = Math.acos(side / radius);
        // The bases slide along the circle while the tips follow the sweep.
        function edge(sign: 1 | -1, upper: boolean) {
            const count = upper ? profile.length - 1 : 80;
            for (let i = 0; i <= count; i++) {
                const j = (sign === 1) === upper ? i : count - i;
                const u = upper ? profile[j].fraction : j / count;
                const x = mix(upper ? base : side, extent, u);
                ctx.lineTo(sign * x, interpolate(sweep, x) - (upper ? profile[j].thickness * thickness : 0));
            }
        }
        ctx.arc(0, 0, radius, Math.PI - theta, 2 * Math.PI + theta);
        edge(1, true);
        edge(1, false);
        ctx.arc(0, 0, radius, join, Math.PI - join);
        edge(-1, false);
        edge(-1, true);
    }

    private draw(body: number, stretch: number, opening: number, width: number) {
        const { ctx, geometry: { slot, pieces } } = this;
        ctx.save();
        if (body === 1 && stretch === 1 && opening === 1) {
            ctx.rotate(quarterTurn);
            ctx.translate(-389, -272);
            for (const piece of pieces) ctx.fill(piece, 'evenodd');
            ctx.restore();
            return;
        }
        if (opening > 0) {
            ctx.beginPath();
            ctx.rect(-440, -440, 880, 880);
            ctx.moveTo(slot[0].x, slot[0].top);
            for (const { x, top } of slot) ctx.lineTo(x, top);
            for (let i = slot.length - 1; i >= 0; i--) {
                const { x, top, bottom, lead } = slot[i];
                ctx.lineTo(x, mix(top, bottom, ease(opening, lead, lead + 0.77)));
            }
            ctx.closePath();
            ctx.clip('evenodd');
        }
        ctx.beginPath();
        if (stretch > 0.00001) this.outline(stretch);
        else ctx.arc(0, 0, radius, 0, 2 * Math.PI);
        ctx.closePath();
        this.fillWithPupil(body, width);
        ctx.restore();
    }

    private fillWithPupil(body: number, width: number) {
        const { ctx, geometry: { pupil } } = this;
        for (let i = 0; i < pupil.length; i++) {
            const { x, y, inverse } = pupil[i];
            const scale = mix((radius - width) * inverse, 1, body);
            if (i === 0) ctx.moveTo(x * scale, y * scale);
            else ctx.lineTo(x * scale, y * scale);
        }
        ctx.closePath();
        ctx.fill('evenodd');
    }

    main(t: number, shadow: number) {
        const { ctx } = this;
        const body = 1 - ease(t, 0.31, 1.46) + ease(t, 2.11, 3.31);
        const tips = 1 - ease(t, 0.13, 1.05) + ease(t, 2.77, 3.86);
        const slit = 1 - progress(t, 0.17, 0.97) + progress(t, 2.87, 3.84);
        ctx.save();
        ctx.rotate(-quarterTurn - 0.32 * ease(t, 0.32, 1.57) + 0.32 * ease(t, 2.12, 3.86));
        ctx.scale(shadow / radius, shadow / radius);
        this.draw(body, tips, slit, 4.5);
        ctx.restore();
    }

    returningO(field: BlackHoleField) {
        const { time } = field;
        if (time <= dropStart) return;
        const { ctx } = this;
        const pose = dropletPose(field);
        const aperture = ease(time, 2.99, 3.59);
        ctx.save();
        ctx.rotate(pose.angle);
        if (time < dropEnd) {
            ctx.beginPath();
            traceDroplet(ctx, field, pose);
        }
        ctx.translate(pose.distance, 0);
        ctx.scale(pose.scaleX, pose.scaleY);
        ctx.rotate(-pose.angle - quarterTurn);
        if (time < dropEnd) this.fillWithPupil(aperture, radius);
        else this.draw(aperture, ease(time, 3.34, 3.93), progress(time, 3.39, 3.97), radius);
        ctx.restore();
    }
}
