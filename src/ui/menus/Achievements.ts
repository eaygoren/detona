import { ACHIEVEMENTS, NOMAD_ACHIEVEMENTS } from '../../config/achievements';
import { devModeEnabled, onDevModeChange } from '../../dev/devMode';
import type { AchievementService } from '../../services/AchievementService';
import { element } from '../dom';
import { icon } from '../icon';
import { bindTabKeys } from './tabs';

const all = Object.values(ACHIEVEMENTS);
const groups = [
    { label: 'All', items: all },
    { label: 'General', items: all.filter(item => !(item.id in NOMAD_ACHIEVEMENTS)) },
    { label: 'Nomad', items: Object.values(NOMAD_ACHIEVEMENTS) },
];

export function createAchievementsPage(service: AchievementService, signal: AbortSignal) {
    const section = element('section', 'achievements');
    const summary = element('p', 'summary');
    summary.setAttribute('aria-live', 'polite');
    const progress = element('progress', 'achievement-progress');
    progress.setAttribute('aria-label', 'Achievements unlocked');
    const list = element('div', 'achievement-tabs');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', 'Achievements');
    const cards = element('div', 'achievement-grid');
    cards.id = 'achievement-panel';
    cards.tabIndex = 0;
    cards.setAttribute('role', 'tabpanel');
    const tabs = groups.map(({ label }, index) => {
        const tab = element('button', '', label);
        tab.id = 'achievement-' + label.toLowerCase();
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', cards.id);
        tab.addEventListener('click', () => select(index));
        return tab;
    });

    let active = 0;
    function select(index: number) {
        active = index;
        tabs.forEach((tab, i) => {
            tab.setAttribute('aria-selected', String(i === index));
            tab.tabIndex = i === index ? 0 : -1;
        });
        cards.setAttribute('aria-labelledby', tabs[index].id);
        renderCards();
        cards.scrollTop = 0;
    }

    function renderCards() {
        const { items } = groups[active];
        const preview = import.meta.env.DEV && devModeEnabled();
        progress.max = items.length;
        progress.value = items.filter(item => service.isUnlocked(item.id)).length;
        summary.textContent = `${progress.value} / ${items.length} unlocked`;
        cards.replaceChildren(...items.map(item => {
            const unlocked = service.isUnlocked(item.id);
            const visible = unlocked || preview;
            const card = element('article', unlocked ? 'card unlocked' : 'card');
            if (preview && !unlocked) card.classList.add('preview');
            card.append(icon(item.icon), element('h2', '', visible ? item.header : '???'),
                element('p', '', visible ? item.description : 'Locked — keep playing to discover'));
            return card;
        }));
    }

    if (import.meta.env.DEV) {
        onDevModeChange(() => {
            if (section.isConnected) renderCards();
        }, signal);
    }
    list.append(...tabs);
    bindTabKeys(list, tabs, select);
    section.append(element('h1', '', 'Achievements'), summary, progress, list, cards);
    return () => {
        select(0);
        return section;
    };
}
