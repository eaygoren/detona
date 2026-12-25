import gsap from 'gsap';
import type { Cell, Position } from '../../types/game';
import type { AnimationManager } from '../../effects/AnimationManager';
import { animateWarp } from '../../effects/NomadWarp';
import type { BoardView } from './BoardView';
import { placeAvatar } from './NomadOverlay';
import type { NomadLayoutKind } from '../viewport';
import { desktopZoom, frameBoard, mobileZoom, nextZoom, TILE_GAP } from './NomadFraming';

export class Camera {
    private zoom = 1;
    private readonly focusPoint = { x: 0, y: 0, zoom: 1 };
    private desktopChoice?: number;
    private mobileChoice?: number;
    private viewportSize = 0;
    private motion?: gsap.core.Timeline;
    private tracked?: Position;
    private reviewPoint?: Position;

    constructor(private readonly view: BoardView, private readonly animations: AnimationManager,
        private layout: NomadLayoutKind, private readonly showZoom: (zoom: number) => void) {
        view.viewport.style.setProperty('--tile-gap', TILE_GAP + 'px');
        this.measure();
        this.focus(null, 'snap');
    }

    resize(layout: NomadLayoutKind) {
        const switchedDevice = (layout === 'desktop') !== (this.layout === 'desktop');
        this.layout = layout;
        this.measure();
        if (switchedDevice && !this.reviewPoint) {
            // Stop only the zoom tween. Walking must still run its completion callback.
            this.motion?.killTweensOf(this.focusPoint, 'zoom');
            this.zoom = this.initialZoom(!this.view.avatar.hidden);
            this.focusPoint.zoom = this.zoom;
        }
        this.showZoom(this.zoom);
        this.project();
    }

    private initialZoom(started: boolean) {
        const { preset } = this.view.config;
        return this.layout === 'desktop' ? desktopZoom(preset, started, this.desktopChoice)
            : mobileZoom(preset, started, this.mobileChoice);
    }

    private measure() {
        this.viewportSize = parseFloat(getComputedStyle(this.view.viewport).width);
    }

    private readonly project = () => {
        const { camera, minimap, config, size } = this.view;
        const { zoom } = this.focusPoint;
        const frame = frameBoard(this.focusPoint, size * config.cols, this.viewportSize, zoom);
        camera.style.transform = `translate(${frame.x}px, ${frame.y}px) scale(${frame.scale})`;
        minimap!.setFrame(frame.left, frame.top, zoom);
    };

    private face(position: Position) {
        if (this.tracked && position.x !== this.tracked.x) {
            this.view.avatar.classList.toggle('west', position.x < this.tracked.x);
        }
        this.tracked = position;
    }

    focus(position: Position | null, mode: 'follow' | 'pan' | 'snap' = 'follow') {
        // Flags, Chord and Insight keep the explorer in place, even during a previous hop.
        if (mode === 'follow' && position && this.tracked?.x === position.x && this.tracked.y === position.y) return;
        const { config, size, avatar } = this.view;
        const point = position ? this.view.center(position) : { x: config.cols * size / 2, y: config.rows * size / 2 };
        this.motion?.kill();
        const first = avatar.hidden;
        const animate = this.view.effectsEnabled && mode !== 'snap';
        if (position) this.face(position);
        if (!position && mode === 'snap') this.zoom = this.initialZoom(false);
        if (first && position) {
            this.zoom = this.initialZoom(true);
            this.showZoom(this.zoom);
        }
        avatar.hidden = !position;
        if (!animate || first) {
            Object.assign(this.focusPoint, point);
            gsap.set(avatar, point);
            // Anchor the marker immediately. NomadAvatar handles the landing inside it.
            if (animate && position && this.layout === 'desktop' && this.zoom !== this.focusPoint.zoom &&
                !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                this.motion = this.animations.timeline().to(this.focusPoint, {
                    zoom: this.zoom, duration: 0.45, ease: 'power2.out', onUpdate: this.project,
                });
            } else {
                this.focusPoint.zoom = this.zoom;
            }
            this.project();
            return;
        }
        const duration = 0.2;
        const ease = mode === 'follow' ? 'none' : 'power2.out';
        if (mode === 'follow') this.view.explorer!.play('reveal', duration);
        this.motion = this.animations.timeline()
            .to(this.focusPoint, { ...point, zoom: this.zoom, duration, ease, onUpdate: this.project }, 0)
            .to(avatar, { ...point, duration, ease }, 0);
    }

    changeZoom(delta: number, position: Position | null) {
        this.zoom = nextZoom(this.zoom, delta);
        if (this.reviewPoint) {
            this.inspect(this.reviewPoint, false);
            return;
        }
        if (this.layout === 'desktop') this.desktopChoice = this.zoom;
        else this.mobileChoice = this.zoom;
        this.showZoom(this.zoom);
        this.focus(position, 'pan');
    }

    /** Review a cell without moving the avatar or changing any gameplay state. */
    inspect(position: Position, magnify = true) {
        this.reviewPoint = position;
        if (magnify && this.zoom === 1) this.zoom = Math.max(1.6, mobileZoom(this.view.config.preset, true));
        this.showZoom(this.zoom);
        this.motion?.kill();
        if (!this.view.effectsEnabled) {
            Object.assign(this.focusPoint, this.view.center(position), { zoom: this.zoom });
            this.project();
            return;
        }
        this.motion = this.animations.timeline().to(this.focusPoint, {
            ...this.view.center(position), zoom: this.zoom, duration: .2, ease: 'power2.out', onUpdate: this.project,
        });
    }

    walk(path: Position[], destination: Cell, done: () => void, visit?: (step: Position) => void) {
        if (!this.view.effectsEnabled) {
            // The engine already applied every pickup. Render only the arrival, including a possible tunnel.
            for (const step of path) this.face(step);
            this.focus(path[path.length - 1], 'snap');
            done();
            return;
        }
        this.motion?.kill();
        this.focusPoint.zoom = this.zoom;
        const tl = this.animations.timeline();
        this.motion = tl;
        const duration = Math.max(0.04, Math.min(0.1, 0.6 / path.length));
        const { avatar, config, explorer } = this.view;
        const last = path[path.length - 1];
        explorer!.play('walk', duration * path.length);
        placeAvatar(avatar, path[0], config.cols);
        for (const step of path) {
            const point = this.view.center(step);
            tl.call(() => {
                this.face(step);
                if (step !== path[0]) placeAvatar(avatar, step, config.cols);
                this.view.updateFog(step);
            });
            tl.to(avatar, { ...point, duration, ease: 'none' })
                .to(this.focusPoint, { ...point, duration, ease: 'none', onUpdate: this.project }, '<');
            if (visit && step !== last) tl.call(() => visit(step));
        }
        tl.call(() => placeAvatar(avatar, last, config.cols, destination));
        // Keep the existing landing time on longer walks while the body settles inside the ring.
        tl.call(done, [], path.length > 2 ? '+=0.1' : '>');
    }

    warp(position: Position, tunnel: boolean, arrive: () => void, done: () => void) {
        if (!this.view.effectsEnabled) {
            this.focus(position, 'snap');
            arrive();
            done();
            return;
        }
        const from = this.tracked!;
        this.focus(from, 'snap');
        animateWarp(this.view, this.animations, from, position, tunnel, () => {
            this.focus(position, 'snap');
            arrive();
        }, done);
    }
}
