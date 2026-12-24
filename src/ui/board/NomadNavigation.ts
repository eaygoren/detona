import type { Board } from '../../game/board/Board';
import type { Position } from '../../types/game';
import type { NomadControls } from '../components/NomadControls';
import { isMobileView } from '../viewport';
import type { BoardView } from './BoardView';
import { RoutePreview } from './RoutePreview';

interface NavigationCommands {
    busy(): boolean;
    walk(target: Position): void;
    teleport(target: Position): void;
}

/** Mouse hover and touch scrubbing share the same read-only planner. */
export class NomadNavigation {
    private readonly preview: RoutePreview;
    private pointer?: number;
    private destination?: Position;

    constructor(private readonly view: BoardView, private readonly board: Board,
        private readonly controls: NomadControls, private readonly commands: NavigationCommands, signal: AbortSignal) {
        this.preview = new RoutePreview(view);
        const { grid, minimap } = view;
        minimap!.bind(commands.teleport, () => commands.busy() || controls.confirming || this.dragging, signal);

        grid.addEventListener('pointerover', event => {
            if (!this.touch(event)) this.show(view.point(event.target));
        }, { signal });
        grid.addEventListener('pointerleave', () => {
            if (!this.dragging) this.clear();
        }, { signal });

        // Only walks defer commitment until release. Reveals, chords and tools keep their normal input.
        grid.addEventListener('pointerdown', event => {
            if (this.dragging) {
                event.stopImmediatePropagation();
                this.clear();
                return;
            }
            if (!this.touch(event) || event.button !== 0 || !this.show(view.point(event.target))) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            this.pointer = event.pointerId;
            grid.setPointerCapture(event.pointerId);
        }, { capture: true, signal });
        const underFinger = (event: PointerEvent) => view.point(document.elementFromPoint(event.clientX, event.clientY));
        grid.addEventListener('pointermove', event => {
            if (this.pointer === event.pointerId) this.show(underFinger(event));
        }, { signal });
        // A fast route drag can otherwise consume the next tap as a scroll stop.
        grid.addEventListener('touchmove', event => {
            if (this.dragging && event.cancelable) event.preventDefault();
        }, { signal, passive: false });
        grid.addEventListener('pointerup', event => {
            if (this.pointer !== event.pointerId) return;
            this.show(underFinger(event));
            const destination = this.destination;
            this.clear();
            if (destination) commands.walk(destination);
        }, { signal });
        const cancel = () => this.clear();
        grid.addEventListener('pointercancel', cancel, { signal });
        grid.addEventListener('lostpointercapture', event => {
            if (event.pointerId === this.pointer) this.clear();
        }, { signal });
        window.addEventListener('blur', cancel, { signal });
        window.addEventListener('resize', cancel, { signal });
    }

    get dragging() { return this.pointer !== undefined; }
    get visible() { return !!this.destination; }

    private touch(event: PointerEvent) {
        return event.pointerType !== 'mouse' || isMobileView();
    }

    private show(point: Position | null) {
        if (point && this.destination?.x === point.x && this.destination.y === point.y) return true;
        const mode = this.board.nomad!;
        const active = !this.commands.busy() && !this.board.gameOver && !this.controls.confirming
            && this.controls.resolve('open') === 'open' && !this.view.minimap!.expanded;
        const plan = active && point ? mode.planWalk(point) : null;
        if (!plan) {
            this.resetDrawing();
            return false;
        }
        this.destination = plan.target;
        this.preview.draw(mode.position!, plan);
        this.controls.preview(plan, !!this.board.cells[plan.target.y][plan.target.x].tunnel);
        this.view.minimap!.preview(plan);
        return true;
    }

    private resetDrawing() {
        if (!this.destination) return;
        this.destination = undefined;
        this.preview.clear();
        this.controls.preview(null);
        this.view.minimap!.preview(null);
    }

    clear() {
        this.pointer = undefined;
        this.resetDrawing();
    }
}
