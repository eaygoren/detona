import { afterEach, describe, expect, it, vi } from 'vitest';
import { Scope } from '../src/core/Scope';
import { NOMAD_PRESETS, PRESETS } from '../src/config/presets';
import { AnimationManager } from '../src/effects/AnimationManager';
import { bindBoardInput } from '../src/ui/board/BoardInput';
import type { BoardView } from '../src/ui/board/BoardView';

afterEach(() => vi.unstubAllGlobals());

describe('round disposal', () => {
    it('binds T only in the current Nomad round and ignores repeat keydown events', () => {
        const keyboard = new EventTarget();
        vi.stubGlobal('window', keyboard);
        function press(key: string, repeat = false) {
            keyboard.dispatchEvent(Object.assign(new Event('keydown'), { key, repeat }));
        }
        function mount(nomad: boolean) {
            const scope = new Scope();
            const toggleTeleport = vi.fn();
            const view = {
                config: nomad ? NOMAD_PRESETS.small : PRESETS.small,
                grid: new EventTarget(),
                minimap: nomad ? { node: new EventTarget() } : undefined,
            } as unknown as BoardView;
            bindBoardInput(view, { act: vi.fn(), zoom: vi.fn(), toggleTeleport }, scope.signal);
            return { scope, toggleTeleport };
        }
        const first = mount(true);
        press('t');
        press('t', true);
        first.scope.dispose();
        const second = mount(true);
        press('T');
        second.scope.dispose();
        const classic = mount(false);
        press('t');
        expect(first.toggleTeleport).toHaveBeenCalledOnce();
        expect(second.toggleTeleport).toHaveBeenCalledOnce();
        expect(classic.toggleTeleport).not.toHaveBeenCalled();
        classic.scope.dispose();
    });

    it('cancels unfinished GSAP work without invoking stale completion callbacks', () => {
        const scope = new Scope();
        const complete = vi.fn();
        const animations = new AnimationManager(scope);
        const timeline = animations.timeline(complete).to({ x: 0 }, { x: 1, duration: 1 });
        expect(timeline.parent).toBeTruthy();
        scope.dispose();
        scope.dispose();
        expect(timeline.parent).toBeNull();
        expect(complete).not.toHaveBeenCalled();
    });
});
