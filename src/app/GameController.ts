import type { Scope } from '../core/Scope';
import { onDevModeChange } from '../dev/devMode';
import type { Services } from './Services';
import { GameEngine, type Action, type Outcome } from '../game/GameEngine';
import { AnimationManager } from '../effects/AnimationManager';
import { BoardEffects } from '../effects/BoardEffects';
import { NomadFeedback } from '../effects/NomadFeedback';
import { BoardView } from '../ui/board/BoardView';
import { bindBoardInput } from '../ui/board/BoardInput';
import { bindMobileInput, mobileAction } from '../ui/board/MobileInput';
import type { Camera } from '../ui/board/Camera';
import { NomadNavigation } from '../ui/board/NomadNavigation';
import { HUD } from '../ui/components/HUD';
import { NomadControls } from '../ui/components/NomadControls';
import { Tooltip } from '../ui/components/Tooltip';
import { bindNomadLayout } from '../ui/components/NomadLayout';
import { CellState, type GameConfig, type Position } from '../types/game';
import type { AchievementMeta } from '../types/player';

export class GameController {
    private readonly engine: GameEngine;
    private readonly view: BoardView;
    private readonly hud: HUD;
    private readonly tooltip: Tooltip;
    private readonly effects?: BoardEffects;
    private readonly camera?: Camera;
    private busy = false;
    private readonly nomadControls?: NomadControls;
    private readonly feedback?: NomadFeedback;
    private readonly unlocked: AchievementMeta[] = [];
    private readonly navigation?: NomadNavigation;
    private timerId?: number;

    constructor(root: HTMLElement, config: GameConfig, private readonly services: Services,
        scope: Scope, reset: () => void, back: () => void) {
        const { events, audio, storage } = services;
        const { signal } = scope;
        this.engine = new GameEngine(config, events);
        const board = this.engine.board;
        const animations = new AnimationManager(scope);
        const effectsEnabled = storage.getItem('effectsEnabled');
        this.view = new BoardView(root, config, signal, effectsEnabled);
        if (import.meta.env.DEV) {
            onDevModeChange(() => this.render(), signal);
        }
        this.hud = new HUD(root, board, this.engine.timer, signal);
        if (effectsEnabled) this.effects = new BoardEffects(this.view, this.hud, animations);
        this.tooltip = new Tooltip(root);
        const restart = () => {
            if (board.status === 'ready') return;
            audio.play('start');
            reset();
        };
        const menu = () => {
            audio.play('ui-click');
            audio.play('ui-close');
            back();
        };
        const zoom = (delta: number) => {
            this.navigation?.clear();
            if (!this.busy) this.camera?.changeZoom(delta, board.nomad?.position ?? null);
        };
        if (board.nomad) {
            scope.onDispose(events.on('achievementUnlocked', item => this.unlocked.push(item)));
            this.nomadControls = new NomadControls(root, board, this.view.minimap!, {
                act: (action, target, confirmed) => this.act(action, target, confirmed),
                zoom, restart, menu, refresh: () => this.render(), busy: () => this.busy,
            }, signal);
            this.camera = bindNomadLayout({
                root, view: this.view, controls: this.nomadControls, tooltip: this.tooltip,
            }, animations, signal);
            if (effectsEnabled) this.feedback = new NomadFeedback(root, this.view, this.nomadControls, board.nomad);
            this.navigation = new NomadNavigation(this.view, board, this.nomadControls, {
                busy: () => this.busy,
                walk: target => this.act('open', target),
                teleport: target => this.act('teleport', target),
            }, signal);
        }
        this.hud.updateSound(storage.getItem('soundEnabled'));
        scope.onDispose(events.on('soundChanged', enabled => this.hud.updateSound(enabled)));
        scope.onDispose(() => {
            clearInterval(this.timerId);
            this.effects?.setDistortion(false);
            for (const animation of root.getAnimations({ subtree: true })) animation.cancel();
        });
        this.hud.sound.addEventListener('click', () => services.toggleSound(), { signal });
        this.hud.status.addEventListener('click', restart, { signal });
        this.hud.back.addEventListener('pointerenter', () => audio.play('ui-hover'), { signal });
        this.hud.back.addEventListener('click', menu, { signal });
        bindBoardInput(this.view, {
            act: (action, target) => this.act(action, target),
            zoom,
            toggleTeleport: () => this.nomadControls?.toggleTeleport(),
        }, signal);
        const controls = this.hud.mobile;
        if (controls) {
            bindMobileInput(this.view, controls, {
                preview: target => this.view.showPreview(board.magnetActive && !board.gameOver ? target : null),
                commit: (target, held, cell) => {
                    const revealed = board.cells[target.y][target.x].state === CellState.Revealed;
                    const action = mobileAction(controls.tool, revealed, held);
                    if (action && this.act(action, target)) {
                        if (action === 'insight') controls.usedInsight();
                    } else if (revealed) {
                        this.tooltip.show(this.view.hint(board, target), cell, true);
                    }
                },
            }, signal);
            root.addEventListener('pointerdown', () => {
                if (controls.active) this.tooltip.hide();
            }, { capture: true, signal });
            root.addEventListener('click', event => {
                if (!controls.active || !(event.target instanceof HTMLElement)) return;
                const stat = event.target.closest<HTMLElement>('.classic-stat');
                if (stat) this.tooltip.show(stat.dataset.hint ?? '', stat);
            }, { signal });
            window.addEventListener('resize', () => this.tooltip.hide(), { signal });
        }
        root.addEventListener('pointerover', event => {
            if (controls?.active) return;
            if (this.navigation && (this.navigation.visible || this.navigation.dragging || event.pointerType === 'touch')) {
                this.tooltip.hide();
                this.view.showPreview(null);
                return;
            }
            if (!(event.target instanceof HTMLElement)) return;
            const point = this.view.point(event.target);
            const hint = point ? this.view.hint(board, point) : event.target.dataset.hint;
            this.tooltip.show(hint ?? '', event.target, !!point);
            this.view.showPreview(board.magnetActive && !board.gameOver ? point : null);
        }, { signal });
        root.addEventListener('pointerleave', () => {
            if (controls?.active) return;
            this.view.showPreview(null);
            this.tooltip.hide();
        }, { signal });
        audio.music('theme');
        this.render();
    }

    private render(origin?: Position) {
        const { board, timer } = this.engine;
        this.navigation?.clear();
        this.view.render(board, this.nomadControls?.targeting ?? false, origin);
        this.nomadControls?.update();
        this.hud.update(board);
        this.hud.updateClock(timer);
    }

    private updateTimer() {
        const { timer } = this.engine;
        if (!timer.running) {
            clearInterval(this.timerId);
            return;
        }
        if (this.timerId !== undefined) return;
        this.timerId = window.setInterval(() => {
            const timeout = this.engine.tick();
            if (timeout) this.present(timeout);
            else this.hud.updateClock(timer);
        }, 100);
    }

    private act(action: Action, target: Position, confirmed = false) {
        if (this.busy) return false;
        const controls = this.nomadControls;
        if (controls) {
            this.navigation?.clear();
            if (this.engine.board.gameOver) {
                if (action === 'open' && !controls.confirming) this.camera?.inspect(target);
                return false;
            }
            action = controls.resolve(action);
            if (action === 'open' && !confirmed && controls.confirmWalk(target)) {
                this.tooltip.hide();
                return false;
            }
        }
        const outcome = this.engine.act(action, target);
        if (!outcome) {
            controls?.rejected(action, target);
            return false;
        }
        this.tooltip.hide();
        controls?.accepted(action);
        this.updateTimer();

        if (action === 'insight' && outcome.result !== 'timeout') {
            this.busy = true;
            this.services.audio.play('vision', 1.5);
            const reveal = () => {
                this.busy = false;
                if (this.engine.board.status === 'lost') return;
                this.services.audio.play(outcome.result === 'insightMine' ? 'radar' : 'reveal');
                this.present(outcome, target);
            };
            if (this.effects) this.effects.insight(target, reveal);
            else reveal();
        } else if (outcome.path && this.camera) {
            this.busy = true;
            const pickups = outcome.energy?.pickups;
            // On a tunnel walk the engine is already at the exit. The walk ends at the entrance.
            const destination = this.engine.board.cells[target.y][target.x];
            this.camera.walk(outcome.path, destination, () => this.present(outcome), pickups?.length ? step => {
                const item = pickups.find(p => p.x === step.x && p.y === step.y);
                if (item) this.feedback?.collect(item);
            } : undefined);
        } else {
            this.present(outcome, target);
        }
        return true;
    }

    private present(outcome: Outcome, origin?: Position) {
        const { board, timer } = this.engine;
        const { result, mutationChanged, mineDelta } = outcome;
        const { audio } = this.services;
        this.busy = false;
        this.nomadControls?.report(outcome);
        if (mutationChanged) audio.play('mutation', 1.5);
        if (mineDelta) this.effects?.mineChange(mineDelta);
        if (board.gameOver) this.updateTimer();

        if (result === 'exhausted') {
            this.nomadControls?.exhausted();
            audio.music();
        } else if (board.status === 'lost') {
            if (timer.countdown) audio.music(result === 'timeout' ? 'theme' : undefined);
            audio.play('explosion');
            this.effects?.shake(6, 40, 8);
        } else if (result === 'win') {
            audio.music('theme');
            audio.play('win');
            this.effects?.setDistortion(false);
            this.effects?.pulse(true);
        } else if (result === 'distortion') {
            audio.music('countdown');
            audio.play('glitch');
            this.effects?.setDistortion(true);
            this.effects?.shake(3, 60, 4, true);
        } else if (result === 'magnet' || result === 'shield' || result === 'nomadCamp' ||
            outcome.crystals || outcome.recovered) {
            audio.play('collect');
            if (result === 'magnet' || result === 'shield') this.effects?.pulse();
        } else if (result === 'shielded') {
            audio.play('shield');
            this.effects?.shake(4, 50, 6);
        } else if (result === 'magnetPulse') {
            audio.play('radar', 1.5);
            this.effects?.shake(3, 40, 4);
        } else if (result === 'safe') {
            audio.play('reveal');
        }

        const show = () => {
            this.render(origin);
            this.feedback?.play(outcome);
        };
        if (this.camera && board.nomad?.position) {
            if (result === 'nomadTunnel' || result === 'nomadTeleport') {
                const tunnel = result === 'nomadTunnel';
                audio.play(tunnel ? 'tunnel' : 'teleport');
                this.busy = true;
                this.camera.warp(board.nomad.position, tunnel, show, () => { this.busy = false; });
                return;
            } else if (!outcome.path) this.camera.focus(board.nomad.position);
        }
        show();
        if (outcome.expedition) this.nomadControls?.finish(outcome.expedition, this.unlocked);
    }
}
