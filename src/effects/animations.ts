import { Container } from 'pixi.js';
import gsap from 'gsap';
import { sound } from '@pixi/sound';
import type { HUD } from '../ui/HUD';
import type { DistortionEffect } from './distortion';

export class AnimationManager {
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

    private static shake(container: Container, amount: number, duration: number, repeat: number) {
        const origX = container.x;
        gsap.to(container, {
            x: origX + amount,
            duration,
            repeat,
            yoyo: true,
            ease: 'power1.inOut',
            onComplete: () => { container.x = origX; },
        });
    }

    private static verticalShake(container: Container, amount: number, duration: number, repeat: number) {
        const origY = container.y;
        gsap.to(container, {
            y: origY + amount,
            duration,
            repeat,
            yoyo: true,
            ease: 'power1.inOut',
            onComplete: () => { container.y = origY; },
        });
    }

    private static pulse(container: Container, factor: number) {
        const origScale = { x: container.scale.x, y: container.scale.y };
        gsap.to(container.scale, {
            x: origScale.x * factor,
            y: origScale.y * factor,
            duration: 0.12,
            yoyo: true,
            repeat: 1,
            ease: 'power2.out',
        });
    }
}
