import { afterEach, describe, expect, it, vi } from 'vitest';
import { Grid } from '../src/game/board/Grid';
import { GameTimer } from '../src/game/GameTimer';
import { triggerMagneticPulse } from '../src/game/mechanics/SpecialCells';
import { CellState } from '../src/types/game';
import { tileFor } from '../src/ui/board/CellView';
import { ExamplePlayer } from '../src/ui/menus/guide/examples/ExamplePlayer';
import { distortionMines, insight, magnets, movingMines } from '../src/ui/menus/guide/examples/classic';
import { basics, mutationZone, shields } from '../src/ui/menus/guide/examples/shared';
import { general } from '../src/ui/menus/guide/general';

describe('guide playback', () => {
    afterEach(() => vi.useRealTimers());

    it('holds the last frame, then replays from the beginning with just one clock', () => {
        vi.useFakeTimers();
        const player = new ExamplePlayer(movingMines[0].steps, vi.fn());
        player.restart(true);
        player.play();
        expect(vi.getTimerCount()).toBe(1);
        vi.runAllTimers();
        expect(player.index).toBe(3);
        expect(player.playing).toBe(false);
        player.play();
        expect(player.index).toBe(0);
        expect(vi.getTimerCount()).toBe(1);
        player.dispose();
        expect(vi.getTimerCount()).toBe(0);
    });

    it('resumes the remaining interval and cancels playback on manual navigation', () => {
        vi.useFakeTimers();
        const player = new ExamplePlayer([{}, {}, {}, {}], vi.fn());
        player.restart(false);
        expect(vi.getTimerCount()).toBe(0);
        player.play();
        vi.advanceTimersByTime(1400);
        player.pause();
        vi.advanceTimersByTime(6000);
        expect(player.index).toBe(0);
        player.play();
        vi.advanceTimersByTime(1000);
        expect(player.index).toBe(1);
        player.seek(99);
        expect(player.index).toBe(3);
        player.seek(-1);
        vi.runAllTimers();
        expect(player.index).toBe(0);
        expect(player.playing).toBe(false);
    });

    it('uses the authored pace, freezes progress and resumes only the unused part of each step', () => {
        vi.useFakeTimers();
        const player = new ExamplePlayer([
            { pace: 'movement' }, {}, { pace: 'complex' }, { pace: 'calculation' }, {},
        ], vi.fn());
        player.restart(true);
        for (const [index, ms] of [1800, 2400, 3200, 3600].entries()) {
            expect(player.index).toBe(index);
            expect(player.duration).toBe(ms);
            expect(player.elapsedMs).toBe(0);
            vi.advanceTimersByTime(ms / 2);
            player.toggle();
            vi.advanceTimersByTime(ms);
            expect(player.elapsedMs).toBe(ms / 2);
            expect(vi.getTimerCount()).toBe(0);
            player.toggle();
            vi.advanceTimersByTime(ms / 2 - 1);
            expect(player.index).toBe(index);
            vi.advanceTimersByTime(1);
        }
        expect(player.finished).toBe(true);
        expect(player.elapsedMs).toBe(player.duration);
        expect(vi.getTimerCount()).toBe(0);
        player.toggle();
        expect(player.index).toBe(0);
        expect(player.elapsedMs).toBe(0);
        player.dispose();
    });

    it('resets time when jumping to a different pace or restarting mid-step', () => {
        vi.useFakeTimers();
        const player = new ExamplePlayer(distortionMines[1].steps, vi.fn());
        player.play();
        vi.advanceTimersByTime(1750);
        player.seek(3);
        expect(player.playing).toBe(false);
        expect(player.elapsedMs).toBe(0);
        expect(player.duration).toBe(1800);
        player.play();
        vi.advanceTimersByTime(900);
        player.restart(true);
        expect(player.duration).toBe(3600);
        expect(player.elapsedMs).toBe(0);
        vi.advanceTimersByTime(3599);
        expect(player.index).toBe(0);
        expect(vi.getTimerCount()).toBe(1);
        player.dispose();
    });

    it('cannot advance a discarded scene', () => {
        vi.useFakeTimers();
        const changed = vi.fn();
        const player = new ExamplePlayer(basics[0].steps, changed);
        player.play();
        player.dispose();
        vi.runAllTimers();
        expect(changed).toHaveBeenCalledOnce();
    });
});

describe('General guide examples', () => {
    it('offers examples for all General topics and marks only the two Classic mine mechanics as exclusive', () => {
        for (const topic of general.topics) {
            const exclusive = topic.title === 'Moving Mines' || topic.title === 'Distortion Mines';
            expect(topic.scope).toBe(exclusive ? 'classic' : 'both');
            expect(topic.examples?.length).toBeGreaterThan(0);
        }
    });

    it('reveals a corner, flags the only covered neighbor and chords without disturbing that flag', () => {
        const [start, revealed, marked, chord, opened] = basics[0].steps;
        expect(start.tiles[0][0]).toBe('hidden');
        expect(revealed.tiles[0].slice(0, 2)).toEqual(['normal1', 'hidden']);
        expect(marked.tiles[0][1]).toBe('flag');
        expect(chord.tiles.flat()[chord.highlight[0]]).toBe('normal1');
        expect(opened.tiles[0][1]).toBe('flag');
        const changed = opened.tiles.flat().flatMap((tile, i) => tile !== chord.tiles.flat()[i] ? [i] : []);
        expect(changed).toEqual([10, 11]);
        expect(opened.tiles[2].slice(0, 2)).toEqual(['normal1', 'normal2']);
    });

    it('consumes the shield and removes one mine from the neighboring clues', () => {
        const [, pickup, guarded, hit, result] = shields[0].steps;
        expect(pickup.tiles.flat()[pickup.highlight[0]]).toBe('shield');
        expect(guarded.counters).toEqual([['shield', '1'], ['board-mine', '3']]);
        expect(hit.counters).toEqual([['shield', '0'], ['board-mine', '2']]);
        expect(hit.highlight).toEqual([guarded.hiddenMine]);
        expect(result.tiles.flat()[hit.highlight[0]]).toBe('normal1');
        const before = guarded.tiles.flat();
        const after = result.tiles.flat();
        for (const i of result.highlight) {
            expect(after[i]).toBe('normal' + (Number(before[i].slice('normal'.length)) - 1));
        }
    });

    it.each([[0, 8, 2], [1, 3, 1]])('uses the actual neighbor count in mutation scenario %i', (index, count, mines) => {
        const [before, activated, neighbors, answer] = mutationZone[index].steps;
        const center = before.highlight[0];
        expect(before.tiles.flat()[center]).toBe('normal' + mines);
        expect(activated.tiles.flat()[center]).toBe('mutated' + (count - mines));
        expect(neighbors.highlight).toHaveLength(count);
        expect(neighbors.highlight).not.toContain(center);
        expect(answer.counters[0][1]).toBe(`${count} − ${count - mines} = ${mines}`);
        expect(answer.zone?.radius).toBe(1);
    });

    it('uses complete, consistently sized snapshots with valid highlights', () => {
        for (const topic of general.topics) {
            for (const scene of topic.examples ?? []) {
                const first = scene.steps[0].tiles;
                for (const { tiles, highlight, hiddenMine, caption } of scene.steps) {
                    expect(tiles).toHaveLength(first.length);
                    expect(tiles.every(row => row.length === first[0].length && row.every(Boolean))).toBe(true);
                    const cells = tiles.flat();
                    for (const index of highlight) expect(cells[index]).toBeDefined();
                    if (hiddenMine !== undefined) expect(['hidden', 'flag']).toContain(cells[hiddenMine]);
                    expect(caption.trim()).not.toBe('');
                }
            }
        }
    });

    it('shows the mine leaving its flag while the magnet stays pinned', () => {
        const [before, , after, end] = movingMines[0].steps;
        expect(before.tiles.flat()[before.hiddenMine!]).toBe('flag');
        expect(after.tiles.flat()[after.hiddenMine!]).toBe('hidden');
        expect(after.hiddenMine).not.toBe(before.hiddenMine);
        for (const fixed of ['flag', 'marked']) {
            expect(after.tiles.flat().indexOf(fixed)).toBe(before.tiles.flat().indexOf(fixed));
        }
        for (const i of end.highlight) expect(end.tiles.flat()[i]).not.toBe(before.tiles.flat()[i]);
    });

    it('shows pickup only on direct reveal and keeps the scan target covered', () => {
        const [pickup, scan] = magnets;
        expect(pickup.steps[1].counters[0][1]).toBe('0');
        expect(pickup.steps[3].counters[0][1]).toBe('Ready');
        const target = scan.steps[0].highlight[0];
        const last = scan.steps[scan.steps.length - 1].tiles.flat();
        expect(last[target]).toBe('hidden');
        expect(last.filter(tile => tile === 'marked')).toHaveLength(1);
    });

    it('shows the real scan skipping the flagged mine inside the target area', () => {
        const [start, pulse, pinned, end] = magnets[1].steps;
        // Pick the last candidate so the right-hand mine would win if flags were ignored.
        const grid = new Grid(5, 4, () => 0.99);
        grid.cells[0][2].mine = grid.cells[0][4].mine = grid.cells[3][2].mine = true;
        grid.cells[0][4].state = CellState.Flagged;
        grid.calculateNumbers();
        grid.floodFill(1, 1);
        grid.floodFill(2, 1);
        grid.floodFill(2, 2);
        const snapshot = () => grid.cells.map(row => row.map(cell => tileFor(cell, false)));
        expect(start.tiles).toEqual(snapshot());
        expect(pulse.tiles).toEqual(start.tiles);
        expect(pulse.actionCell).toBe(8);
        triggerMagneticPulse(grid, 3, 1);
        expect(grid.cells[0][4].magnetMarked).toBe(false);
        expect(grid.cells[0][2].magnetMarked).toBe(true);
        expect(pinned.tiles).toEqual(snapshot());
        expect(end.tiles).toEqual(pinned.tiles);
    });

    it('shows a charge spent and a new mine for both Insight outcomes', () => {
        const [start, , extra] = insight[1].steps;
        expect(start.tiles.flat()[extra.hiddenMine!]).toBe('flag');
        expect(extra.tiles.flat()[extra.hiddenMine!]).toBe('flag');
        for (const { steps } of insight) {
            const [start, checked, added] = steps;
            expect(checked.counters[0]).toEqual(['eye', '0']);
            expect(Number(added.counters[1][1])).toBe(Number(start.counters[1][1]) + 1);
            expect(added.hiddenMine).not.toBe(start.highlight[0]);
        }
    });

    it('matches the game clock for hits, bonuses, magnet pause and timeout', () => {
        let now = 0;
        const timer = new GameTimer(() => now);
        const [hit, survival] = distortionMines;
        const verify = (scene: typeof hit, step: number) => {
            expect(scene.steps[step].counters[0][1]).toBe('00:' + String(timer.seconds).padStart(2, '0'));
        };
        timer.start();
        timer.apply('distortion', false);
        verify(hit, 1);
        now += 1000;
        verify(hit, 2);
        timer.apply('safe', true);
        verify(hit, 3);
        timer.apply('distortion', false);
        verify(hit, 4);
        now += 23000;
        timer.apply('safe', false);
        verify(survival, 0);
        timer.apply('shield', false);
        verify(survival, 1);
        timer.apply('magnet', false);
        now += 5000;
        verify(survival, 2);
        timer.resume();
        now += 1000;
        verify(survival, 3);
        now += 23000;
        verify(survival, 4);
    });
});
