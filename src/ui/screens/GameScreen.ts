import type { Screen } from '../../app/ScreenManager';
import type { Services } from '../../app/Services';
import { GameController } from '../../app/GameController';
import { Scope } from '../../core/Scope';
import type { GameConfig } from '../../types/game';
import { element } from '../dom';
import { effectsOff } from '../motion';

export function gameScreen(services: Services, config: GameConfig, back: () => void): Screen {
    return (root, screen) => {
        let round: Scope;
        let leaving = false;

        function mount(first = false) {
            round?.dispose();
            round = new Scope();
            const scene = element('section', 'game-screen ' + (config.mode ?? 'classic'));
            scene.classList.add(first ? 'enter' : 'restarted');
            root.replaceChildren(scene);
            new GameController(scene, config, services, round, () => mount(), leave);
        }

        function leave() {
            if (leaving) return;
            leaving = true;
            round.dispose();
            services.audio.music();
            if (effectsOff()) {
                back();
                return;
            }
            const fade = root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-in' });
            fade.onfinish = () => {
                if (!screen.signal.aborted) back();
            };
        }

        screen.onDispose(() => round.dispose());
        mount(true);
    };
}
