import type { Board } from '../../game/board/Board';
import { reducedMotion } from '../motion';
import type { Action, Outcome } from '../../game/GameEngine';
import { CellState, type Position } from '../../types/game';
import { element } from '../dom';
import { icon } from '../icon';
import type { WalkPlan } from '../../game/modes/NomadMode';
import type { Minimap } from '../board/Minimap';
import { MAX_ZOOM } from '../board/NomadFraming';
import { NomadDesktop } from './NomadDesktop';
import { NomadMobile } from './NomadMobile';
import { nomadButton as button } from './NomadPanels';
import type { NomadLayoutKind } from '../viewport';
import { RouteSummary } from './RouteSummary';
import { ExpeditionPanel } from './ExpeditionPanel';
import { ExpeditionSummary } from './ExpeditionSummary';
import type { ExpeditionReport } from '../../game/nomad/ExpeditionStats';
import type { AchievementMeta } from '../../types/player';
import { CAMP_COST } from '../../game/nomad/Supplies';

interface Commands {
    act(action: Action, target: Position, confirmed?: boolean): void;
    zoom(delta: number): void;
    restart(): void;
    menu(): void;
    refresh(): void;
    busy(): boolean;
}

type Tool = Exclude<Action, 'chord' | 'camp'>;

export class NomadControls {
    private panels?: NomadDesktop | NomadMobile;
    private readonly summary = new RouteSummary();
    private readonly zoom = element('div', 'nomad-zoom');
    private readonly fit = button('1.0×', () => this.commands.zoom(0));
    private readonly minus = button('−', () => this.commands.zoom(1));
    private readonly plus = button('+', () => this.commands.zoom(-1));
    private readonly kit: ExpeditionPanel;
    private ending?: ExpeditionSummary;
    private readonly bar = element('div', 'nomad-tools');
    private readonly feedback = element('div', 'nomad-feedback');
    private readonly dialog = element('dialog', 'nomad-warning');
    private readonly tools = {
        open: button('Reveal', () => this.select('open')),
        flag: button('Flag', () => this.select('flag')),
        insight: button('Insight', () => this.select('insight')),
        teleport: button('Teleport', () => this.toggleTeleport()),
    };
    private readonly chord = button('Chord', () => {
        const pos = this.board.nomad!.position;
        if (pos) this.commands.act('chord', pos);
    });
    private selected: Tool = 'open';
    private pending?: Position;
    private timeout?: number;

    constructor(private readonly root: HTMLElement, private readonly board: Board, private readonly minimap: Minimap,
        private readonly commands: Commands, private readonly signal: AbortSignal) {
        this.tools.open.prepend(icon('compass'));
        this.tools.flag.prepend(icon('board-flag'));
        this.tools.insight.prepend(icon('eye'));
        this.tools.teleport.prepend(icon('vortex'));
        this.tools.teleport.dataset.key = 'T';
        this.tools.teleport.setAttribute('aria-label', 'Teleport');
        this.chord.prepend(icon('lightning'));
        this.bar.append(...Object.values(this.tools), this.chord);
        const { zoom } = this;
        this.minus.setAttribute('aria-label', 'Zoom out');
        this.plus.setAttribute('aria-label', 'Zoom in');
        this.fit.setAttribute('aria-label', 'Fit board');
        this.fit.title = 'Fit board';
        zoom.append(this.minus, this.fit, this.plus);
        this.feedback.setAttribute('role', 'status');
        this.dialog.setAttribute('aria-label', 'Last stamina');
        const cancel = button('Cancel', () => this.dialog.close());
        const proceed = button('Walk anyway', () => {
            const target = this.pending;
            this.dialog.close();
            if (target) commands.act('open', target, true);
        });
        this.dialog.append(icon('lightning'), element('h2', '', 'Last stamina'),
            element('p', '', 'This walk will use all your stamina and end the game.'), cancel, proceed);
        root.append(this.bar, zoom, this.feedback, this.dialog, this.summary.node);
        this.kit = new ExpeditionPanel(root, board, commands.busy, () => {
            const pos = board.nomad!.position;
            if (pos) commands.act('camp', pos);
        }, signal);
        signal.addEventListener('abort', () => {
            clearTimeout(this.timeout);
            this.dialog.close();
        }, { once: true });
    }

    get targeting() { return this.selected === 'teleport'; }
    get meter() { return this.panels!.meter; }
    get arrow() { return this.panels!.arrow; }
    get confirming() { return this.dialog.open || this.kit.open || !!this.ending?.active; }

    finish(report: ExpeditionReport, unlocked: readonly AchievementMeta[]) {
        if (this.ending) return;
        this.kit.trigger.disabled = true;
        this.ending = new ExpeditionSummary(this.root, this.commands, this.signal);
        void this.ending.present(report, this.board.config, this.bar, unlocked);
    }

    setLayout(kind: NomadLayoutKind) {
        this.panels?.arrow.cancel();
        this.panels?.remove();
        const slots = { map: this.minimap.panel, zoom: this.zoom, kit: this.kit.trigger, summary: this.summary.node };
        this.panels = kind === 'desktop' ? new NomadDesktop(this.root, this.board, slots)
            : new NomadMobile(this.root, this.board, {
                ...slots, feedback: this.feedback, insight: this.tools.insight, teleport: this.tools.teleport,
            }, kind);
        this.showZoom(1);
    }

    showZoom(zoom: number) {
        if (!this.panels) return;
        const precision = this.panels instanceof NomadMobile && Number.isInteger(zoom) ? 0 : 1;
        this.fit.textContent = zoom.toFixed(precision) + '×';
        this.minus.disabled = zoom <= 1.0001;
        this.plus.disabled = zoom >= MAX_ZOOM;
    }

    preview(plan: WalkPlan | null, tunnel = false) {
        const remaining = this.panels?.meter.preview(plan);
        const portrait = this.panels instanceof NomadMobile && this.panels.orientation === 'portrait';
        this.summary.update(plan, tunnel, portrait ? remaining : undefined);
    }

    private select(tool: Tool) {
        if (this.commands.busy() || this.confirming || this.tools[tool].disabled) return;
        this.selected = tool;
        this.commands.refresh();
    }

    toggleTeleport() {
        this.select(this.targeting ? 'open' : 'teleport');
    }

    resolve(action: Action): Action {
        return action === 'open' ? this.selected : action;
    }

    /** Only the UI requests confirmation. The engine always resolves a committed walk atomically. */
    confirmWalk(target: Position): boolean {
        const mode = this.board.nomad!;
        if (mode.planWalk(target)?.state !== 'last') return false;
        this.pending = target;
        this.dialog.showModal();
        return true;
    }

    private message(text: string, persistent = false) {
        clearTimeout(this.timeout);
        this.feedback.textContent = text;
        if (text && !persistent) this.timeout = window.setTimeout(() => { this.feedback.textContent = ''; }, 1600);
    }

    rejected(action: Action, { x, y }: Position) {
        if (this.board.gameOver) return;
        const mode = this.board.nomad!;
        if (action === 'teleport') this.message('Choose another revealed cell');
        else if (mode.standingAt(x, y)) this.message('Match the flags to chord here');
        else if (action === 'open' && this.board.cells[y]?.[x]?.state === CellState.Revealed) this.message('No open path');
        else if (!mode.position) this.message('Reveal a cell first');
        else if (!mode.adjacent(x, y)) this.message('Move closer first');
    }

    accepted(action: Action) {
        if (action === 'teleport' || action === 'insight' || action === 'camp' || this.board.gameOver) this.selected = 'open';
        this.message('');
    }

    report(outcome: Outcome) {
        const messages: string[] = [];
        if (outcome.result === 'noStamina') {
            messages.push('Not enough stamina');
            if (!reducedMotion()) {
                this.meter.track.animate([{ opacity: .3 }, { opacity: 1 }],
                    { duration: 150, iterations: 4, direction: 'alternate' });
            }
        }
        if (outcome.result === 'nomadCamp') messages.push(`Campfire · −${CAMP_COST} stamina · +1 sight`);
        if (outcome.crystals) messages.push(outcome.crystals === 1 ? 'Crystal' : `${outcome.crystals} crystals`);
        if (outcome.recovered) messages.push(`+${outcome.recovered} stamina`);
        else if (outcome.crystals) messages.push('Stamina full');
        if (outcome.windChanged) messages.push('Wind ' + this.board.nomad!.wind.direction);
        if (messages.length) this.message(messages.join(' · '));
    }

    exhausted() {
        this.root.classList.add('exhausted');
        this.message('Exhausted', true);
    }

    update() {
        this.kit.update();
        this.panels?.update();
        const { board, tools } = this;
        const mode = board.nomad!;
        const pos = mode.position;
        tools.open.disabled = board.gameOver;
        tools.flag.disabled = board.gameOver || !pos;
        tools.insight.disabled = board.gameOver || !board.insightCharges;
        tools.teleport.disabled = board.gameOver || !pos || !mode.charges;
        this.chord.disabled = !pos || !board.canChord(pos.x, pos.y);
        const cell = pos && board.cells[pos.y][pos.x];
        this.chord.classList.toggle('risky', !!cell?.fuzzy && !cell.mutated && !this.chord.disabled);
        for (const [key, tool] of Object.entries(tools)) {
            tool.setAttribute('aria-pressed', String(this.selected === key));
        }
    }
}
