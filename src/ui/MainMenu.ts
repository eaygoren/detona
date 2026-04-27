import { Application, Container, Graphics, Sprite, Text } from 'pixi.js';
import gsap from 'gsap';
import { sound } from '@pixi/sound';
import { GameConfig } from '../config';
import { PRESETS, NOMAD_PRESETS } from '../shared';
import type { GameConfig as GameConfigType } from '../shared';
import { invoke } from '@tauri-apps/api/core';
import { ACHIEVEMENTS } from '../shared/achievements';
import { Achievement } from '../utils/Achievement';
import { Storage } from '../utils/Storage';
import { Broadcast } from '../utils/Broadcast';
import { buttonTextStyle, defaultTextStyle, EVENTS, titleTextStyle } from '../shared/constants';
import type { AchievementId } from '../shared/types';

export class MainMenu {
    private app: Application;
    private container: Container;
    private escHandler: ((e: KeyboardEvent) => void) | null = null;
    private escBackStack: { label: string; action: () => void }[] = [];

    constructor(app: Application) {
        this.app = app;
        this.container = new Container();
        this.container.label = 'MainMenu';
        this.app.stage.addChild(this.container);
    }

    private static createButton(
        label: string, x: number, y: number,
        btnWidth: number, btnHeight: number, color: string, strokeColor = "#88c080"
    ): { container: Container; bg: Graphics } {
        const btn = new Container();
        btn.alpha = 0;
        btn.eventMode = 'static';
        btn.cursor = 'pointer';
        btn.pivot.set(x, y);
        btn.position.set(x, y);

        const bg = new Graphics();
        bg.roundRect(0, 0, btnWidth, btnHeight, 20).fill({ color: color, alpha: 0.9 });
        bg.roundRect(0, 0, btnWidth, btnHeight, 20).stroke({ width: 2, color: strokeColor });
        bg.pivot.set(btnWidth / 2, btnHeight / 2);
        bg.position.set(x, y);
        btn.addChild(bg);

        const text = new Text({
            text: label,
            style: buttonTextStyle.clone(),
        });
        text.anchor.set(0.5, 0.5);
        text.position.set(x, y);
        btn.addChild(text);

        btn.on('pointerover', () => {
            sound.play('ui-hover', { volume: 0.5 });
            gsap.to(bg, { tint: "#2d3748", duration: 0.15 });
            gsap.to(btn.scale, { x: 1.1, y: 1.1, duration: 0.15 });
        });
        btn.on('pointerout', () => {
            gsap.to(bg, { tint: "#ffffff", duration: 0.15 });
            gsap.to(btn.scale, { x: 1, y: 1, duration: 0.15 });
        });
        btn.on('pointerdown', () => {
            sound.play('ui-click', { volume: 0.25 });
        });

        return { container: btn, bg };
    }

    public show(): Promise<GameConfigType> {
        const { width, height } = GameConfig.REFERENCE_RESOLUTION;
        const centerX = width / 2;

        const logo = Sprite.from('game_logo_large');
        logo.anchor.set(0.5, 0.5);
        logo.scale.set(0.5, 0.5);
        logo.position.set(centerX, (height / 2) - 300);
        logo.alpha = 0;
        this.container.addChild(logo);

        const btnWidth = 250;
        const btnHeight = 60;

        const startBtn = MainMenu.createButton('Start Game', centerX, height / 2 - 40, btnWidth, btnHeight, "#1a202c");
        this.container.addChild(startBtn.container);

        const howToPlayBtn = MainMenu.createButton('How to Play', centerX, height / 2 + 40, btnWidth, btnHeight, "#1a202c");
        this.container.addChild(howToPlayBtn.container);

        const achievementsBtn = MainMenu.createButton('Achievements', centerX, height / 2 + 120, btnWidth, btnHeight, "#1a202c");
        this.container.addChild(achievementsBtn.container);

        const settingsBtn = MainMenu.createButton('Settings', centerX, height / 2 + 200, btnWidth, btnHeight, "#1a202c");
        this.container.addChild(settingsBtn.container);

        const creditsBtn = MainMenu.createButton('Credits', centerX, height / 2 + 280, btnWidth, btnHeight, "#1a202c");
        this.container.addChild(creditsBtn.container);

        const gameVersionTextStyle = buttonTextStyle.clone();
        gameVersionTextStyle.fontSize = 18;
        const gameVersion = new Text({
            text: `Version ${GameConfig.VERSION}`,
            style: gameVersionTextStyle,
        });
        gameVersion.label = 'GameVersion';
        gameVersion.anchor.set(0.5, 0.5);
        gameVersion.position.set(width / 2, height - 50);
        gameVersion.alpha = 0;
        this.container.addChild(gameVersion);

        return new Promise((resolve) => {
            // Listen for ESC key
            this.escHandler = (e: KeyboardEvent) => {
                if (e.key === 'Escape') this.handleEsc();
            };
            window.addEventListener('keydown', this.escHandler);

            gsap.to(logo, { alpha: 1, duration: 0.5, ease: 'power2.out' });
            gsap.to(startBtn.container, { alpha: 1, duration: 0.5, ease: 'power2.out', delay: 0.3 });
            gsap.to(howToPlayBtn.container, { alpha: 1, duration: 0.5, ease: 'power2.out', delay: 0.4 });
            gsap.to(achievementsBtn.container, { alpha: 1, duration: 0.5, ease: 'power2.out', delay: 0.5 });
            gsap.to(settingsBtn.container, { alpha: 1, duration: 0.5, ease: 'power2.out', delay: 0.6 });
            gsap.to(creditsBtn.container, { alpha: 1, duration: 0.5, ease: 'power2.out', delay: 0.7 });
            gsap.to(gameVersion, { alpha: 1, duration: 0.5, ease: 'power2.out', delay: 0.8 });

            startBtn.container.on('pointerdown', () => {
                this.showModeSelect(resolve);
            });

            howToPlayBtn.container.on('pointerdown', () => {
                this.showHowToPlay();
            });

            achievementsBtn.container.on('pointerdown', () => {
                this.showAchievements();
            });

            settingsBtn.container.on('pointerdown', () => {
                this.showSettings();
            });

            creditsBtn.container.on('pointerdown', () => {
                this.showCredits();
            });
        });
    }

    private cleanupExitListener() {
        if (this.escHandler) {
            window.removeEventListener('keydown', this.escHandler);
            this.escHandler = null;
        }
    }

    private handleEsc() {
        // If exit confirm is already showing, ignore
        if (this.container.children.some(c => c.label === 'ExitConfirmOverlay')) return;

        // If there's an overlay with a back action, trigger it
        if (this.escBackStack.length > 0) {
            const { action } = this.escBackStack.pop()!;
            action();
            return;
        }

        // No overlay open — show exit confirm
        this.showExitConfirm();
    }

    private showExitConfirm() {
        // Don't stack multiple dialogs
        if (this.container.children.some(c => c.label === 'ExitConfirmOverlay')) return;

        sound.play('ui-close', { volume: 0.5 });

        const { width, height } = GameConfig.REFERENCE_RESOLUTION;

        const overlay = new Container();
        overlay.label = 'ExitConfirmOverlay';
        overlay.alpha = 0;

        const bg = new Graphics();
        bg.rect(-width, -height, width * 3, height * 3).fill({ color: "#000000", alpha: 0.85 });
        bg.eventMode = 'static';
        overlay.addChild(bg);

        // Dialog box
        const boxW = 460;
        const boxH = 220;
        const boxX = width / 2 - boxW / 2;
        const boxY = height / 2 - boxH / 2;

        const box = new Graphics();
        box.roundRect(boxX, boxY, boxW, boxH, 20).fill({ color: "#1a202c", alpha: 0.95 });
        box.roundRect(boxX, boxY, boxW, boxH, 20).stroke({ width: 2, color: '#e53e3e' });
        overlay.addChild(box);

        const title = new Text({
            text: 'Quit Game?',
            style: titleTextStyle.clone(),
        });
        title.anchor.set(0.5, 0.5);
        title.position.set(width / 2, boxY + 55);
        overlay.addChild(title);

        const descTextStyle = defaultTextStyle.clone();
        descTextStyle.fontSize = 20;
        descTextStyle.fill = "#aaaaaa";
        const desc = new Text({
            text: 'Are you sure you want to exit?',
            style: descTextStyle,
        });
        desc.anchor.set(0.5, 0.5);
        desc.position.set(width / 2, boxY + 100);
        overlay.addChild(desc);

        const btnW = 140;
        const btnH = 48;
        const gap = 30;

        const yesBtn = MainMenu.createButton('Yes', width / 2 - btnW / 2 - gap, boxY + 170, btnW, btnH, '#e53e3e');
        overlay.addChild(yesBtn.container);
        yesBtn.container.alpha = 1;

        const noBtn = MainMenu.createButton('No', width / 2 + btnW / 2 + gap, boxY + 170, btnW, btnH, '#1a202c');
        overlay.addChild(noBtn.container);
        noBtn.container.alpha = 1;

        yesBtn.container.on('pointerdown', () => {
            invoke('exit_app');
            window.close();
        });

        const close = () => {
            sound.play('ui-close', { volume: 0.5 });
            gsap.to(overlay, {
                alpha: 0,
                duration: 0.2,
                ease: 'power2.in',
                onComplete: () => overlay.destroy({ children: true }),
            });
        };

        noBtn.container.on('pointerdown', () => {
            close();
        });

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                close();
            }
        }, { once: true });

        this.container.addChild(overlay);
        gsap.to(overlay, { alpha: 1, duration: 0.2, ease: 'power2.out' });
    }

    private showModeSelect(resolve: (config: GameConfigType) => void) {
        const { width, height } = GameConfig.REFERENCE_RESOLUTION;
        const centerX = width / 2;

        const overlay = new Container();
        overlay.label = 'ModeSelectOverlay';
        overlay.alpha = 0;

        const bg = new Graphics();
        bg.rect(-width, -height, width * 3, height * 3).fill({ color: "#0f0f23", alpha: 0.98 });
        bg.eventMode = 'static';
        overlay.addChild(bg);

        const title = new Text({
            text: 'Select Mode',
            style: titleTextStyle.clone(),
        });
        title.anchor.set(0.5, 0.5);
        title.position.set(width / 2, height / 2 - 290);
        overlay.addChild(title);

        const btnWidth = 250;
        const btnHeight = 60;

        // Classic mode button
        const classicBtn = MainMenu.createButton('💣 Classic', centerX, height / 2 - 40, btnWidth, btnHeight, '#1a202c');
        overlay.addChild(classicBtn.container);
        classicBtn.container.alpha = 0;
        gsap.to(classicBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.2 });

        const classicDescTextStyle = defaultTextStyle.clone();
        classicDescTextStyle.fill = "#aaaaaa";
        const classicDesc = new Text({
            text: 'The full Detona experience with all mechanics',
            style: classicDescTextStyle
        });
        classicDesc.anchor.set(0.5, 0);
        classicDesc.position.set(centerX, height / 2 + 10);
        classicDesc.alpha = 0;
        overlay.addChild(classicDesc);
        gsap.to(classicDesc, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.25 });

        // Nomad mode button
        const nomadBtn = MainMenu.createButton('🧭 Nomad', centerX, height / 2 + 120, btnWidth, btnHeight, '#3b5d2e');
        overlay.addChild(nomadBtn.container);
        nomadBtn.container.alpha = 0;
        gsap.to(nomadBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.3 });

        const nomadDescTextStyle = defaultTextStyle.clone();
        nomadDescTextStyle.fill = "#aaaaaa";
        const nomadDesc = new Text({
            text: 'Explore the board with limited visibility\nMove, reveal adjacent cells, teleport to survive',
            style: nomadDescTextStyle,
        });
        nomadDesc.anchor.set(0.5, 0);
        nomadDesc.position.set(centerX, height / 2 + 170);
        nomadDesc.alpha = 0;
        overlay.addChild(nomadDesc);
        gsap.to(nomadDesc, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.35 });

        classicBtn.container.on('pointerdown', () => {
            this.escBackStack.pop();
            this.showLevelSelect(resolve);
            gsap.to(overlay, { alpha: 0, duration: 0.2, ease: 'power2.in', onComplete: () => overlay.destroy({ children: true }) });
        });

        nomadBtn.container.on('pointerdown', () => {
            this.escBackStack.pop();
            this.showNomadLevelSelect(resolve);
            gsap.to(overlay, { alpha: 0, duration: 0.2, ease: 'power2.in', onComplete: () => overlay.destroy({ children: true }) });
        });

        const backBtn = MainMenu.createButton('Back', centerX, 1030, 200, 50, '#1a202c');
        overlay.addChild(backBtn.container);
        backBtn.container.alpha = 0;
        gsap.to(backBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.4 });

        backBtn.container.on('pointerdown', () => {
            sound.play('ui-close', { volume: 0.5 });
            this.escBackStack.pop();
            gsap.to(overlay, {
                alpha: 0,
                duration: 0.3,
                ease: 'power2.in',
                onComplete: () => overlay.destroy({ children: true }),
            });
        });

        this.container.addChild(overlay);
        gsap.to(overlay, { alpha: 1, duration: 0.3, ease: 'power2.out' });

        // Register ESC back action for mode select
        this.escBackStack.push({
            label: 'ModeSelectOverlay',
            action: () => {
                sound.play('ui-close');
                gsap.to(overlay, {
                    alpha: 0,
                    duration: 0.3,
                    ease: 'power2.in',
                    onComplete: () => overlay.destroy({ children: true }),
                });
            },
        });
    }

    private showNomadLevelSelect(resolve: (config: GameConfigType) => void) {
        const { width, height } = GameConfig.REFERENCE_RESOLUTION;

        const overlay = new Container();
        overlay.label = 'NomadLevelSelectOverlay';
        overlay.alpha = 0;

        const bg = new Graphics();
        bg.rect(-width, -height, width * 3, height * 3).fill({ color: "#0f0f23", alpha: 0.98 });
        bg.eventMode = 'static';
        overlay.addChild(bg);

        const title = new Text({
            text: '🧭 Nomad — Select Difficulty',
            style: titleTextStyle.clone(),
        });
        title.anchor.set(0.5, 0.5);
        title.position.set(width / 2, height / 2 - 290);
        overlay.addChild(title);

        const levels: { label: string; preset: string; color: string }[] = [
            { label: 'Easy', preset: 'small', color: '#6ee7b7' },
            { label: 'Normal', preset: 'medium', color: '#67e8f9' },
        ];

        const btnWidth = 250;
        const btnHeight = 60;
        const gap = 25;
        const totalH = levels.length * btnHeight + (levels.length - 1) * gap;
        const startY = height / 2 - totalH / 2;
        const centerX = width / 2;

        levels.forEach((lvl, i) => {
            const y = startY + i * (btnHeight + gap) + btnHeight / 2;
            const config = NOMAD_PRESETS[lvl.preset];
            const btn = MainMenu.createButton(lvl.label, centerX, y, btnWidth, btnHeight, lvl.color, '#000000');
            overlay.addChild(btn.container);
            btn.container.alpha = 0;

            gsap.to(btn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.1 + i * 0.1 });

            const textChild = btn.container.children.find(c => c instanceof Text) as Text;

            btn.container.on('pointerover', () => {
                textChild.text = `${lvl.label} (${config.cols}×${config.rows})`;
            });
            btn.container.on('pointerout', () => {
                textChild.text = lvl.label;
            });

            btn.container.on('pointerdown', () => {
                this.escBackStack.length = 0;
                this.cleanupExitListener();
                gsap.to(this.container, {
                    alpha: 0,
                    duration: 0.3,
                    ease: 'power2.in',
                    onComplete: () => {
                        this.container.destroy({ children: true });
                        resolve(config);
                    },
                });
            });
        });

        const backBtn = MainMenu.createButton('Back', centerX, 1030, 200, 50, '#1a202c');
        overlay.addChild(backBtn.container);
        backBtn.container.alpha = 0;
        gsap.to(backBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.1 + levels.length * 0.1 });

        backBtn.container.on('pointerdown', () => {
            sound.play('ui-close', { volume: 0.5 });
            this.escBackStack.pop();
            this.showModeSelect(resolve);
            gsap.to(overlay, { alpha: 0, duration: 0.2, ease: 'power2.in', onComplete: () => overlay.destroy({ children: true }) });
        });

        this.container.addChild(overlay);
        gsap.to(overlay, { alpha: 1, duration: 0.3, ease: 'power2.out' });

        // Register ESC back action for nomad level select
        this.escBackStack.push({
            label: 'NomadLevelSelectOverlay',
            action: () => {
                sound.play('ui-close');
                this.showModeSelect(resolve);
                gsap.to(overlay, { alpha: 0, duration: 0.2, ease: 'power2.in', onComplete: () => overlay.destroy({ children: true }) });
            },
        });
    }

    private showLevelSelect(resolve: (config: GameConfigType) => void) {
        const { width, height } = GameConfig.REFERENCE_RESOLUTION;

        const overlay = new Container();
        overlay.label = 'LevelSelectOverlay';
        overlay.alpha = 0;

        const bg = new Graphics();
        bg.rect(-width, -height, width * 3, height * 3).fill({ color: "#0f0f23", alpha: 0.98 });
        bg.eventMode = 'static';
        overlay.addChild(bg);

        const title = new Text({
            text: 'Select Difficulty',
            style: titleTextStyle.clone(),
        });
        title.anchor.set(0.5, 0.5);
        title.position.set(width / 2, height / 2 - 290);
        overlay.addChild(title);

        const levels: { label: string; preset: string; color: string }[] = [
            { label: 'Easy', preset: 'small', color: "#6ee7b7" },
            { label: 'Normal', preset: 'medium', color: "#67e8f9" },
            { label: 'Hard', preset: 'large', color: "#fbbf24" },
            { label: 'Nightmare', preset: 'massive', color: "#dc2626" },
        ];

        const btnWidth = 250;
        const btnHeight = 60;
        const gap = 25;
        const totalH = levels.length * btnHeight + (levels.length - 1) * gap;
        const startY = (height - totalH) / 2 + 90;
        const centerX = width / 2;

        levels.forEach((lvl, i) => {
            const y = startY + i * (btnHeight + gap) + btnHeight / 2;
            const config = PRESETS[lvl.preset];
            const btn = MainMenu.createButton(lvl.label, centerX, y, btnWidth, btnHeight, lvl.color, '#000000');
            overlay.addChild(btn.container);
            btn.container.alpha = 0;

            gsap.to(btn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.1 + i * 0.1 });

            const textChild = btn.container.children.find(c => c instanceof Text) as Text;

            btn.container.on('pointerover', () => {
                textChild.text = `${lvl.label} (${config.cols}×${config.rows})`;
            });
            btn.container.on('pointerout', () => {
                textChild.text = lvl.label;
            });

            btn.container.on('pointerdown', () => {
                const config = PRESETS[lvl.preset];
                this.escBackStack.length = 0;
                this.cleanupExitListener();
                gsap.to(this.container, {
                    alpha: 0,
                    duration: 0.3,
                    ease: 'power2.in',
                    onComplete: () => {
                        this.container.destroy({ children: true });
                        resolve(config);
                    },
                });
            });
        });

        const backBtn = MainMenu.createButton('Back', centerX, 1030, 200, 50, '#1a202c');
        overlay.addChild(backBtn.container);
        backBtn.container.alpha = 0;
        gsap.to(backBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.1 + levels.length * 0.1 });

        backBtn.container.on('pointerdown', () => {
            sound.play('ui-close', { volume: 0.5 });
            this.escBackStack.pop();
            this.showModeSelect(resolve);
            gsap.to(overlay, { alpha: 0, duration: 0.2, ease: 'power2.in', onComplete: () => overlay.destroy({ children: true }) });
        });

        this.container.addChild(overlay);
        gsap.to(overlay, { alpha: 1, duration: 0.3, ease: 'power2.out' });

        // Register ESC back action for level select
        this.escBackStack.push({
            label: 'LevelSelectOverlay',
            action: () => {
                sound.play('ui-close', { volume: 0.5 });
                this.showModeSelect(resolve);
                gsap.to(overlay, { alpha: 0, duration: 0.2, ease: 'power2.in', onComplete: () => overlay.destroy({ children: true }) });
            },
        });
    }

    private showHowToPlay() {
        const { width, height } = GameConfig.REFERENCE_RESOLUTION;
        const centerX = width / 2;

        const overlay = new Container();
        overlay.label = 'HowToPlayOverlay';
        overlay.alpha = 0;

        const bg = new Graphics();
        bg.rect(-width, -height, width * 3, height * 3).fill({ color: "#0f0f23", alpha: 0.98 });
        bg.eventMode = 'static';
        overlay.addChild(bg);

        const title = new Text({
            text: 'How to Play',
            style: titleTextStyle.clone(),
        });
        title.anchor.set(0.5, 0);
        title.position.set(centerX, 0);
        overlay.addChild(title);

        const sections: { icon: string; title: string; titleColor?: string; desc: string }[] = [
            { icon: '🖱️', title: 'Basics', titleColor: '#ffffff', desc: 'Left-click to reveal · Right-click to flag\nMiddle-click to use Insight · Click a number to chord reveal' },
            { icon: '💣', title: 'Moving Mines', desc: 'After each move, some mines silently relocate\nto new unrevealed positions. The board is always shifting!' },
            { icon: '💥', title: 'Distortion Mines', desc: 'Triggers a 30s countdown instead of instant death.\nNearby cells become confused with unreliable numbers.' },
            { icon: '🛡️', title: 'Shields', desc: 'Collect to survive a mine hit. Defuses the mine\nand removes it. Adds +15s during countdown.' },
            { icon: '🧲', title: 'Magnets', desc: 'Next click scans 3×3 area and marks a hidden mine.\nPauses countdown timer until your next move.' },
            { icon: '👁️', title: 'Insight', desc: 'Middle-click to safely reveal any cell. If it\'s a mine,\nit gets flagged — but a new mine spawns elsewhere.' },
            { icon: '🧬', title: 'Mutation Zone', desc: 'Appears after move 15 and grows over time.\nInside: numbers show safe neighbors instead of mines.' }, // ☣️
            { icon: '🧭', title: 'Nomad Game Mode', titleColor: '#89fa9c', desc: 'Explore the board with an avatar. You can only\nreveal cells adjacent to you. Last 3 steps are free to retrace.' },
            { icon: '🌀', title: 'Teleport (Nomad Only)', titleColor: '#8cb693', desc: 'Press T then click a revealed cell to warp there.\nAlso works via minimap. Limited charges — use wisely!' },
            { icon: '⚡', title: 'Stamina (Nomad Only)', titleColor: '#8cb693', desc: 'Each move costs 1 stamina. Revealing cells is free.\nChord reveals restore stamina. Reach 0 = Game Over!' },
            { icon: '🕳️', title: 'Tunnels (Nomad Only)', titleColor: '#8cb693', desc: '2 portal pairs on the board, each a different color.\nWalk onto one to warp to its partner. No stamina cost.' },
            { icon: '🎲', title: 'Fuzzy Zone (Nomad Only)', titleColor: '#8cb693', desc: 'An amber zone where all numbers are off by ±1.\nStill playable, but chord reveals become risky!' },
        ];

        const startY = 65;
        const colWidth = width / 2;
        const rowHeight = 140;
        const cols = 2;

        sections.forEach((sec, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const cx = colWidth * col + colWidth / 2;
            const cy = startY + row * rowHeight + rowHeight / 2;

            const iconTextStyle = defaultTextStyle.clone();
            iconTextStyle.fontSize = 30;
            const icon = new Text({
                text: sec.icon,
                style: iconTextStyle,
            });
            icon.anchor.set(0.5, 0);
            icon.position.set(cx, cy - 50);
            icon.alpha = 0;
            overlay.addChild(icon);

            const headingTextStyle = defaultTextStyle.clone();
            headingTextStyle.fontSize = 25;
            headingTextStyle.fill = sec.titleColor ?? "#63b3ed";
            const heading = new Text({
                text: sec.title,
                style: headingTextStyle,
            });
            heading.anchor.set(0.5, 0);
            heading.position.set(cx, cy - 10);
            heading.alpha = 0;
            overlay.addChild(heading);

            const descTextStyle = defaultTextStyle.clone();
            descTextStyle.fontSize = 20;
            descTextStyle.fill = "#aaaaaa";
            descTextStyle.lineHeight = 22;
            const desc = new Text({
                text: sec.desc,
                style: descTextStyle,
            });
            desc.anchor.set(0.5, 0);
            desc.position.set(cx, cy + 30);
            desc.alpha = 0;
            overlay.addChild(desc);

            const delay = 0.1 + i * 0.08;
            gsap.to(icon, { alpha: 1, duration: 0.3, ease: 'power2.out', delay });
            gsap.to(heading, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: delay + 0.05 });
            gsap.to(desc, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: delay + 0.1 });
        });

        const tipTextStyle = defaultTextStyle.clone();
        tipTextStyle.fontSize = 25;
        tipTextStyle.fill = "#f6ad55";
        const tip = new Text({
            text: '⏳ Countdown: Distortion starts it · Shields add time · Magnets pause it · Reach 0 = Game Over!',
            style: tipTextStyle,
        });
        tip.anchor.set(0.5, 0.5);
        tip.position.set(centerX, startY + Math.ceil(sections.length / cols) * rowHeight + 50);
        tip.alpha = 0;
        overlay.addChild(tip);
        gsap.to(tip, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.1 + sections.length * 0.08 });

        const backBtn = MainMenu.createButton('Back', centerX, 1030, 200, 50, '#1a202c');
        overlay.addChild(backBtn.container);
        gsap.to(backBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.1 + (sections.length * 0.08) + 0.1 });

        this.container.addChild(overlay);
        gsap.to(overlay, { alpha: 1, duration: 0.3, ease: 'power2.out' });

        const closeHowToPlay = () => {
            sound.play('ui-close', { volume: 0.5 });
            gsap.to(overlay, {
                alpha: 0,
                duration: 0.3,
                ease: 'power2.in',
                onComplete: () => overlay.destroy({ children: true }),
            });
        };

        backBtn.container.on('pointerdown', () => {
            this.escBackStack.pop();
            closeHowToPlay();
        });

        this.escBackStack.push({
            label: 'HowToPlayOverlay',
            action: closeHowToPlay,
        });
    }

    private showSettings() {
        const { width, height } = GameConfig.REFERENCE_RESOLUTION;
        const centerX = width / 2;

        const overlay = new Container();
        overlay.label = 'SettingsOverlay';
        overlay.alpha = 0;

        const bg = new Graphics();
        bg.rect(-width, -height, width * 3, height * 3).fill({ color: "#0f0f23", alpha: 0.98 });
        bg.eventMode = 'static';
        overlay.addChild(bg);

        const title = new Text({
            text: 'Settings',
            style: titleTextStyle.clone(),
        });
        title.anchor.set(0.5, 0.5);
        title.position.set(centerX, 340);
        title.alpha = 0;
        overlay.addChild(title);

        const storage = Storage.getInstance();
        let soundEnabled = storage.getItem('soundEnabled') !== false;

        const btnWidth = 250;
        const btnHeight = 60;

        const soundBtn = MainMenu.createButton('', centerX, 500, btnWidth, btnHeight, '#1a202c');
        overlay.addChild(soundBtn.container);
        soundBtn.container.alpha = 0;

        const soundLabel = new Text({
            text: 'Sound:',
            style: buttonTextStyle.clone(),
        });
        soundLabel.anchor.set(1, 0.5);
        soundLabel.position.set(centerX + 10, 500);
        soundBtn.container.addChild(soundLabel);

        const soundStateStyle = buttonTextStyle.clone();
        soundStateStyle.fill = "#f6c54a";
        const soundState = new Text({
            text: 'ON',
            style: soundStateStyle,
        });
        soundState.anchor.set(0, 0.5);
        soundState.position.set(centerX + 20, 500);
        soundBtn.container.addChild(soundState);

        const updateSoundLabel = () => {
            soundState.text = soundEnabled ? 'ON' : 'OFF';
            soundState.style.fill = soundEnabled ? "#f6c54a" : "#e53e3e";
        };
        updateSoundLabel();

        soundBtn.container.on('pointerdown', () => {
            soundEnabled = !soundEnabled;
            if (soundEnabled) {
                sound.unmuteAll();
            } else {
                sound.muteAll();
            }
            storage.setItem('soundEnabled', soundEnabled);
            updateSoundLabel();
        });

        const deleteBtn = MainMenu.createButton('Delete User Data', centerX, 600, btnWidth, btnHeight, '#7f1d1d');
        overlay.addChild(deleteBtn.container);
        deleteBtn.container.alpha = 0;

        deleteBtn.container.on('pointerdown', () => {
            this.showDeleteProfileConfirm(async () => {
                try {
                    await invoke('delete_player_profile');
                } catch (error) {
                    console.warn('delete_player_profile failed, applying defaults anyway', error);
                }
                await storage.resetUserData();
                sound.unmuteAll();
                soundEnabled = true;
                updateSoundLabel();
                Broadcast.getInstance().emit(EVENTS.USER_DATA_DELETED);
            });
        });

        const noteTextStyle = defaultTextStyle.clone();
        noteTextStyle.fontSize = 20;
        noteTextStyle.fill = "#aaaaaa";
        noteTextStyle.lineHeight = 24;
        const note = new Text({
            text: 'Deleting user data removes local player data\n(achievements, stats, and saved settings).',
            style: noteTextStyle,
        });
        note.anchor.set(0.5, 0.5);
        note.position.set(centerX, 680);
        note.alpha = 0;
        overlay.addChild(note);

        const backBtn = MainMenu.createButton('Back', centerX, 1030, 200, 50, '#1a202c');
        overlay.addChild(backBtn.container);
        backBtn.container.alpha = 0;

        this.container.addChild(overlay);
        gsap.to(overlay, { alpha: 1, duration: 0.3, ease: 'power2.out' });
        gsap.to(title, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.1 });
        gsap.to(soundBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.2 });
        gsap.to(deleteBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.3 });
        gsap.to(note, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.4 });
        gsap.to(backBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.5 });

        const close = () => {
            sound.play('ui-close', { volume: 0.5 });
            gsap.to(overlay, {
                alpha: 0,
                duration: 0.3,
                ease: 'power2.in',
                onComplete: () => overlay.destroy({ children: true }),
            });
        };

        backBtn.container.on('pointerdown', () => {
            this.escBackStack.pop();
            close();
        });

        this.escBackStack.push({
            label: 'SettingsOverlay',
            action: close,
        });
    }

    private showDeleteProfileConfirm(onConfirm: () => Promise<void>) {
        const { width, height } = GameConfig.REFERENCE_RESOLUTION;
        const centerX = width / 2;

        const overlay = new Container();
        overlay.label = 'DeleteProfileConfirmOverlay';
        overlay.alpha = 0;

        const bg = new Graphics();
        bg.rect(-width, -height, width * 3, height * 3).fill({ color: "#000000", alpha: 0.85 });
        bg.eventMode = 'static';
        overlay.addChild(bg);

        const boxW = 560;
        const boxH = 260;
        const boxX = centerX - boxW / 2;
        const boxY = height / 2 - boxH / 2;

        const box = new Graphics();
        box.roundRect(boxX, boxY, boxW, boxH, 20).fill({ color: "#1a202c", alpha: 0.95 });
        box.roundRect(boxX, boxY, boxW, boxH, 20).stroke({ width: 2, color: '#e53e3e' });
        overlay.addChild(box);

        const title = new Text({
            text: 'Delete User Data?',
            style: titleTextStyle.clone(),
        });
        title.anchor.set(0.5, 0.5);
        title.position.set(centerX, boxY + 50);
        overlay.addChild(title);

        const descTextStyle = defaultTextStyle.clone();
        descTextStyle.fill = "#aaaaaa";
        descTextStyle.lineHeight = 28;
        const desc = new Text({
            text: 'This permanently deletes your local player data\n(achievements, stats, and settings).',
            style: descTextStyle,
        });
        desc.anchor.set(0.5, 0.5);
        desc.position.set(centerX, boxY + 120);
        overlay.addChild(desc);

        const btnW = 140;
        const btnH = 48;
        const gap = 30;
        const yesBtn = MainMenu.createButton('Yes', centerX - btnW / 2 - gap, boxY + 205, btnW, btnH, '#e53e3e');
        const noBtn = MainMenu.createButton('No', centerX + btnW / 2 + gap, boxY + 205, btnW, btnH, '#1a202c');
        overlay.addChild(yesBtn.container);
        overlay.addChild(noBtn.container);
        yesBtn.container.alpha = 1;
        noBtn.container.alpha = 1;

        const close = () => {
            if (this.escBackStack.length > 0 && this.escBackStack[this.escBackStack.length - 1].label === 'DeleteProfileConfirmOverlay') {
                this.escBackStack.pop();
            }
            sound.play('ui-close', { volume: 0.5 });
            gsap.to(overlay, {
                alpha: 0,
                duration: 0.2,
                ease: 'power2.in',
                onComplete: () => overlay.destroy({ children: true }),
            });
        };

        noBtn.container.on('pointerdown', close);
        yesBtn.container.on('pointerdown', async () => {
            try {
                await onConfirm();
                close();
            } catch (error) {
                console.error('Failed to delete user profile', error);
            }
        });

        this.container.addChild(overlay);
        gsap.to(overlay, { alpha: 1, duration: 0.2, ease: 'power2.out' });

        this.escBackStack.push({
            label: 'DeleteProfileConfirmOverlay',
            action: close,
        });
    }

    private showCredits() {
        const { width, height } = GameConfig.REFERENCE_RESOLUTION;

        const overlay = new Container();
        overlay.label = 'CreditsOverlay';
        overlay.alpha = 0;

        const bg = new Graphics();
        bg.rect(-width, -height, width * 3, height * 3).fill({ color: "#0f0f23", alpha: 0.98 });
        bg.eventMode = 'static';
        overlay.addChild(bg);

        const centerX = width / 2;
        let curY = height / 2 - 460;
        let delay = 0.1;
        const step = 0.08;

        const addText = (content: string, opts: { fontSize: number; fill: string; y: number; lineHeight?: number }) => {
            const textStyle = defaultTextStyle.clone();
            textStyle.fontSize = opts.fontSize;
            textStyle.fill = opts.fill;
            textStyle.lineHeight = opts.lineHeight ?? opts.fontSize * 1.2;
            const t = new Text({
                text: content,
                style: textStyle,
            });
            t.anchor.set(0.5, 0);
            t.position.set(centerX, opts.y);
            t.alpha = 0;
            overlay.addChild(t);
            gsap.to(t, { alpha: 1, duration: 0.3, ease: 'power2.out', delay });
            delay += step;
            return t;
        };

        const detonaLogo = Sprite.from('game_logo_small');
        detonaLogo.anchor.set(0.5, 0);
        detonaLogo.position.set(centerX, curY - 130);
        detonaLogo.alpha = 0;
        overlay.addChild(detonaLogo);
        gsap.to(detonaLogo, { alpha: 1, duration: 0.3, ease: 'power2.out', delay });
        curY += 60;

        addText('Advanced Minesweeper variant with dynamic mechanics,\npower-ups and countdown system.', { fontSize: 24, fill: "#c4c4c4", y: curY, lineHeight: 32 });
        curY += 80;

        addText('—————————————————', { fontSize: 24, fill: "#4a5568", y: curY });
        curY += 35;

        addText('Sounds', { fontSize: 30, fill: "#63b3ed", y: curY });
        curY += 50;

        addText('Serge Quadrado Music\nLesiakower from pixabay.com\nUniversfield from pixabay.com\nAudioAtlant from pixabay.com', { fontSize: 22, fill: "#c4c4c4", y: curY });
        curY += 125;

        addText('—————————————————', { fontSize: 24, fill: "#4a5568", y: curY });
        curY += 35;

        addText('Tech Stack', { fontSize: 30, fill: "#63b3ed", y: curY });
        curY += 50;

        addText('PixiJS · TypeScript · GSAP · @pixi/sound · Vite · Tauri', { fontSize: 22, fill: "#c4c4c4", y: curY });
        curY += 50;

        addText('—————————————————', { fontSize: 24, fill: "#4a5568", y: curY });
        curY += 40;

        addText('© 2026 Black Hope. All rights reserved.', { fontSize: 24, fill: "#888888", y: curY });
        curY += 35;

        const blackHopeLogo = Sprite.from('black_hope_logo_small');
        blackHopeLogo.anchor.set(0.5, 0);
        blackHopeLogo.position.set(centerX, curY);
        blackHopeLogo.alpha = 0;
        overlay.addChild(blackHopeLogo);
        gsap.to(blackHopeLogo, { alpha: 1, duration: 0.3, ease: 'power2.out', delay });

        const backBtn = MainMenu.createButton('Back', centerX, 1030, 200, 50, '#1a202c');
        overlay.addChild(backBtn.container);
        gsap.to(backBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: delay + 0.1 });

        this.container.addChild(overlay);
        gsap.to(overlay, { alpha: 1, duration: 0.3, ease: 'power2.out' });

        const closeCredits = () => {
            sound.play('ui-close', { volume: 0.5 });
            gsap.to(overlay, {
                alpha: 0,
                duration: 0.3,
                ease: 'power2.in',
                onComplete: () => overlay.destroy({ children: true }),
            });
        };

        backBtn.container.on('pointerdown', () => {
            this.escBackStack.pop();
            closeCredits();
        });

        this.escBackStack.push({
            label: 'CreditsOverlay',
            action: closeCredits,
        });
    }

    private showAchievements() {
        const { width, height } = GameConfig.REFERENCE_RESOLUTION;
        const centerX = width / 2;

        const overlay = new Container();
        overlay.label = 'AchievementsOverlay';
        overlay.alpha = 0;

        const bg = new Graphics();
        bg.rect(-width, -height, width * 3, height * 3).fill({ color: "#0f0f23", alpha: 0.98 });
        bg.eventMode = 'static';
        overlay.addChild(bg);

        const title = new Text({
            text: 'Achievements',
            style: titleTextStyle.clone(),
        });
        title.anchor.set(0.5, 0.5);
        title.position.set(centerX, 30);
        title.alpha = 0;
        overlay.addChild(title);

        const ach = Achievement.getInstance();
        const ids = Object.keys(ACHIEVEMENTS) as AchievementId[];
        const unlockedCount = ids.filter(id => ach.isUnlocked(id)).length;

        const summaryTextStyle = defaultTextStyle.clone();
        summaryTextStyle.fontSize = 22;
        summaryTextStyle.fill = "#f6c54a";
        const summary = new Text({
            text: `${unlockedCount} / ${ids.length} unlocked`,
            style: summaryTextStyle,
        });
        summary.anchor.set(0.5, 0.5);
        summary.position.set(centerX, 80);
        summary.alpha = 0;
        overlay.addChild(summary);

        // Grid of cards
        const cols = 3;
        const cardW = 380;
        const cardH = 95;
        const gapX = 15;
        const gapY = 15;
        const gridW = cols * cardW + (cols - 1) * gapX;
        const startX = (width - gridW) / 2;
        const startY = 115;

        // Scrollable container (simple — assume fits for now)
        const grid = new Container();
        grid.position.set(startX, startY);
        overlay.addChild(grid);

        const cardsByRow: Container[][] = [];

        ids.forEach((id, i) => {
            const meta = ACHIEVEMENTS[id];
            const isUnlocked = ach.isUnlocked(id);
            const col = i % cols;
            const row = Math.floor(i / cols);
            const card = MainMenu.createAchievementCard(meta, isUnlocked, cardW, cardH);
            card.position.set(col * (cardW + gapX), row * (cardH + gapY));
            card.alpha = 0;
            grid.addChild(card);

            if (!cardsByRow[row]) cardsByRow[row] = [];
            cardsByRow[row].push(card);
        });

        const backBtn = MainMenu.createButton('Back', centerX, 1030, 200, 50, '#1a202c');
        overlay.addChild(backBtn.container);
        backBtn.container.alpha = 0;

        this.container.addChild(overlay);
        gsap.to(overlay, { alpha: 1, duration: 0.3, ease: 'power2.out' });
        gsap.to(title, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.1 });
        gsap.to(summary, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: 0.2 });

        cardsByRow.forEach((rowCards, rowIndex) => {
            const delay = 0.3 + rowIndex * 0.1;
            rowCards.forEach((card) => {
                gsap.to(card, { alpha: 1, duration: 0.3, ease: 'power2.out', delay });
            });
        });

        const lastRowDelay = cardsByRow.length > 0 ? 0.3 + (cardsByRow.length - 1) * 0.1 : 0.3;
        gsap.to(backBtn.container, { alpha: 1, duration: 0.3, ease: 'power2.out', delay: lastRowDelay + 0.2 });

        const close = () => {
            sound.play('ui-close', { volume: 0.5 });
            gsap.to(overlay, {
                alpha: 0,
                duration: 0.3,
                ease: 'power2.in',
                onComplete: () => overlay.destroy({ children: true }),
            });
        };

        backBtn.container.on('pointerdown', () => {
            this.escBackStack.pop();
            close();
        });

        this.escBackStack.push({
            label: 'AchievementsOverlay',
            action: close,
        });
    }

    private static createAchievementCard(
        meta: { id: string; header: string; description: string; icon: string },
        unlocked: boolean,
        w: number,
        h: number,
    ): Container {
        const card = new Container();
        card.label = `Ach:${meta.id}`;

        const fillColor = unlocked ? "#1a202c" : "#14141f";
        const strokeColor = unlocked ? "#f6c54a" : "#2d3748";

        const bg = new Graphics();
        bg.roundRect(0, 0, w, h, 20)
            .fill({ color: fillColor, alpha: 0.95 })
            .stroke({ width: 2, color: strokeColor });
        card.addChild(bg);

        const iconTextStyle = defaultTextStyle.clone();
        iconTextStyle.fontSize = 50;
        const icon = new Text({
            text: meta.icon,
            style: iconTextStyle,
        });
        icon.anchor.set(0.5, 0.5);
        icon.position.set(40, h / 2);
        if (!unlocked) icon.alpha = 0.35;
        card.addChild(icon);

        const nameTextStyle = defaultTextStyle.clone();
        nameTextStyle.fill = unlocked ? "#ffffff" : "#6b7280";
        const name = new Text({
            text: unlocked ? meta.header : '???',
            style: nameTextStyle,
        });
        name.position.set(80, 15);
        card.addChild(name);

        const descTextStyle = defaultTextStyle.clone();
        descTextStyle.fill = unlocked ? "#aaaaaa" : "#4a5568";
        descTextStyle.fontSize = 15;
        descTextStyle.fontStyle = unlocked ? 'normal' : 'italic';
        descTextStyle.wordWrap = true;
        descTextStyle.wordWrapWidth = 285;
        const desc = new Text({
            text: unlocked ? meta.description : 'Locked — keep playing to discover',
            style: descTextStyle,
        });
        desc.position.set(80, 45);
        card.addChild(desc);

        return card;
    }
}
