import type { Action } from '../../game/GameEngine';
import type { Position } from '../../types/game';
import type { BoardView } from './BoardView';
import { bindClassicZoom } from './ClassicZoom';

interface Handlers {
    act(action: Action, target: Position): void;
    zoom(delta: number): void;
    toggleTeleport(): void;
}

export function bindBoardInput(view: BoardView, handlers: Handlers, signal: AbortSignal) {
    const { grid, minimap, config } = view;
    grid.addEventListener('contextmenu', event => event.preventDefault(), { signal });
    grid.addEventListener('pointerdown', event => {
        const target = view.point(event.target);
        if (!target || event.button > 2) return;
        event.preventDefault();
        const action = event.button === 1 ? 'insight' : event.button === 2 ? 'flag' : 'open';
        handlers.act(action, target);
    }, { signal });

    if (!minimap) {
        if (config.preset === 'massive') bindClassicZoom(view, signal);
        return;
    }
    grid.addEventListener('wheel', event => {
        event.preventDefault();
        if (event.deltaY) handlers.zoom(event.deltaY);
    }, { signal, passive: false });
    window.addEventListener('keydown', event => {
        if (minimap.expanded || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key.toLowerCase() === 't') handlers.toggleTeleport();
    }, { signal });
}
