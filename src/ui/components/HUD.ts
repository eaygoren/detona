import type { Board } from '../../game/board/Board';
import { iconLabels } from '../../config/icons';
import type { GameTimer } from '../../game/GameTimer';
import { element, logo, setCounter } from '../dom';
import { icon, iconLabel } from '../icon';
import { hudHints } from './hints';
import { ClassicPanels } from './ClassicPanels';
import { MobileControls } from './MobileControls';
import { isMobileView } from '../viewport';

export class HUD {
    readonly header = element('header', 'hud');
    readonly mines = element('span', 'mines');
    readonly mineValue = element('span', 'mine-value');
    private readonly remaining = element('span', 'counter-value');
    readonly timer = element('span', 'timer');
    readonly status = element('button', 'status');
    readonly sound = element('button', 'sound');
    readonly back = element('button', 'back');
    readonly logo = logo('game_logo_small', 'game-logo', 'Detona');
    private readonly indicators = element('div', 'indicators');
    readonly mobile?: MobileControls;
    private panels?: ClassicPanels;
    private lastSeconds = -1;
    private readonly stats = {
        shield: element('span', 'shield-count'),
        magnet: element('span', 'magnet-count'),
        distortionMine: element('span', 'distortion-count'),
        insight: element('span', 'insight-count'),
        movingMine: element('span', 'moving-count'),
        mutationZone: element('span', 'mutation-count'),
    };

    constructor(root: HTMLElement, board: Board, clock: GameTimer, signal: AbortSignal) {
        const { config } = board;
        const hints = hudHints(config.movingMines);
        for (const key of Object.keys(this.stats) as (keyof typeof this.stats)[]) {
            this.stats[key].dataset.hint = hints[key];
        }
        const stats = this.stats;
        if (board.nomad) {
            this.header.append(this.logo);
        } else {
            this.indicators.append(stats.movingMine, stats.insight, stats.magnet, stats.shield, stats.distortionMine);
            if (config.mutationZone) this.header.append(stats.mutationZone);
            const scale = 1 - config.rows * config.cols / 6250;
            this.logo.style.setProperty('--logo-width', 437 * scale + 'px');
            this.logo.style.setProperty('--logo-top', -95 - (scale - 0.6) * 300 + 'px');
            this.header.append(this.logo);
        }
        this.back.setAttribute('aria-label', 'Back to Menu');
        this.back.append(element('span', '', '←'));
        for (const [index, char] of [...' Back to Menu'].entries()) {
            const letter = element('span', 'letter', char);
            letter.style.transitionDelay = index * 25 + 'ms';
            this.back.append(letter);
        }
        this.status.setAttribute('aria-label', 'Restart game');
        this.status.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse' && !isMobileView()) this.status.classList.add('hovered');
        }, { signal });
        this.status.addEventListener('pointerleave', () => this.status.classList.remove('hovered'), { signal });
        this.sound.setAttribute('aria-label', 'Toggle sound');
        this.mineValue.append(this.remaining);
        this.mines.append(icon('bomb', iconLabels.bomb), ' ', this.mineValue);
        this.header.append(this.mines, this.status, this.timer, this.sound, this.back);
        root.append(this.header, this.indicators);
        if (!board.nomad) {
            this.mobile = new MobileControls();
            root.classList.add('classic-layout');
            const layout = () => {
                const mobile = isMobileView();
                if (this.panels && mobile === this.mobile?.active) return;
                root.classList.toggle('desktop-classic', !mobile);
                root.classList.toggle('mobile-classic', mobile);
                this.panels?.remove();
                this.panels = new ClassicPanels(root, config, mobile ? this.mobile : undefined);
                this.lastSeconds = -1;
                this.update(board);
                this.updateClock(clock);
            };
            layout();
            window.addEventListener('resize', layout, { signal });
        }
    }

    updateSound(enabled: boolean) {
        iconLabel(this.sound, enabled ? 'sound' : 'muted');
        this.sound.setAttribute('aria-pressed', String(enabled));
    }

    update(board: Board) {
        iconLabel(this.status, board.status === 'won' ? 'party' : board.status === 'lost' ? 'skull' : 'smile');
        setCounter(this.remaining, board.mineCount - board.flagCount);
        this.panels?.update(board);
    }

    updateClock(clock: GameTimer) {
        const seconds = clock.seconds;
        this.timer.classList.toggle('urgent', clock.countdown && seconds <= 10 && clock.running);
        if (this.lastSeconds === seconds && this.timer.classList.contains('countdown') === clock.countdown) return;
        this.lastSeconds = seconds;
        const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
        const remainder = String(seconds % 60).padStart(2, '0');
        iconLabel(this.timer, clock.countdown ? 'hourglass' : 'timer', `${minutes}:${remainder}`);
        this.timer.classList.toggle('countdown', clock.countdown);
    }
}
