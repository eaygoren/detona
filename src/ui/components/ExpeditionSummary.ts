import type { IconName } from '../../config/icons';
import { difficultyNames } from '../../config/presets';
import type { ExpeditionReport } from '../../game/nomad/ExpeditionStats';
import type { GameConfig } from '../../types/game';
import type { AchievementMeta } from '../../types/player';
import { expeditionAwards } from './ExpeditionAwards';
import { element } from '../dom';
import { nomadButton as button } from './NomadPanels';
import { icon } from '../icon';

const endings = {
    win: { title: 'Expedition Complete', icon: 'trophy' },
    mine: { title: 'Expedition Failed', icon: 'skull' },
    exhausted: { title: 'Exhausted', icon: 'sleep' },
} as const;

interface Actions {
    restart(): void;
    menu(): void;
    zoom(delta: number): void;
}

function metric(label: string, value: string, symbol: IconName) {
    const item = element('div', 'report-metric');
    item.append(icon(symbol), element('span', '', label), element('strong', '', value));
    return item;
}

function section(title: string, symbol: IconName, rows: [string, number][]) {
    const group = element('section', 'report-section');
    const heading = element('h3', '', title);
    heading.prepend(icon(symbol));
    const list = element('dl');
    for (const [name, count] of rows) {
        list.append(element('dt', '', name), element('dd', '', String(count)));
    }
    group.append(heading, list);
    return group;
}

function inventory(name: string, symbol: IconName, count: number, total = 0) {
    const node = element('div');
    const value = element('strong', '', String(count));
    value.append(element('small', '', '/' + total));
    node.append(icon(symbol), value, element('span', '', name));
    return node;
}

function content(report: ExpeditionReport, config: GameConfig) {
    const { title, icon: symbol } = endings[report.result];
    const heading = element('header');
    const level = config.preset ? difficultyNames[config.preset] : 'Custom';
    const label = element('h2', '', title);
    label.id = 'expedition-title';
    heading.append(icon(symbol), label, element('p', '', `Nomad · ${level} · ${config.cols} × ${config.rows}`));

    const metrics = element('div', 'report-metrics');
    const minutes = String(Math.floor(report.seconds / 60)).padStart(2, '0');
    const seconds = String(report.seconds % 60).padStart(2, '0');
    // A single remaining cell on Nightmare must never round a loss up to 100%.
    const percent = report.result === 'win' ? 100 : Math.min(99.9, Math.round(1000 * report.revealed / report.safe) / 10);
    metrics.append(metric('Time', minutes + ':' + seconds, 'timer'), metric('Explored', percent + '%', 'compass'));

    const journey = section('Journey', 'nomad', [
        ['Steps walked', report.steps], ['Free steps', report.freeSteps], ['Tunnels used', report.tunnels],
        ['Teleports used', report.teleports], ['Stamina left', report.remaining],
    ]);
    const energy = section('Energy', 'lightning', [
        ['Spent', report.spent], ['Recovered', report.recovered], ['From Chord', report.chordEnergy],
        ['From crystals', report.crystalEnergy], ['From camps', report.campEnergy],
    ]);
    const items = element('div', 'report-items');
    items.append(inventory('Crystals', 'crystal', report.crystals, config.expedition?.crystals),
        inventory('Camps built', 'campfire', report.camps, config.expedition?.camps),
        inventory('Shields', 'shield', report.shields, config.shields),
        inventory('Magnets', 'magnet', report.magnets, config.magnets));
    return [heading, metrics, journey, energy, items];
}

/** Keep the final report available while inspecting the frozen board. */
export class ExpeditionSummary {
    private readonly dialog = element('dialog', 'expedition-summary');
    private readonly reopen = button('Summary', () => this.open(), 'show-summary');
    private waiting = true;
    private firstReview = true;

    constructor(private readonly root: HTMLElement, private readonly actions: Actions,
        private readonly signal: AbortSignal) {
        const dialog = this.dialog;
        dialog.setAttribute('aria-labelledby', 'expedition-title');
        dialog.setAttribute('aria-modal', 'true');
        window.addEventListener('keydown', event => {
            if (event.key === 'Escape' && dialog.open) {
                event.preventDefault();
                this.review();
            }
        }, { signal });
        signal.addEventListener('abort', () => {
            dialog.close();
            dialog.remove();
        }, { once: true });
    }

    get active() { return this.waiting || this.dialog.open; }

    async present(report: ExpeditionReport, config: GameConfig, bar: HTMLElement, unlocked: readonly AchievementMeta[]) {
        const { root, dialog, actions } = this;
        const ending = root.getAnimations({ subtree: true })
            .filter(a => a.effect?.getComputedTiming().iterations !== Infinity);
        await Promise.allSettled(ending.map(a => a.finished));
        if (this.signal.aborted) return;
        this.waiting = false;
        const card = element('article', 'report-card');
        card.dataset.result = report.result;
        const footer = element('footer');
        const view = button('View Board', () => this.review(), 'report-view');
        view.autofocus = true;
        footer.append(button('Play Again', actions.restart, 'report-play'), button('Menu', actions.menu), view);
        card.append(...content(report, config));
        if (unlocked.length) card.append(expeditionAwards(unlocked));
        card.append(footer);
        dialog.append(card);
        // Keep achievement notifications above the summary while the game itself is inert.
        root.after(dialog);
        root.classList.add('reviewing');
        if (report.mineIndex !== undefined) {
            root.querySelector(`.cell[data-index="${report.mineIndex}"]`)?.classList.add('fatal-mine');
        }
        this.reopen.prepend(icon('compass'));
        bar.replaceChildren(this.reopen, button('Play Again', actions.restart));
        this.open();
    }

    private open() {
        this.root.inert = true;
        this.dialog.show();
    }

    private review() {
        this.dialog.close();
        this.root.inert = false;
        if (this.firstReview) this.actions.zoom(0);
        this.firstReview = false;
        this.reopen.focus({ preventScroll: true });
    }
}
