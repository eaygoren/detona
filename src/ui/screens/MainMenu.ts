import type { Services } from '../../app/Services';
import type { Screen } from '../../app/ScreenManager';
import type { GameConfig } from '../../types/game';
import { quit } from '../../services/PlatformService';
import { button, detonaLogo, element } from '../dom';
import { credits } from '../menus/Content';
import { createGuidePage } from '../menus/guide/HowToPlay';
import { createAchievementsPage } from '../menus/Achievements';
import { difficultySelect } from '../menus/Play';
import { modeSelect } from '../menus/modes/ModeSelect';
import { settings } from '../menus/Settings';
import { fadeIn, fadeOut, menuDurations } from '../menus/transitions';
import { confirmation } from '../components/Confirm';
import { isMobileView } from '../viewport';
import { effectsOff } from '../motion';
import { mountMenuRoute } from '../menus/MenuRoute';
import { homeButton } from '../menus/HomeButton';

type Page = 'main' | 'mode' | 'classic' | 'nomad' | 'guide' | 'achievements' | 'settings' | 'credits';

export function mainMenu(services: Services, play: (config: GameConfig) => void, intro = false): Screen {
    return (root, scope) => {
        const { audio, storage } = services;
        function updateLayout() {
            root.classList.toggle('mobile-menu', isMobileView());
        }
        updateLayout();
        const route = mountMenuRoute(services, scope);
        window.addEventListener('resize', updateLayout, { signal: scope.signal });
        scope.onDispose(() => root.classList.remove('mobile-menu'));

        audio.music('menu');
        let page: Page = 'main';
        let active = home();
        let leaving: { page: Page; node: HTMLElement; fade: Animation } | undefined;
        let modal: HTMLElement | null = null;
        const guide = createGuidePage(scope.signal);
        const pages = {
            guide: guide.open,
            achievements: createAchievementsPage(services.achievements, scope.signal),
            settings: () => settings(services, () => confirm(true)),
            credits,
        };

        function start(config: GameConfig) {
            if (root.inert) return;
            if (effectsOff()) {
                play(config);
                return;
            }
            root.inert = true;
            route.classList.add('leaving');
            const fade = root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in' });
            fade.onfinish = () => {
                root.inert = false;
                if (!scope.signal.aborted) play(config);
            };
        }

        function home() {
            const main = element('section', 'main-menu');
            const choices = element('nav', 'choices');
            choices.append(
                homeButton('start', 'Start Game', () => show('mode')),
                homeButton('guide', 'How to Play', () => show('guide')),
                homeButton('achievements', 'Achievements', () => show('achievements')),
                homeButton('settings', 'Settings', () => show('settings')),
                homeButton('credits', 'Credits', () => show('credits')),
            );
            main.append(detonaLogo('main-logo'), choices,
                element('span', 'version', 'Version ' + __APP_VERSION__));
            return main;
        }

        function submenu(next: Exclude<Page, 'main'>) {
            if (next === 'mode') return modeSelect(nomad => show(nomad ? 'nomad' : 'classic'), back);
            if (next === 'classic' || next === 'nomad') return difficultySelect(next === 'nomad', start, back);
            const overlay = element('div', 'menu-overlay');
            overlay.append(pages[next](), button('Back', back, 'return'));
            return overlay;
        }

        function show(next: Page) {
            if (next === page || modal || root.inert) return;
            if (page === 'guide') guide.closeExample();
            const duration = next === 'main' ? menuDurations.back
                : page === 'main' ? menuDurations.enter : menuDurations.submenu;
            // A quick Back can return to the page that is still fading out.
            let incoming: HTMLElement | undefined;
            let opacity = 0;
            if (leaving) {
                if (leaving.page === next) {
                    incoming = leaving.node;
                    opacity = Number(getComputedStyle(incoming).opacity);
                    incoming.inert = false;
                    incoming.classList.remove('menu-intro');
                } else {
                    leaving.node.remove();
                }
                leaving.fade.onfinish = null;
                leaving.fade.cancel();
            }
            const fade = fadeOut(active, duration, () => { leaving = undefined; });
            leaving = fade ? { page, node: active, fade } : undefined;
            active = incoming ?? (next === 'main' ? home() : submenu(next));
            page = next;
            route.classList.toggle('dense', page === 'guide' || page === 'achievements');
            root.append(active);
            fadeIn(active, duration, opacity);
        }

        function closeModal() {
            if (!modal || modal.inert) return;
            audio.play('ui-close');
            fadeOut(modal, menuDurations.dialog, () => {
                modal = null;
                active.inert = false;
            });
        }

        function confirm(deleting: boolean) {
            active.inert = true;
            modal = confirmation(
                deleting ? 'Delete User Data?' : 'Quit Game?',
                deleting ? 'This permanently deletes your local player data\nsuch as achievements, stats, and settings.'
                    : 'Are you sure you want to exit?',
                async () => {
                    if (deleting) {
                        await storage.resetUserData();
                        active.firstElementChild?.replaceWith(pages.settings());
                    } else {
                        await storage.flush();
                        await quit();
                    }
                },
                closeModal,
            );
            root.append(modal);
            fadeIn(modal, menuDurations.dialog);
            modal.querySelectorAll('button')[1].focus({ preventScroll: true });
        }

        function back() {
            if (root.inert) return;
            if (modal) {
                if (!modal.querySelector('section')?.inert) closeModal();
                return;
            }
            audio.play('ui-close');
            if (page === 'main') confirm(false);
            else show(page === 'classic' || page === 'nomad' ? 'mode' : 'main');
        }

        root.append(active);
        fadeIn(route, intro ? 500 : menuDurations.enter);
        scope.onDispose(services.events.on('effectsChanged', enabled => {
            if (enabled) return;
            active.getAnimations().forEach(animation => animation.cancel());
            leaving?.fade.finish();
            route.getAnimations().forEach(animation => animation.cancel());
        }));
        if (intro) active.classList.add('menu-intro');
        else fadeIn(active, menuDurations.enter);
        window.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || event.repeat) return;
            if (page === 'guide' && guide.closeExample()) event.preventDefault();
            else back();
        }, { signal: scope.signal });
        root.addEventListener('pointerover', event => {
            const target = (event.target as HTMLElement).closest('button');
            if (target && !target.closest('[data-silent]') && !target.contains(event.relatedTarget as Node | null)) {
                audio.play('ui-hover');
            }
        }, { signal: scope.signal });
        root.addEventListener('click', event => {
            const target = (event.target as HTMLElement).closest('button');
            if (target && !target.closest('[data-silent]')) audio.play('ui-click');
        }, { signal: scope.signal, capture: true });
    };
}
