import { Application, Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { sound } from '@pixi/sound';
import { Broadcast } from '../utils/Broadcast';
import { defaultTextStyle, EVENTS } from '../shared/constants';
import { GameConfig } from '../config';
import type { AchievementMeta } from '../shared/interfaces';

interface ToastPayload {
    id: string;
    title: string;
    header: string;
    description: string;
    icon: string;
    accentColor?: number;
}

const TOAST_WIDTH = 360;
const MARGIN = 20;
const STACK_GAP = 10;
const PADDING_X = 14;
const PADDING_Y = 12;
const ICON_AREA = 75;
const TEXT_LEFT = 75;
const DESC_WRAP_WIDTH = 300
;

export class Toast {
    private app: Application;
    private layer: Container;
    private active: Container[] = [];

    constructor(app: Application) {
        this.app = app;
        this.layer = this.createLayer();

        Broadcast.getInstance().on(EVENTS.ACHIEVEMENT_UNLOCKED, (meta: AchievementMeta) => {
            this.show({
                id: meta.id,
                title: 'Achievement Unlocked!',
                header: meta.header,
                description: meta.description,
                icon: meta.icon,
                accentColor: 0xf6c54a,
            });
        });

        Broadcast.getInstance().on(EVENTS.USER_DATA_DELETED, () => {
            this.show({
                id: 'user-data-deleted',
                title: 'Profile Reset',
                header: 'User Data Deleted',
                description: 'Achievements, stats, and settings were reset.',
                icon: '🗑️',
                accentColor: 0xe53e3e,
            });
        });
    }

    private createLayer(): Container {
        const layer = new Container();
        layer.label = 'ToastLayer';
        // Always on top
        layer.zIndex = 9999;
        this.app.stage.sortableChildren = true;
        this.app.stage.addChild(layer);
        return layer;
    }

    private ensureLayer(): void {
        // Layer was destroyed (e.g., by Game.destroy()) or removed from stage — recreate.
        if (this.layer.destroyed || this.layer.parent !== this.app.stage) {
            this.active.forEach(c => {
                const state = (c as any).tweenState;
                if (state) gsap.killTweensOf(state);
                gsap.killTweensOf(c);
                if (!c.destroyed) c.destroy({ children: true });
            });
            this.active = [];
            this.layer = this.createLayer();
        }
    }

    private show(payload: ToastPayload): void {
        this.ensureLayer();
        sound.play('notification', { volume: 0.5 });
        const { width } = GameConfig.REFERENCE_RESOLUTION;
        const { card, height } = this.buildCard(payload);
        (card as any).cardHeight = height;

        const targetX = width - TOAST_WIDTH - MARGIN;
        const targetY = this.computeStackY(this.active.length);

        const state = { x: width + 20, y: targetY, alpha: 0 };
        card.position.set(state.x, state.y);
        card.alpha = 0;
        this.layer.addChild(card);
        this.active.push(card);
        (card as any).tweenState = state;

        const apply = () => {
            if (card.destroyed) {
                gsap.killTweensOf(state);
                return;
            }
            card.x = state.x;
            card.y = state.y;
            card.alpha = state.alpha;
        };

        const tl = gsap.timeline();
        tl.to(state, { x: targetX, alpha: 1, duration: 0.5, ease: 'power3.out', onUpdate: apply });
        tl.to({}, { duration: 3 });
        tl.to(state, {
            x: width + 20,
            alpha: 0,
            duration: 0.5,
            ease: 'power3.in',
            onUpdate: apply,
            onComplete: () => this.dispose(card),
        });
    }

    private computeStackY(index: number): number {
        let y = MARGIN;
        for (let i = 0; i < index; i++) {
            y += ((this.active[i] as any).cardHeight ?? 0) + STACK_GAP;
        }
        return y;
    }

    private dispose(card: Container): void {
        const idx = this.active.indexOf(card);
        if (idx >= 0) this.active.splice(idx, 1);
        gsap.killTweensOf((card as any).tweenState);
        if (!card.destroyed) card.destroy({ children: true });
        // Reflow remaining toasts upward
        this.active.forEach((c, i) => {
            const y = this.computeStackY(i);
            const state = (c as any).tweenState;
            if (!state) return;
            gsap.to(state, {
                y,
                duration: 0.25,
                ease: 'power2.out',
                onUpdate: () => {
                    if (c.destroyed) {
                        gsap.killTweensOf(state);
                        return;
                    }
                    c.y = state.y;
                },
            });
        });
    }

    private buildCard(payload: ToastPayload): { card: Container; height: number } {
        const card = new Container();
        card.label = `Toast:${payload.id}`;

        const titleTextStyle = defaultTextStyle.clone();
        titleTextStyle.fontSize = 16;
        titleTextStyle.fill = payload.accentColor ?? "#f6c54a";
        titleTextStyle.fontWeight = 'bold';
        const title = new Text({
            text: payload.title,
            style: titleTextStyle,
        });

        const nameTextStyle = defaultTextStyle.clone();
        nameTextStyle.fontSize = 20;
        nameTextStyle.fill = "#ffffff";
        nameTextStyle.fontWeight = 'bold';
        const name = new Text({
            text: payload.header,
            style: nameTextStyle,
        });

        const descTextStyle = defaultTextStyle.clone();
        descTextStyle.fontSize = 17;
        descTextStyle.fill = "#aaaaaa";
        descTextStyle.wordWrap = true;
        descTextStyle.wordWrapWidth = DESC_WRAP_WIDTH;
        descTextStyle.align = 'left';
        const desc = new Text({
            text: payload.description,
            style: descTextStyle
        });
        desc.anchor.set(0, 0.5);

        const titleY = PADDING_Y;
        const nameY = titleY + title.height + 6;
        const descY = nameY + name.height + 6;
        const textBottom = descY + desc.height;
        const height = Math.max(ICON_AREA + PADDING_Y, textBottom + PADDING_Y);

        const bg = new Graphics();
        bg.roundRect(0, 0, TOAST_WIDTH, height, 10)
            .fill({ color: 0x1a202c, alpha: 0.96 })
            .stroke({ width: 2, color: payload.accentColor ?? 0xf6c54a });
        card.addChild(bg);

        const iconTextStyle = defaultTextStyle.clone();
        iconTextStyle.fontSize = 45;
        const icon = new Text({
            text: payload.icon,
            style: iconTextStyle
        });
        icon.anchor.set(0.5, 0.5);
        icon.position.set(35, height / 2);
        card.addChild(icon);

        title.position.set(TEXT_LEFT, titleY - 2);
        card.addChild(title);

        name.position.set(TEXT_LEFT, nameY);
        card.addChild(name);

        desc.position.set(TEXT_LEFT, descY + 18);
        card.addChild(desc);

        // PADDING_X kept for future use (e.g., right-edge accent)
        void PADDING_X;

        return { card, height };
    }
}
