import { Application, Assets, Graphics } from 'pixi.js';
import { Game } from './Game';
import { sound } from '@pixi/sound';
import { Responsiveness } from './utils/Resposiveness';
import { SplashScreen } from './ui/SplashScreen';
import { MainMenu } from './ui/MainMenu';
import gsap from 'gsap';
import { GameConfig } from './config';
import { Storage } from './utils/Storage';
import { Achievement } from './utils/Achievement';
import { Toast } from './ui/Toast';

async function main() {
  await Storage.getInstance().init();
  Achievement.getInstance().init();

  sound.add('collect', 'assets/sounds/collect.mp3');
  sound.add('countdown', 'assets/sounds/countdown.mp3');
  sound.add('explosion', 'assets/sounds/explosion.mp3');
  sound.add('glitch', 'assets/sounds/glitch.mp3');
  sound.add('menu', 'assets/sounds/menu.mp3');
  sound.add('mutation', 'assets/sounds/mutation.mp3');
  sound.add('notification', 'assets/sounds/notification.mp3');
  sound.add('radar', 'assets/sounds/radar.mp3');
  sound.add('reveal', 'assets/sounds/reveal.mp3');
  sound.add('shield', 'assets/sounds/shield.mp3');
  sound.add('start', 'assets/sounds/start.mp3');
  sound.add('teleport', 'assets/sounds/teleport.mp3');
  sound.add('theme', 'assets/sounds/theme.mp3');
  sound.add('tunnel', 'assets/sounds/tunnel.mp3');
  sound.add('ui-click', 'assets/sounds/ui-click.mp3');
  sound.add('ui-close', 'assets/sounds/ui-close.mp3');
  sound.add('ui-hover', 'assets/sounds/ui-hover.mp3');
  sound.add('vision', 'assets/sounds/vision.mp3');
  sound.add('win', 'assets/sounds/win.mp3');

  const soundEnabled = Storage.getInstance().getItem('soundEnabled') !== false;
  if (soundEnabled) {
    sound.unmuteAll();
  } else {
    sound.muteAll();
  }

  await Assets.load({ alias: 'black_hope_logo_large', src: 'assets/images/black_hope_logo_large.png' });
  await Assets.load({ alias: 'black_hope_logo_small', src: 'assets/images/black_hope_logo_small.png' });
  await Assets.load({ alias: 'game_logo_large', src: 'assets/images/game_logo_large.png' });
  await Assets.load({ alias: 'game_logo_small', src: 'assets/images/game_logo_small.png' });

  const app = new Application();

  await app.init({
    background: '#0f0f23',
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  Responsiveness.getInstance(app);

  const container = document.getElementById('pixi-container')!;
  container.appendChild(app.canvas);
  app.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  new Toast(app);

  const splash = new SplashScreen(app);
  await splash.show();

  await startMenuLoop(app);
}

async function startMenuLoop(app: Application) {
  sound.play('menu', { volume: 0.25, loop: true });

  const { width, height } = GameConfig.REFERENCE_RESOLUTION;

  const menu = new MainMenu(app);
  const selectedConfig = await menu.show();

  // Fade overlay covering the transition
  const fadeOverlay = new Graphics();
  fadeOverlay.rect(-width, -height, width * 3, height * 3).fill({ color: 0x0f0f23 });
  app.stage.addChild(fadeOverlay);

  const game = new Game(app, selectedConfig);

  // Keep overlay on top, fade it out to reveal the game
  app.stage.addChild(fadeOverlay);
  gsap.to(fadeOverlay, {
    alpha: 0,
    duration: 0.5,
    ease: 'power2.out',
    onComplete: () => fadeOverlay.destroy(),
  });

  game.setOnBack(() => {
    // Fade to black, destroy game, go back to menu
    const overlay = new Graphics();
    overlay.rect(-width, -height, width * 2, height * 2).fill({ color: 0x0f0f23 });
    overlay.alpha = 0;
    app.stage.addChild(overlay);
    gsap.to(overlay, {
      alpha: 1,
      duration: 0.5,
      ease: 'power2.in',
      onComplete: () => {
        game.destroy();
        overlay.destroy();
        startMenuLoop(app);
      },
    });
  });
}

main();
