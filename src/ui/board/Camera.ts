import gsap from 'gsap';
import type { Position } from '../../types/game';
import type { AnimationManager } from '../../effects/AnimationManager';
import type { BoardView } from './BoardView';
import type { NomadLayoutKind } from '../viewport';
import { frameBoard, nextZoom, mobileZoom, TILE_GAP } from './NomadFraming';

export class Camera {
    private zoom = 1;
    private readonly focusPoint = { x: 0, y: 0, zoom: 1 };
    private mobileChoice?: number;
    private viewportSize = 0;
    private motion?: gsap.core.Timeline;
    private facingFrom?: number;
    private reviewPoint?: Position;

    constructor(private readonly view: BoardView, private readonly animations: AnimationManager,
        private layout: NomadLayoutKind, private readonly showZoom: (zoom: number) => void) {
        view.viewport.style.setProperty('--tile-gap', TILE_GAP + 'px');
        this.measure();
        this.focus(null, false);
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
        return this.layout === 'desktop' ? 1 : mobileZoom(this.view.config.preset, started, this.mobileChoice);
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

    private face(x: number) {
        if (this.facingFrom !== undefined && x !== this.facingFrom) {
            this.view.avatar.classList.toggle('west', x < this.facingFrom);
        }
        this.facingFrom = x;
    }

    focus(position: Position | null, animate = true) {
        const { config, size, avatar } = this.view;
        const point = position ? this.view.center(position) : { x: config.cols * size / 2, y: config.rows * size / 2 };
        this.motion?.kill();
        const first = avatar.hidden;
        if (position) this.face(position.x);
        if (!position && !animate) this.zoom = this.initialZoom(false);
        if (first && position) {
            this.zoom = Math.max(this.initialZoom(true), this.zoom);
            this.showZoom(this.zoom);
        }
        avatar.hidden = !position;
        if (!animate || first) {
            Object.assign(this.focusPoint, point, { zoom: this.zoom });
            this.project();
            gsap.set(avatar, point);
            return;
        }
        this.motion = this.animations.timeline()
            .to(this.focusPoint, { ...point, zoom: this.zoom, duration: 0.2, ease: 'power2.out', onUpdate: this.project }, 0)
            .to(avatar, { ...point, duration: 0.2, ease: 'power2.out' }, 0);
    }

    changeZoom(delta: number, position: Position | null) {
        this.zoom = nextZoom(this.zoom, delta);
        if (this.reviewPoint) {
            this.inspect(this.reviewPoint, false);
            return;
        }
        if (this.layout !== 'desktop') this.mobileChoice = this.zoom;
        this.showZoom(this.zoom);
        this.focus(position);
    }

    /** Review a cell without moving the avatar or changing any gameplay state. */
    inspect(position: Position, magnify = true) {
        this.reviewPoint = position;
        if (magnify && this.zoom === 1) this.zoom = Math.max(1.6, mobileZoom(this.view.config.preset, true));
        this.showZoom(this.zoom);
        this.motion?.kill();
        this.motion = this.animations.timeline().to(this.focusPoint, {
            ...this.view.center(position), zoom: this.zoom, duration: .2, ease: 'power2.out', onUpdate: this.project,
        });
    }

    walk(path: Position[], done: () => void) {
        this.motion?.kill();
        this.focusPoint.zoom = this.zoom;
        const tl = this.animations.timeline(done);
        this.motion = tl;
        const duration = Math.max(0.04, Math.min(0.1, 0.6 / path.length));
        for (const step of path) {
            const point = this.view.center(step);
            tl.call(() => {
                this.face(step.x);
                this.view.updateFog(step);
            });
            tl.to(this.view.avatar, { ...point, duration, ease: 'none' })
                .to(this.focusPoint, { ...point, duration, ease: 'none', onUpdate: this.project }, '<');
        }
        if (path.length > 2) {
            tl.fromTo(this.view.avatar, { scaleX: 1.1, scaleY: 0.95 },
                { scaleX: 1, scaleY: 1, duration: 0.1, ease: 'back.out(1.5)', immediateRender: false });
        }
    }

    warp(position: Position, tunnel: boolean, done: () => void) {
        const { avatar } = this.view;
        const tl = this.animations.timeline(done);
        if (tunnel) tl.to(avatar, { opacity: 0, duration: 0.15, ease: 'power2.in' });
        tl.call(() => this.focus(position, !tunnel));
        tl.fromTo(avatar, { opacity: 0.2, scale: 0.3 },
            { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(1.7)', immediateRender: false });
    }
}
