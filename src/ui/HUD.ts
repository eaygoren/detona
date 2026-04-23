import { Application, Text, Sprite } from 'pixi.js';
import { GameConfig } from '../shared';
import { Board } from '../board';
import { sound } from '@pixi/sound';
import { Storage } from '../utils/Storage';
import { Broadcast } from '../utils/Broadcast';
import { EVENTS } from '../shared/constants';

export class HUD {
    public readonly mineCountText: Text;
    public readonly timerText: Text;
    public readonly statusText: Text;
    public readonly shieldText: Text;
    public readonly distortionMineText: Text;
    public readonly magnetText: Text;
    public readonly insightText: Text;
    public readonly movingMineText: Text;
    public readonly mutationZoneText: Text;
    public readonly volumeText: Text;
    public readonly teleportText: Text;
    public readonly staminaText: Text;
    public readonly gameLogo: Sprite;

    private muted = false;
    private readonly storage: Storage;
    private readonly broadcast: Broadcast;
    private readonly registryListener: (payload: { key: string; newValue: any }) => void;

    constructor(app: Application, config: GameConfig, onReset: () => void) {
        this.storage = Storage.getInstance();
        this.broadcast = Broadcast.getInstance();
        const { mines, distortionMines, shields, magnets, insights, movingMines, mutationZone } = config;

        this.gameLogo = Sprite.from('game_logo_small');
        this.gameLogo.label = 'GameLogo';
        this.gameLogo.anchor.set(0.5, 0.5);
        const gridArea = config.cols * config.rows;
        const logoScale = 0.6 + (1 - Math.min(gridArea / 2500, 1)) * 0.4;
        this.gameLogo.scale.set(logoScale);
        app.stage.addChild(this.gameLogo);

        this.mineCountText = new Text({
            text: `💣 ${mines}`,
            style: { fontSize: 25, fill: 0xffffff, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.mineCountText.label = 'MineCountText';
        this.mineCountText.anchor.set(0, 0.5);
        app.stage.addChild(this.mineCountText);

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

        this.timerText = new Text({
            text: '⏱ 0:00',
            style: { fontSize: 25, fill: 0xffffff, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.timerText.label = 'TimerText';
        this.timerText.anchor.set(1, 0.5);
        app.stage.addChild(this.timerText);

        const isNomad = config.mode === 'nomad';
        this.mutationZoneText = new Text({
            text: mutationZone ? '🧬 15' : '',
            style: { fontSize: isNomad ? 20 : 25, fill: 0x66ff66, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.mutationZoneText.label = 'MutationZoneText';
        this.mutationZoneText.anchor.set(isNomad ? 0.5 : 1, 0.5);
        this.mutationZoneText.visible = mutationZone;
        app.stage.addChild(this.mutationZoneText);

        this.volumeText = new Text({
            text: '🔊',
            style: { fontSize: 30, fill: 0xffffff, trim: true },
        });
        this.volumeText.label = 'VolumeText';
        this.volumeText.anchor.set(0, 0.5);
        this.volumeText.eventMode = 'static';
        this.volumeText.cursor = 'pointer';
        this.volumeText.on('pointerdown', () => this.toggleMute());
        app.stage.addChild(this.volumeText);

        this.registryListener = (payload: { key: string; newValue: any }) => {
            if (payload.key === 'soundEnabled') {
                this.applySoundState(payload.newValue !== false);
            }
        };
        this.broadcast.on(EVENTS.REGISTRY_ITEM_CHANGED, this.registryListener);

        const soundEnabled = this.storage.getItem('soundEnabled') !== false;
        this.applySoundState(soundEnabled);

        this.movingMineText = new Text({
            text: `🔀 ${movingMines}`,
            style: { fontSize: 20, fill: 0xfc8181, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.movingMineText.label = 'MovingMineText';
        this.movingMineText.anchor.set(0.5, 0.5);
        app.stage.addChild(this.movingMineText);

        this.insightText = new Text({
            text: `👁️ ${insights}`,
            style: { fontSize: 20, fill: 0xa78bfa, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.insightText.label = 'InsightText';
        this.insightText.anchor.set(0.5, 0.5);
        app.stage.addChild(this.insightText);

        this.magnetText = new Text({
            text: `🧲 0/${magnets}`,
            style: { fontSize: 20, fill: 0xf6ad55, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.magnetText.label = 'MagnetText';
        this.magnetText.anchor.set(0.5, 0.5);
        app.stage.addChild(this.magnetText);

        this.shieldText = new Text({
            text: `🛡️ 0/${shields}`,
            style: { fontSize: 20, fill: 0x63b3ed, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.shieldText.label = 'ShieldText';
        this.shieldText.anchor.set(0.5, 0.5);
        app.stage.addChild(this.shieldText);

        this.distortionMineText = new Text({
            text: `💥 0/${distortionMines}`,
            style: { fontSize: 20, fill: 0xd6bcfa, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.distortionMineText.label = 'DistortionMineText';
        this.distortionMineText.anchor.set(0.5, 0.5);
        app.stage.addChild(this.distortionMineText);

        const teleports = (config as any).teleports ?? 0;
        this.teleportText = new Text({
            text: `🌀 ${teleports}`,
            style: { fontSize: 20, fill: 0xa78bfa, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.teleportText.label = 'TeleportText';
        this.teleportText.anchor.set(0.5, 0.5);
        this.teleportText.visible = config.mode === 'nomad';
        app.stage.addChild(this.teleportText);

        const stamina = (config as any).stamina ?? 0;
        this.staminaText = new Text({
            text: `⚡ ${stamina}`,
            style: { fontSize: 20, fill: 0xfbbf24, fontFamily: 'monospace', fontWeight: 'bold', trim: true },
        });
        this.staminaText.label = 'StaminaText';
        this.staminaText.anchor.set(0.5, 0.5);
        this.staminaText.visible = config.mode === 'nomad' && stamina > 0;
        app.stage.addChild(this.staminaText);

        // In Nomad mode, hide classic-only indicators
        if (config.mode === 'nomad') {
            this.movingMineText.visible = false;
            this.distortionMineText.visible = false;
        }
    }

    private toggleMute() {
        this.applySoundState(this.muted);
        this.storage.setItem('soundEnabled', !this.muted);
    }

    private applySoundState(enabled: boolean) {
        this.muted = !enabled;
        if (enabled) {
            sound.unmuteAll();
            this.volumeText.text = '🔊';
        } else {
            sound.muteAll();
            this.volumeText.text = '🔇';
        }
    }

    public update(board: Board, config: GameConfig) {
        const remaining = board.mineCount - board.flagCount;
        this.mineCountText.text = `💣 ${remaining}`; // show remaining mines
        // this.mineCountText.text = `💣 ${board.mineCount}`; // show actual mine count
        this.shieldText.text = `🛡️ ${board.collectedShields}/${config.shields}`;
        this.magnetText.text = `🧲 ${board.collectedMagnets}/${config.magnets}`;
        this.distortionMineText.text = `💥 ${board.triggeredDistortions}/${config.distortionMines}`;
        this.insightText.text = `👁️ ${board.insightCharges}`;
        this.movingMineText.text = `🔀 ${config.movingMines}`;

        if (config.mutationZone) {
            if (board.mutationZone) {
                const r = board.mutationZone.radius;
                const size = r * 2 + 1;
                this.mutationZoneText.text = `🧬 ${size}×${size}`;
            } else {
                const movesLeft = Math.max(0, 15 - board.moveCount);
                this.mutationZoneText.text = `🧬 ${movesLeft}`;
            }
        }
    }

    public updateNomadTeleports(charges: number) {
        this.teleportText.text = `🌀 ${charges}`;
    }

    public updateNomadStamina(stamina: number) {
        this.staminaText.text = `⚡ ${stamina}`;
        if (stamina <= 3) {
            this.staminaText.style.fill = 0xe53e3e;
        } else if (stamina <= 6) {
            this.staminaText.style.fill = 0xf6ad55;
        } else {
            this.staminaText.style.fill = 0xfbbf24;
        }
    }

    public reset(config: GameConfig) {
        this.timerText.style.fill = 0xffffff;
        this.timerText.text = '⏱ 0:00';
        this.statusText.text = '😀';
        this.mineCountText.text = `💣 ${config.mines}`;
        this.shieldText.text = `🛡️ 0/${config.shields}`;
        this.magnetText.text = `🧲 0/${config.magnets}`;
        this.distortionMineText.text = `💥 0/${config.distortionMines}`;
        this.insightText.text = `👁️ ${config.insights}`;
        this.movingMineText.text = `🔀 ${config.movingMines}`;
        if (config.mutationZone) {
            this.mutationZoneText.text = '🧬 15';
            this.mutationZoneText.visible = true;
        } else {
            this.mutationZoneText.visible = false;
        }

        if (config.mode === 'nomad') {
            this.teleportText.text = `🌀 ${(config as any).teleports ?? 0}`;
            this.teleportText.visible = true;
            const stamina = (config as any).stamina ?? 0;
            this.staminaText.text = `⚡ ${stamina}`;
            this.staminaText.style.fill = 0xfbbf24;
            this.staminaText.visible = stamina > 0;
        } else {
            this.teleportText.visible = false;
            this.staminaText.visible = false;
        }
    }

    public destroy() {
        this.broadcast.off(EVENTS.REGISTRY_ITEM_CHANGED, this.registryListener);
    }

    public layout(
        gridWidth: number, gridHeight: number,
        gridOffsetX: number, gridOffsetY: number,
        headerY: number,
        nomadMode = false,
    ) {
        if (nomadMode) {
            // Nomad: position HUD relative to screen edges, not grid
            const refW = 1920;
            const refH = 1080;
            const topY = 25;
            const bottomY = refH - 10;

            this.mineCountText.position.set(30, topY);
            this.timerText.position.set(refW - 30, topY);
            this.statusText.position.set(refW / 2, topY);
            this.volumeText.position.set(refW - 65, topY + 50);
            this.gameLogo.position.set(refW / 2, topY - 5);
            this.gameLogo.visible = false;
            this.mutationZoneText.visible = this.mutationZoneText.text !== '';

            const nomadIndicators: Text[] = [this.staminaText, this.insightText, this.magnetText, this.shieldText, this.teleportText];
            if (this.mutationZoneText.visible) nomadIndicators.push(this.mutationZoneText);
            const totalW = refW * 0.5;
            const startX = (refW - totalW) / 2;
            const indicatorSpacing = totalW / (nomadIndicators.length + 1);
            nomadIndicators.forEach((t, i) => t.position.set(startX + indicatorSpacing * (i + 1), bottomY));

            return;
        }

        this.mineCountText.position.set(gridOffsetX, headerY);
        this.timerText.position.set(gridOffsetX + gridWidth - 5, headerY);
        this.statusText.position.set(gridOffsetX + (gridWidth / 2) - 2, headerY - 5);
        this.volumeText.position.set(gridOffsetX + gridWidth + 7, gridOffsetY + 13);
        this.mutationZoneText.position.set(gridOffsetX - 9, gridOffsetY + 13);
        this.gameLogo.position.set(gridOffsetX + (gridWidth / 2), headerY - 95 - (this.gameLogo.scale.y - 0.6) * 300);

        const footerY = gridOffsetY + gridHeight + 20;
        // Order: movingMine, insight, magnet, shield, distortion
        const indicators = [this.movingMineText, this.insightText, this.magnetText, this.shieldText, this.distortionMineText];

        // Medium+: all 5 evenly spaced on one row
        const spacing = gridWidth / (indicators.length + 1);
        indicators.forEach((t, i) => t.position.set(gridOffsetX + (spacing * (i + 1)) - 40 + (17 * i), footerY));

        // Teleport text: next to insight in nomad mode
        if (this.teleportText.visible) {
            const nomadIndicators = [this.insightText, this.magnetText, this.shieldText, this.teleportText];
            const nomadSpacing = gridWidth / (nomadIndicators.length + 1);
            nomadIndicators.forEach((t, i) => t.position.set(gridOffsetX + (nomadSpacing * (i + 1)) - 30 + (12 * i), footerY));
        }
    }
}
