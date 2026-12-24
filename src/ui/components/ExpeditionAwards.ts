import type { AchievementMeta } from '../../types/player';
import { NOMAD_ACHIEVEMENTS } from '../../config/achievements';
import { element } from '../dom';
import { icon } from '../icon';

export function expeditionAwards(items: readonly AchievementMeta[]) {
    const section = element('section', 'report-awards');
    const list = element('div', 'award-list');
    const detail = element('p', 'award-detail');
    detail.setAttribute('aria-live', 'polite');
    const ordered = [...items].sort((a, b) => Number(b.id in NOMAD_ACHIEVEMENTS) - Number(a.id in NOMAD_ACHIEVEMENTS));
    const heading = element('div', 'award-heading');
    heading.append(element('h3', '', `Achievements Unlocked (${ordered.length})`));
    const position = element('div', 'award-position');
    position.setAttribute('aria-hidden', 'true');
    const dots = ordered.map(() => element('span'));
    position.append(...dots);
    let current = 0;
    const buttons = ordered.map((item, index) => {
        const button = element('button');
        button.type = 'button';
        button.append(icon(item.icon), element('span', '', item.header));
        button.setAttribute('aria-label', `${item.header}, ${index + 1} of ${ordered.length}`);
        button.setAttribute('aria-description', item.description);
        button.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse') select(index);
        });
        button.addEventListener('focus', () => select(index));
        button.addEventListener('click', () => select(index));
        return button;
    });
    function select(index: number) {
        dots[current].classList.remove('active');
        current = index;
        dots[index].classList.add('active');
        buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
        detail.textContent = ordered[index].description;
    }
    if (buttons.length > 3) {
        for (const delta of [-1, 1]) {
            const arrow = element('button', delta < 0 ? 'award-prev' : 'award-next');
            arrow.type = 'button';
            arrow.setAttribute('aria-label', delta < 0 ? 'Previous achievement' : 'Next achievement');
            arrow.addEventListener('click', () => {
                select((current + delta + buttons.length) % buttons.length);
                buttons[current].scrollIntoView({ block: 'nearest', inline: 'center' });
            });
            if (delta < 0) heading.prepend(arrow);
            else heading.append(arrow);
        }
        // After a swipe, keep the description and indicator on a visible award.
        list.addEventListener('scrollend', () => {
            const bounds = list.getBoundingClientRect();
            const selected = buttons[current].getBoundingClientRect();
            if (selected.left >= bounds.left && selected.right <= bounds.right) return;
            const middle = bounds.left + bounds.width / 2;
            const index = buttons.findIndex(button => {
                const rect = button.getBoundingClientRect();
                return rect.left <= middle && middle <= rect.right;
            });
            if (index >= 0) select(index);
        });
    }
    list.append(...buttons);
    select(0);
    section.append(heading, list, detail);
    if (ordered.length > 1) section.append(position);
    return section;
}
