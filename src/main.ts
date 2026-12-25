import { ScreenManager } from './app/ScreenManager';
import { Services } from './app/Services';
import { mountToasts } from './ui/components/Toast';
import { mainMenu } from './ui/screens/MainMenu';
import { gameScreen } from './ui/screens/GameScreen';
import { splashScreen } from './ui/splash/SplashScreen';
import './styles/main.css';

async function main() {
    if (import.meta.env.DEV && window.parent === window && !new URLSearchParams(location.search).has('play')) {
        const { mountDevPreview } = await import('./dev/DevPreview');
        mountDevPreview();
        delete document.documentElement.dataset.boot;
        return;
    }

    const app = document.querySelector<HTMLElement>('#app')!;
    const screens = new ScreenManager(document.querySelector<HTMLElement>('#screen')!);
    const services = new Services();
    await services.init();
    const setEffects = (enabled: boolean) => {
        document.documentElement.toggleAttribute('data-effects-off', !enabled);
    };
    setEffects(services.storage.getItem('effectsEnabled'));
    services.events.on('effectsChanged', setEffects);
    mountToasts(document.querySelector<HTMLElement>('#notifications')!, services);

    function resize() {
        const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1200);
        app.style.setProperty('--scale', String(scale));
    }
    window.addEventListener('resize', resize);
    resize();

    function menu(intro = false) {
        screens.show(mainMenu(services, config => screens.show(gameScreen(services, config, menu)), intro));
    }

    screens.show(splashScreen(() => {
        delete document.documentElement.dataset.boot;
        menu(true);
    }));
}

void main();
