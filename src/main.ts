import { Application, Assets } from 'pixi.js';
import { Game } from './Game';
import { sound } from '@pixi/sound';

async function main() {
  sound.add('collect', 'assets/sounds/collect.mp3');
  sound.add('countdown', 'assets/sounds/countdown.mp3');
  sound.add('explosion', 'assets/sounds/explosion.mp3');
  sound.add('glitch', 'assets/sounds/glitch.mp3');
  sound.add('mutation', 'assets/sounds/mutation.mp3');
  sound.add('radar', 'assets/sounds/radar.mp3');
  sound.add('reveal', 'assets/sounds/reveal.mp3');
  sound.add('shield', 'assets/sounds/shield.mp3');
  sound.add('start', 'assets/sounds/start.mp3');
  sound.add('theme', 'assets/sounds/theme.mp3');
  sound.add('vision', 'assets/sounds/vision.mp3');
  sound.add('win', 'assets/sounds/win.mp3');

  await Assets.load({ alias: 'logo_small', src: 'assets/images/logo_small.png' });

  const app = new Application();

  await app.init({
    background: '#0f0f23',
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  const container = document.getElementById('pixi-container')!;
  container.appendChild(app.canvas);
  app.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  new Game(app);
}

main();
