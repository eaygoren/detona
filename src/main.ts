import { Application } from 'pixi.js';
import { Game } from './Game';

async function main() {
  const app = new Application();

  await app.init({
    background: '#0f0f23',
    resizeTo: window,
    antialias: true,
  });

  const container = document.getElementById('pixi-container')!;
  container.appendChild(app.canvas);
  app.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  new Game(app);
}

main();
