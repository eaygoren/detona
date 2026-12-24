import type { Position } from '../types/game';
import type { BoardView } from '../ui/board/BoardView';
import type { HUD } from '../ui/components/HUD';
import { element } from '../ui/dom';
import { icon, iconLabel } from '../ui/icon';
import type { AnimationManager } from './AnimationManager';
import { animateLogoDistortion } from './LogoDistortion';

export class BoardEffects {
    private distortion?: gsap.core.Timeline;

    constructor(private readonly view: BoardView, private readonly hud: HUD,
        private readonly animations: AnimationManager) {}

    setDistortion(active: boolean) {
        const logo = this.hud.logo;
        if (logo.classList.contains('distorted') === active) return;
        logo.classList.toggle('distorted', active);
        this.distortion?.kill();
        this.distortion = active ? animateLogoDistortion(this.animations) : undefined;
    }

    insight(target: Position, done: () => void) {
        const eye = element('span', 'insight-eye');
        eye.append(icon('eye'));
        const { cols, rows } = this.view.config;
        eye.style.left = `calc(${(target.x + 0.5) * 100 / cols}% - var(--eye-offset, 2px))`;
        eye.style.top = `calc(${(target.y + 0.5) * 100 / rows}% - var(--eye-offset, 2px))`;
        this.view.grid.append(eye);
        this.animations.timeline(() => {
            eye.remove();
            done();
        }).fromTo(eye, { scale: 0 }, { scale: 1, duration: 0.25, ease: 'back.out(1.7)' })
            .to(eye, { opacity: 0.4, duration: 0.2, repeat: 5, yoyo: true })
            .to(eye, { opacity: 0, scale: 0.5, duration: 0.2 });
    }

    shake(amount: number, duration: number, iterations: number, vertical = false) {
        const offset = vertical ? `translateY(${amount}px)` : `translateX(${amount}px)`;
        this.view.grid.animate([{ transform: 'none' }, { transform: offset }], {
            duration, iterations, direction: 'alternate', easing: 'ease-in-out',
        });
    }

    pulse(win = false) {
        this.view.grid.animate([{ transform: 'scale(1)' }, { transform: win ? 'scale(1.02)' : 'scale(1.005)' }],
            { duration: win ? 300 : 120, direction: 'alternate', iterations: 2, easing: 'ease-out' });
    }

    mineChange(delta: number) {
        const popup = element('span', 'mine-popup');
        iconLabel(popup, 'bomb', (delta > 0 ? '+' : '') + delta);
        popup.classList.toggle('decrease', delta < 0);
        this.hud.mineValue.querySelector('.mine-popup')?.remove();
        this.hud.mineValue.append(popup);
        popup.addEventListener('animationend', () => popup.remove(), { once: true });
    }
}
