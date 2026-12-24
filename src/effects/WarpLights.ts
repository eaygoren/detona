import { clamp, smooth, easeOut } from './WarpMotion';

const { PI, sin, cos } = Math;
type Brush = CanvasRenderingContext2D;

function glow(ctx: Brush, radius: number, color: string, alpha: number) {
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(.38, color + '85');
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.globalAlpha = alpha;
    ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
}

function arc(ctx: Brush, radius: number, start: number, angle: number, color: string, alpha: number, width: number) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, start + angle);
    ctx.stroke();
}

function spark(ctx: Brush, x: number, y: number, size: number, alpha: number, color: string) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const angle = i * PI / 4;
        const r = i % 2 ? size * .28 : size;
        const dx = x + r * cos(angle) * .76;
        const dy = y + r * sin(angle);
        if (i === 0) ctx.moveTo(dx, dy);
        else ctx.lineTo(dx, dy);
    }
    ctx.closePath();
    ctx.fill();
}

function lightGate(ctx: Brush, u: number, arrival: boolean) {
    const power = sin(PI * u);
    const pulse = arrival ? sin(PI * u ** .62) : power;
    const radius = arrival ? 6 + 21 * (1 - (1 - u) ** 2) : 21 - 16 * smooth(u);
    const peak = arrival ? (u - .24) / .24 : (u - .58) / .27;
    const beam = Math.exp(-peak * peak) * power;
    ctx.translate(0, -2);
    glow(ctx, 26, '#0cebd3', .34 * power);
    glow(ctx, 13, '#4efff6', .9 * beam);
    arc(ctx, radius, 0, 2 * PI, '#24ecd8', .28 * pulse, 3.1);
    arc(ctx, radius, 0, 2 * PI, '#82fff2', .88 * pulse, 1.05);
    for (let i = 0; i < 3; i++) {
        const angle = i * 2 * PI / 3 + (arrival ? -1 : 1) * u * 1.5;
        arc(ctx, radius + 3.2, angle, .98, '#81fcff', .88 * pulse, .68);
    }
    ctx.save();
    ctx.scale(.22, 1);
    glow(ctx, 34, '#2afceb', .92 * beam);
    glow(ctx, 23, '#c1ffff', .87 * beam);
    ctx.restore();
    ctx.fillStyle = '#cbfff8';
    ctx.globalAlpha = .88 * beam;
    ctx.fillRect(-.56, -26 * power, 1.12, 52 * power);
    spark(ctx, 0, 0, 10 * beam, beam, '#e7fffc');
    for (let i = 0; i < 13; i++) {
        const phase = clamp((u - i % 4 * .048) / .83);
        const angle = i * 2.4 + .4;
        const distance = (arrival ? 7 + easeOut(phase) * 18 : 24 - 20 * smooth(phase)) * (.83 + .18 * sin(i * 8));
        const intensity = sin(PI * phase);
        spark(ctx, cos(angle) * distance, sin(angle) * distance - 5 * phase,
            (i % 3 ? 1.6 : 3) * intensity, intensity, i % 3 ? '#4affdf' : '#ccfffc');
    }
}

function vortex(ctx: Brush, u: number, arrival: boolean, direction: number, color: string, light: string) {
    const power = sin(PI * u);
    const strength = arrival ? sin(PI * Math.sqrt(u)) : power;
    const turn = (arrival ? 1 - u : u) * 4.5;
    ctx.scale(direction, 1);
    glow(ctx, 23, color, .47 * strength);
    glow(ctx, 10, light, .67 * strength);
    const radius = arrival ? 14 + 11 * easeOut(u) : 21 - 9 * smooth(u);
    for (let i = 0; i < 3; i++) {
        const angle = turn + i * 2 * PI / 3;
        ctx.beginPath();
        for (let j = 0; j <= 28; j++) {
            const v = j / 28;
            const r = (2 + v * 16) * (arrival ? .67 + .46 * u : 1.12 - .48 * u);
            const a = angle - v * 2.57;
            ctx.lineTo(r * cos(a), r * sin(a));
        }
        ctx.strokeStyle = light;
        ctx.globalAlpha = .75 * strength;
        ctx.lineWidth = 1.42;
        ctx.stroke();
        arc(ctx, radius, angle, 1.22, light, .82 * strength, .85);
    }
    for (let i = 0; i < 10; i++) {
        const angle = i * 2.4 + turn * .84;
        const r = arrival ? 7 + (i % 4 + 14) * easeOut(u) : 23 * (1 - u) + 3;
        spark(ctx, r * cos(angle), r * sin(angle) - (arrival ? 8 * power : 0),
            (i % 3 ? 1.32 : 2.42) * power, power, '#ffe0a3');
    }
}

/** Two small, cell-local canvases stay aligned even when the camera changes zoom or orientation. */
export function warpLight(tile: HTMLElement, tunnel: boolean, arrival: boolean, direction: number) {
    const canvas = document.createElement('canvas');
    canvas.className = tunnel ? 'warp-light vortex' : 'warp-light';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = canvas.height = 320;
    // Keep these short-lived surfaces on the CPU. GPU setup can consume most
    // of the first 300 ms teleport on a cold Chromium renderer.
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const style = tunnel ? getComputedStyle(tile) : undefined;
    const color = style?.getPropertyValue('--portal').trim() || '#ff6b35';
    const light = style?.getPropertyValue('--portal-light').trim() || '#ffac49';
    if (ctx) tile.parentElement!.append(canvas);
    return {
        draw(ms: number) {
            if (!ctx) return;
            const u = tunnel ? (arrival ? (ms - 130) / 320 : ms / 216) : (arrival ? (ms - 68) / 232 : ms / 183);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (u <= 0 || u >= 1) return;
            ctx.save();
            ctx.setTransform(4, 0, 0, 4, 160, 160);
            ctx.globalCompositeOperation = 'lighter';
            ctx.lineCap = 'round';
            if (tunnel) vortex(ctx, u, arrival, direction, color, light);
            else lightGate(ctx, u, arrival);
            ctx.restore();
        },
        remove: () => canvas.remove(),
    };
}
