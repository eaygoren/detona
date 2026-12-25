import { element } from '../dom';
import { icon } from '../icon';
import type { IconName } from '../../config/icons';
import type { Services } from '../../app/Services';
import type { AchievementMeta } from '../../types/player';
import { NOMAD_ACHIEVEMENTS } from '../../config/achievements';
import { isMobileView } from '../viewport';
import { effectsOff } from '../motion';

export function mountToasts(layer: HTMLElement, { audio, events }: Services) {
    function show(title: string, name: IconName, header: string, description: string, danger = false) {
        const toast = element('article', danger ? 'toast reset' : 'toast');
        toast.append(icon(name), element('strong', '', title), element('h2', '', header),
            element('p', '', description));
        audio.play('notification');
        layer.append(toast);
        // Static notices have no animationend. They must also expire if the user toggles mid-toast.
        if (effectsOff()) window.setTimeout(() => toast.remove(), 4000);
        else {
            toast.addEventListener('animationend', () => toast.remove(), { once: true });
            toast.addEventListener('animationcancel', () => toast.remove(), { once: true });
        }
    }

    // A single winning action can unlock both general and expedition awards.
    // The summary lists every unlock, so avoid stacking notifications over it.
    const pending: AchievementMeta[] = [];
    let expeditionEnded = false;
    events.on('gameStarted', () => { expeditionEnded = false; });
    events.on('expeditionFinished', () => {
        expeditionEnded = true;
        // The mobile report takes over from any still-visible in-game notifications.
        if (isMobileView()) layer.querySelectorAll('.toast:not(.reset)').forEach(toast => toast.remove());
    });
    events.on('achievementUnlocked', item => {
        pending.push(item);
        if (pending.length > 1) return;
        queueMicrotask(() => {
            const awards = pending.splice(0);
            if (expeditionEnded && isMobileView()) {
                audio.play('notification');
                return;
            }
            const nomad = awards.find(award => award.id in NOMAD_ACHIEVEMENTS);
            if (nomad && awards.length > 1) {
                show(`${awards.length} Achievements Unlocked!`, nomad.icon, nomad.header,
                    awards.filter(award => award !== nomad).map(award => award.header).join(' · '));
                return;
            }
            for (const award of awards) show('Achievement Unlocked!', award.icon, award.header, award.description);
        });
    });
    events.on('userDataDeleted', () => show('Profile Reset', 'trash', 'User Data Deleted',
        'Achievements, stats, and settings were reset.', true));
}
