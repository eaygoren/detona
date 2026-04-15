import { Application, Text, Sprite } from 'pixi.js';
import { GameConfig } from '../shared';
import { Board } from '../board';
import { sound } from '@pixi/sound';

export class HUD {
    public readonly mineCountText: Text;
    public readonly timerText: Text;
    public readonly statusText: Text;
    public readonly shieldText: Text;
    public readonly distortionMineText: Text;
    public readonly magnetText: Text;
    public readonly volumeText: Text;
    public readonly gameLogo: Sprite;

    private muted = false;

    constructor(app: Application, config: GameConfig, onReset: () => void) {
        const { mines, distortionMines, shields, magnets } = config;

        this.gameLogo = Sprite.from('logo_small');
        this.gameLogo.label = 'GameLogo';
        this.gameLogo.anchor.set(0.5, 0.5);
        this.gameLogo.scale.set(0.6, 0.6);
        app.stage.addChild(this.gameLogo);

        this.mineCountText = new Text({
            text: `💣 ${mines}`,
            style: { fontSize: 18, fill: 0xffffff, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.mineCountText.label = 'MineCountText';
        this.mineCountText.anchor.set(0, 0.5);
        app.stage.addChild(this.mineCountText);

        this.timerText = new Text({
            text: '⏱ 0:00',
            style: { fontSize: 18, fill: 0xffffff, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.timerText.label = 'TimerText';
        this.timerText.anchor.set(1, 0.5);
        app.stage.addChild(this.timerText);

        this.volumeText = new Text({
            text: '🔊',
            style: { fontSize: 23, fill: 0xffffff, trim: true },
        });
        this.volumeText.label = 'VolumeText';
        this.volumeText.anchor.set(0, 0.5);
        this.volumeText.eventMode = 'static';
        this.volumeText.cursor = 'pointer';
        this.volumeText.on('pointerdown', () => this.toggleMute());
        app.stage.addChild(this.volumeText);

        this.statusText = new Text({
            text: '😀',
            style: { fontSize: 40, fill: 0xffffff, trim: true },
        });
        this.statusText.label = 'StatusText';
        this.statusText.anchor.set(0.5, 0.5);
        this.statusText.eventMode = 'static';
        this.statusText.cursor = 'pointer';
        this.statusText.on('pointerdown', () => onReset());
        app.stage.addChild(this.statusText);

        this.distortionMineText = new Text({
            text: `🌀 0/${distortionMines}`,
            style: { fontSize: 18, fill: 0xd6bcfa, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.distortionMineText.label = 'DistortionMineText';
        this.distortionMineText.anchor.set(0, 0.5);
        app.stage.addChild(this.distortionMineText);

        this.magnetText = new Text({
            text: `🧲 0/${magnets}`,
            style: { fontSize: 18, fill: 0xf6ad55, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.magnetText.label = 'MagnetText';
        this.magnetText.anchor.set(0.5, 0.5);
        app.stage.addChild(this.magnetText);

        this.shieldText = new Text({
            text: `🛡️ 0/${shields}`,
            style: { fontSize: 18, fill: 0x63b3ed, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.shieldText.label = 'ShieldText';
        this.shieldText.anchor.set(1, 0.5);
        app.stage.addChild(this.shieldText);
    }

    private toggleMute() {
        this.muted = !this.muted;
        if (this.muted) {
            sound.muteAll();
            this.volumeText.text = '🔇';
        } else {
            sound.unmuteAll();
            this.volumeText.text = '🔊';
        }
    }

    public update(board: Board, config: GameConfig) {
        const remaining = board.mineCount - board.flagCount;
        this.mineCountText.text = `💣 ${remaining}`;
        this.shieldText.text = `🛡️ ${board.collectedShields}/${config.shields}`;
        this.magnetText.text = `🧲 ${board.collectedMagnets}/${config.magnets}`;
        this.distortionMineText.text = `🌀 ${board.triggeredDistortions}/${config.distortionMines}`;
    }

    public reset(config: GameConfig) {
        this.timerText.style.fill = 0xffffff;
        this.timerText.text = '⏱ 0:00';
        this.statusText.text = '😀';
        this.mineCountText.text = `💣 ${config.mines}`;
        this.shieldText.text = `🛡️ 0/${config.shields}`;
        this.magnetText.text = `🧲 0/${config.magnets}`;
        this.distortionMineText.text = `🌀 0/${config.distortionMines}`;
    }

    public layout(
        gridWidth: number, gridHeight: number,
        gridOffsetX: number, gridOffsetY: number,
        headerY: number,
    ) {
        this.mineCountText.position.set(gridOffsetX, headerY);
        this.timerText.position.set(gridOffsetX + gridWidth - 5, headerY);
        this.statusText.position.set(gridOffsetX + (gridWidth / 2) - 2, headerY - 5);
        this.volumeText.position.set(gridOffsetX + gridWidth + 7, gridOffsetY + 13);
        this.gameLogo.position.set(gridOffsetX + (gridWidth / 2) - 5, headerY - 95);

        const footerY = gridOffsetY + gridHeight + 20;
        this.distortionMineText.position.set(gridOffsetX, footerY);
        this.magnetText.position.set(gridOffsetX + (gridWidth / 2) - 2, footerY);
        this.shieldText.position.set(gridOffsetX + gridWidth - 5, footerY);
    }
}
