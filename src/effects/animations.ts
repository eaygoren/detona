import { Container, Renderable } from 'pixi.js';
import gsap from 'gsap';
import { sound } from '@pixi/sound';
import type { HUD } from '../ui/HUD';
import type { DistortionEffect } from './distortion';

export class AnimationManager {
    private static _renderableObjects: Set<Renderable | Container> = new Set();
    private static _origProps: Map<Renderable | Container, { x?: number; y?: number; scaleX?: number; scaleY?: number }> = new Map();

    public static playResult(
        result: string,
        gridContainer: Container,
        hud: HUD,
        distortion: DistortionEffect,
        countdownState: { active: boolean; paused: boolean; remaining: number; lastTick: number },
        addCountdownTime: (s: number) => void,
        wasConfused: boolean,
        updateView: () => void,
    ) {
        if (result === 'mine') {
            hud.statusText.text = '💀';
            updateView();
            if (countdownState.active) sound.stop('countdown');
            sound.play('explosion', { volume: 0.5 });
            AnimationManager.shake(gridContainer, 6, 0.04, 7);
            AnimationManager.stop(hud.timerText);
        } else if (result === 'distortion') {
            if (!countdownState.active) {
                countdownState.active = true;
                countdownState.remaining = 30;
                countdownState.lastTick = Date.now();
                sound.play('countdown', { volume: 0.05, loop: true, speed: 0.335 });
                sound.pause('theme');
                distortion.activate(hud.gameLogo);
            } else {
                addCountdownTime(-5);
            }
            updateView();
            sound.play('glitch', { volume: 0.5 });
            AnimationManager.verticalShake(gridContainer, 3, 0.06, 3);
        } else if (result === 'win') {
            sound.stop('countdown');
            sound.resume('theme');
            hud.statusText.text = '🎉';
            distortion.deactivate(hud.gameLogo);
            updateView();
            sound.play('win', { volume: 0.5 });
            gsap.fromTo(
                gridContainer.scale,
                { x: 1, y: 1 },
                { x: 1.02, y: 1.02, duration: 0.3, repeat: 1, yoyo: true, ease: 'power2.out' },
            );
        } else if (result === 'shield') {
            if (countdownState.active) addCountdownTime(15);
            updateView();
            sound.play('collect', { volume: 0.5 });
            AnimationManager.pulse(gridContainer, 1.005);
        } else if (result === 'shielded') {
            updateView();
            sound.play('shield', { volume: 0.5 });
            AnimationManager.shake(gridContainer, 4, 0.05, 5);
        } else if (result === 'magnet') {
            if (countdownState.active) countdownState.paused = true;
            updateView();
            sound.play('collect', { volume: 0.5 });
            AnimationManager.pulse(gridContainer, 1.005);
        } else if (result === 'magnetPulse') {
            updateView();
            sound.play('radar', { volume: 0.5, speed: 1.5 });
            AnimationManager.shake(gridContainer, 3, 0.04, 3);
        } else if (result === 'safe') {
            sound.play('reveal', { volume: 0.5 });
            if (countdownState.active) addCountdownTime(wasConfused ? 5 : 3);
            updateView();
        } else {
            updateView();
        }
    }

    public static shake(obj: Renderable | Container, amount: number, duration: number, repeat: number) {
        AnimationManager._renderableObjects.add(obj);
        if (!AnimationManager._origProps.has(obj)) {
            AnimationManager._origProps.set(obj, { x: obj.x });
        }

        const origX = obj.x;
        gsap.to(obj, {
            x: origX + amount,
            duration,
            repeat,
            yoyo: true,
            ease: 'power1.inOut',
            onComplete: () => {
                obj.x = origX;
                const origProps = AnimationManager._origProps.get(obj);
                if (origProps) {
                    obj.position.y = origProps.y ?? obj.position.y;
                }

                AnimationManager._renderableObjects.delete(obj);
                AnimationManager._origProps.delete(obj);
            }
        });
    }

    public static verticalShake(obj: Renderable | Container, amount: number, duration: number, repeat: number) {
        AnimationManager._renderableObjects.add(obj);
        if (!AnimationManager._origProps.has(obj)) {
            AnimationManager._origProps.set(obj, { y: obj.y });
        }

        const origY = obj.y;
        gsap.to(obj, {
            y: origY + amount,
            duration,
            repeat,
            yoyo: true,
            ease: 'power1.inOut',
            onComplete: () => {
                obj.y = origY;
                const origProps = AnimationManager._origProps.get(obj);
                if (origProps) {
                    obj.position.y = origProps.y ?? obj.position.y;
                }

                AnimationManager._renderableObjects.delete(obj);
                AnimationManager._origProps.delete(obj);
            }
        });
    }

    public static pulse(obj: Renderable | Container, factor: number) {
        AnimationManager._renderableObjects.add(obj);
        if (!AnimationManager._origProps.has(obj)) {
            AnimationManager._origProps.set(obj, { scaleX: obj.scale.x, scaleY: obj.scale.y });
        }

        const origScale = { x: obj.scale.x, y: obj.scale.y };
        gsap.to(obj.scale, {
            x: origScale.x * factor,
            y: origScale.y * factor,
            duration: 0.12,
            yoyo: true,
            repeat: 1,
            ease: 'power2.out',
            onComplete: () => {
                const origProps = AnimationManager._origProps.get(obj);
                if (origProps) {
                    obj.scale.set(origProps.scaleX, origProps.scaleY);
                }

                AnimationManager._renderableObjects.delete(obj);
                AnimationManager._origProps.delete(obj);
            }
        });
    }

    public static stopAll() {
        AnimationManager._renderableObjects.forEach(obj => gsap.killTweensOf(obj));

        AnimationManager._origProps.forEach((_, obj) => {
            const origProps = AnimationManager._origProps.get(obj);
            if (origProps) {
                obj.position.set(origProps.x ?? obj.position.x, origProps.y ?? obj.position.y);
                obj.scale.set(origProps.scaleX ?? obj.scale.x, origProps.scaleY ?? obj.scale.y);
            }
        });

        AnimationManager._renderableObjects.clear();
        AnimationManager._origProps.clear();
    }

    public static stop(obj: Renderable | Container) {
        gsap.killTweensOf(obj);

        const origProps = AnimationManager._origProps.get(obj);
        if (origProps) {
            obj.position.set(origProps.x ?? obj.position.x, origProps.y ?? obj.position.y);
            obj.scale.set(origProps.scaleX ?? obj.scale.x, origProps.scaleY ?? obj.scale.y);
        }

        AnimationManager._renderableObjects.delete(obj);
        AnimationManager._origProps.delete(obj);
    }
}
