import type { Position } from '../types/game';
import type { BoardView } from '../ui/board/BoardView';
import { TILE_GAP } from '../ui/board/NomadFraming';
import type { AnimationManager } from './AnimationManager';
import { TELEPORT, TUNNEL, teleportFrame, tunnelFrame } from './WarpMotion';
import { warpLight } from './WarpLights';

/** Travel is already committed by the engine. Move the camera and render the
 * destination exactly once, when the explorer is invisible between endpoints. */
export function animateWarp(view: BoardView, animations: AnimationManager, from: Position, to: Position,
    tunnel: boolean, arrive: () => void, done: () => void) {
    const { avatar, signal } = view;
    const explorer = view.explorer!;
    const { icon, reduced } = explorer;
    const { cross, duration } = tunnel ? TUNNEL : TELEPORT;
    const direction = Math.sign(to.x - from.x) || (avatar.classList.contains('west') ? -1 : 1);
    const source = view.tileAt(from);
    const target = view.tileAt(to);
    // A one- or two-step walk enters the tunnel without a landing pause.
    // Continue from the visible pose instead of snapping to the corner first.
    const entry = tunnel && !reduced.matches && avatar.classList.contains('walking')
        ? walkEntry(icon) : undefined;
    const clock = { ms: 0 };
    let arrived = false;
    explorer.rest();

    const lights = reduced.matches ? [] : [
        warpLight(source, tunnel, false, direction),
        warpLight(target, tunnel, true, direction),
    ];

    function clear() {
        for (const light of lights.splice(0)) light.remove();
        explorer.tunnelPose = undefined;
        avatar.style.removeProperty('--ring-opacity');
        for (const key of ['opacity', 'translate', 'scale', 'rotate', 'filter']) icon.style.removeProperty(key);
        if (entry) icon.style.removeProperty('transition');
    }

    function paint() {
        const { ms } = clock;
        if (!arrived && ms >= cross) {
            arrived = true;
            arrive();
        }
        if (!lights.length) return;
        const facing = avatar.classList.contains('west') ? -1 : 1;
        if (tunnel) {
            const cell = arrived ? to : from;
            const tile = arrived ? target : source;
            const anchor = { x: cell.x === view.config.cols - 1 ? 9 : 12, y: cell.y === 0 ? -9 : -13 };
            // A numbered tile places its small portal 8 px from the top and left.
            const center = tile.dataset.clue ? 8 - (view.size - TILE_GAP) / 2 : 0;
            const pose = tunnelFrame(ms, direction, anchor, { x: center, y: center }, entry);
            explorer.tunnelPose = pose;
            const room = 9 + 12 * (1 - pose.scale);
            const x = cell.x === view.config.cols - 1 ? Math.min(room, pose.x) : pose.x;
            const y = cell.y === 0 ? Math.max(-room, pose.y) : pose.y;
            icon.style.translate = `${x}px ${y}px`;
            icon.style.rotate = pose.turn + 'deg';
            icon.style.scale = `${facing * pose.scale} ${pose.scale}`;
            icon.style.opacity = String(pose.opacity);
            avatar.style.setProperty('--ring-opacity', String(pose.ring));
        } else {
            const pose = teleportFrame(ms);
            icon.style.scale = `${facing * pose.width} ${pose.height}`;
            icon.style.opacity = String(pose.opacity);
            icon.style.filter = pose.light > 0
                ? `drop-shadow(0 0 2px #57fff1) brightness(${1 + pose.light * 2.8}) saturate(${1 - pose.light * .8})`
                : '';
            avatar.style.setProperty('--ring-opacity', String(pose.opacity ** 2));
        }
        for (const light of lights) light.draw(ms);
    }

    function dispose() {
        signal.removeEventListener('abort', dispose);
        reduced.removeEventListener('change', clear);
        clear();
    }
    signal.addEventListener('abort', dispose, { once: true });
    reduced.addEventListener('change', clear);
    if (entry) {
        // The tunnel scale now includes the walk's remaining size change.
        icon.style.transition = 'none';
        paint();
    }
    animations.timeline(() => {
        dispose();
        done();
    }).to(clock, { ms: duration, duration: duration / 1000, ease: 'none', onUpdate: paint });
}

function walkEntry(icon: SVGSVGElement) {
    const style = getComputedStyle(icon);
    const width = parseFloat(style.width);
    if (width <= 24) return;
    const [x, y = 0] = style.translate.split(' ').map(parseFloat);
    return { x, y, scale: width / 24 };
}
