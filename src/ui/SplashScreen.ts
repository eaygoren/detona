import { Application, Container, Sprite } from 'pixi.js';
import gsap from 'gsap';
import { GameConfig } from '../config';

export class SplashScreen {
    private container: Container;

    constructor(private app: Application) {
        this.container = new Container();
        this.container.label = 'SplashScreen';
        app.stage.addChild(this.container);
    }

    public show(): Promise<void> {
        const width = GameConfig.REFERENCE_RESOLUTION.width;
        const height = GameConfig.REFERENCE_RESOLUTION.height;

        this.app.renderer.background.color = "#000000";

        const logo = Sprite.from('black_hope_logo_large');
        logo.anchor.set(0.5, 0.5);
        logo.position.set(width / 2, height / 2);
        logo.alpha = 0;
        this.container.addChild(logo);

        return new Promise((resolve) => {
            const tl = gsap.timeline({
                onComplete: () => {
                    this.app.renderer.background.color = "#0f0f23";
                    this.container.destroy({ children: true });
                    resolve();
                },
            });

            tl.to(logo, { alpha: 1, duration: 0.5, ease: 'power2.out', delay: 0.5 })
                .to(logo, { alpha: 1, duration: 2 })
                .to(logo, { alpha: 0, duration: 0.5, ease: 'power2.in' });
        });
    }
}
