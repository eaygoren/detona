import { Sprite, Container, DisplacementFilter, Renderable } from 'pixi.js';
import { TextureManager } from '../rendering';
import gsap from 'gsap';

export class DistortionEffect {
    private sprite: Sprite;

    constructor(stage: Container) {
        this.sprite = Sprite.from(TextureManager.createNoiseTexture(256, 256));
        this.sprite.texture.source.addressMode = 'repeat';
        this.sprite.label = 'DistortionEffectSprite';
        this.sprite.blendMode = "add";
        this.sprite.anchor.set(0.5, 0.5);
        this.sprite.visible = false;
        stage.addChild(this.sprite);
    }

    public activate(obj: Renderable | Container) {
        this.sprite.visible = true;
        const logoFilter = new DisplacementFilter({ sprite: this.sprite, scale: 3 });
        obj.filters = [logoFilter];
        gsap.to(this.sprite, { x: '+=160', duration: 6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
        gsap.to(this.sprite, { y: '+=80', duration: 4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }

    public deactivate(obj: Renderable | Container) {
        gsap.killTweensOf(this.sprite);
        this.sprite.visible = false;
        obj.filters = [];
    }
}
