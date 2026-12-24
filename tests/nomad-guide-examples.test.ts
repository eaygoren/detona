import { describe, expect, it } from 'vitest';
import { NOMAD_PRESETS } from '../src/config/presets';
import { Board } from '../src/game/board/Board';
import { CAMP_COST, CAMP_GAIN, CAMP_RESERVE, CRYSTAL_GAIN } from '../src/game/nomad/Supplies';
import { CellState } from '../src/types/game';
import { tileFor } from '../src/ui/board/CellView';
import { nomadGroups } from '../src/ui/menus/guide/nomad';
import { expeditionMap, fogOfWar, fuzzyZone, minimap, nomadMutation } from '../src/ui/menus/guide/examples/exploration';
import { gettingStarted, routePreview, teleport, tunnels, zoom } from '../src/ui/menus/guide/examples/navigation';
import { campfire, chord, expeditionKit, stamina } from '../src/ui/menus/guide/examples/survival';
import type { ExampleStep } from '../src/ui/menus/guide/examples/types';

const point = (index: number) => ({ x: index % 5, y: Math.floor(index / 5) });

function setup(first: ExampleStep, crystal?: number) {
    const preset = first.counters.some(([icon]) => icon === 'wind') ? NOMAD_PRESETS.medium : NOMAD_PRESETS.small;
    const board = new Board({ ...preset, cols: 5, rows: 4, mines: 2 }, () => .3);
    board.status = 'playing';
    for (const x of [1, 3]) {
        board.cells[0][x].mine = true;
        board.cells[0][x].state = CellState.Flagged;
    }
    board.calculateNumbers();
    if (crystal !== undefined) board.cells[point(crystal).y][point(crystal).x].crystal = true;
    const mode = board.nomad!;
    mode.wind.advance();
    mode.position = point(first.journey!.position);
    mode.trail = first.journey!.trail.map(point);
    if (first.counters[0][0] === 'lightning') mode.stamina = Number(first.counters[0][1]);
    board.floodFill(mode.position.x, mode.position.y);
    return board;
}

describe('Nomad walkthroughs', () => {
    it('provides complete, consistently sized snapshots for every topic', () => {
        for (const topic of nomadGroups.flatMap(group => group.topics)) {
            expect(topic.examples?.length, topic.title).toBeGreaterThan(0);
            for (const { steps } of topic.examples!) {
                const [first] = steps;
                expect(steps.length).toBeGreaterThan(1);
                for (const step of steps) {
                    const cells = step.tiles.flat();
                    expect(step.tiles.length).toBe(first.tiles.length);
                    expect(step.tiles.every(row => row.length === first.tiles[0].length && row.every(Boolean))).toBe(true);
                    expect(step.caption.trim()).toBeTruthy();
                    for (const index of step.highlight) expect(cells[index]).toBeDefined();
                    if (step.sight) expect(step.sight.length).toBe(cells.length);
                    if (!step.journey) continue;
                    for (const index of [step.journey.position, ...step.journey.trail]) {
                        expect(cells[index]).toBeDefined();
                        expect(['flag', 'hidden', 'mine']).not.toContain(cells[index]);
                    }
                    if (step.warp) expect(step.journey.trail).toEqual([]);
                }
            }
        }
    });

    it('starts on the first reveal and keeps zoom independent of the expedition', () => {
        const [blank, first, moved, marked] = gettingStarted[0].steps;
        expect(blank.journey).toBeUndefined();
        expect(first.journey!.position).toBe(blank.highlight[0]);
        expect(first.counters[0][1]).toBe(String(NOMAD_PRESETS.small.stamina));
        expect(marked.journey).toEqual(moved.journey);
        expect(marked.tiles.flat()[moved.highlight[0]]).toBe('flag');
        const { steps } = zoom[0];
        expect(steps.map(s => s.zoom)).toEqual([1, 1.8, 1]);
        for (const step of steps) {
            expect(step.journey).toEqual(steps[0].journey);
            expect(step.tiles).toEqual(steps[0].tiles);
        }
    });

    it('matches real walk plans without committing a step', () => {
        for (const [i, scene] of routePreview.entries()) {
            const first = scene.steps[0];
            const mode = setup(first, i === 1 ? 14 : undefined).nomad!;
            for (const step of scene.steps) {
                expect(step.preview).toEqual(mode.planWalk(step.preview!.target));
                expect(step.journey).toEqual(first.journey);
            }
        }
    });

    it('collects only at a jump destination and spends one charge per jump', () => {
        const [first, aim, skipped, picked] = teleport[0].steps;
        const board = setup(first, 12);
        const mode = board.nomad!;
        mode.charges = 2;
        expect(aim.highlight).toEqual([skipped.journey!.position]);
        for (const step of [skipped, picked]) {
            expect(mode.teleport(point(step.journey!.position))).toBe(true);
            expect(step.counters).toEqual([['lightning', String(mode.stamina)], ['vortex', String(mode.charges)]]);
            expect(step.tiles.flat()[12]).toBe(tileFor(board.cells[2][2], false));
        }
        expect(mode.supplies.collected).toBe(1);
    });

    it('charges for reaching the entrance and crosses to the paired portal for free', () => {
        const [first, revealed, entrance, exit] = tunnels[0].steps;
        const board = setup(first);
        const mode = board.nomad!;
        const a = point(entrance.journey!.position);
        const b = point(exit.journey!.position);
        board.tunnelPairs.push([a, b]);
        for (const p of [a, b]) board.cells[p.y][p.x].tunnel = 1;
        expect(board.reveal(1, 2)).toBe('safe');
        expect(revealed.tiles).toEqual(board.cells.map(row => row.map(cell => tileFor(cell, false))));
        mode.walk(mode.route(a)!);
        expect(mode.stamina).toBe(Number(entrance.counters[0][1]));
        expect(mode.enterTunnel()).toBe(true);
        expect(mode.position).toEqual(b);
        expect(mode.trail).toEqual([]);
        expect(mode.stamina).toBe(Number(exit.counters[0][1]));
    });

    it('contrasts a last step with a saving crystal', () => {
        const [empty, crystal, result] = stamina[0].steps;
        const mode = setup(empty, 12).nomad!;
        expect(mode.planWalk(point(empty.highlight[0]))?.state).toBe('last');
        const plan = mode.planWalk(point(crystal.highlight[0]))!;
        expect(plan.state).toBe('ready');
        mode.walk(plan.route!);
        expect(mode.stamina).toBe(CRYSTAL_GAIN);
        expect(Number(result.counters[0][1])).toBe(mode.stamina);
    });

    it('deducts a kit and restores energy on the free return', () => {
        const [first, built, away, back] = campfire[0].steps;
        const board = setup(first);
        const mode = board.nomad!;
        expect(mode.buildCamp(point(12))).toBe(true);
        expect(Number(built.counters[0][1])).toBe(8 - CAMP_COST);
        expect(mode.stamina).toBe(8 - CAMP_COST);
        mode.walk(mode.route(point(away.journey!.position))!);
        const route = mode.route(point(back.journey!.position))!;
        expect(route.cost).toBe(0);
        mode.walk(route);
        expect(Number(back.counters[0][1])).toBe(mode.stamina);
        expect(board.cells[2][2].campReserve).toBe(CAMP_RESERVE - CAMP_GAIN);
        expect(Number(back.counters[1][1])).toBe(board.cells[2][2].campReserve);
        const kit = expeditionKit[0].steps;
        expect(Number(kit[2].counters[0][1])).toBe(Number(kit[1].counters[1][1]) - 1);
    });

    it('chords in place using the correct flag count for ordinary and mutated clues', () => {
        for (const scene of [chord[0], nomadMutation[0]]) {
            const ready = scene.steps[2];
            const result = scene.steps[3];
            const board = setup(ready);
            board.floodFill(1, 2);
            if (ready.zone) {
                for (let y = 0; y <= 2; y++) for (let x = 1; x <= 3; x++) board.cells[y][x].mutated = true;
            } else board.cells[0][3].state = CellState.Hidden;
            expect(ready.tiles).toEqual(board.cells.map(row => row.map(cell => tileFor(cell, false))));
            const { x, y } = board.nomad!.position!;
            expect(board.chordReveal(x, y)).toBe('safe');
            expect(result.tiles).toEqual(board.cells.map(row => row.map(cell => tileFor(cell, false))));
            expect(result.journey).toEqual(ready.journey);
            expect(Number(result.counters[0][1])).toBe(board.nomad!.stamina);
        }
    });

    it('keeps the same fuzzy clue for both possible underlying mine counts', () => {
        for (const [i, scene] of fuzzyZone.entries()) {
            for (const step of scene.steps) expect(step.tiles.flat()[7]).toBe('fuzzy2');
            expect(scene.steps[2].tiles.flat().filter(t => t === 'flag')).toHaveLength(i === 0 ? 1 : 3);
        }
    });

    it('keeps fog memory, map markers and destination selection independent of playback order', () => {
        const [first, walked, jumped] = fogOfWar[0].steps;
        expect(first.sight).toContain('unknown');
        expect(first.sight![35]).toBe('dim');
        expect(walked.sight![35]).toBe('clear');
        expect(jumped.sight![31]).toBe('memory');
        const map = minimap[0].steps[1].map!.source;
        expect(map.cells[3][2].campReserve).toBe(CAMP_RESERVE);
        expect(map.cells[3][6].crystal).toBe(true);
        expect(map.tunnelPairs).toHaveLength(1);
        const [start, select, change, arrive] = expeditionMap[0].steps;
        expect(select.map!.selected).toEqual({ x: 8, y: 4 });
        expect(change.map!.source.nomad!.position).toEqual(start.map!.source.nomad!.position);
        expect(arrive.map!.source.nomad!.position).toEqual(change.map!.selected);
        expect(arrive.map!.source.nomad!.trail).toEqual([]);
    });

    it.each([
        { title: 'Walking', scenario: 0, energy: [4, 4, 3, 2] },
        { title: 'Trail', scenario: 0, energy: [5, 5, 5, 5, 4] },
        { title: 'Energy Crystal', scenario: 0, crystal: 13, energy: [2, 2, 1, 5] },
        { title: 'Energy Crystal', scenario: 1, crystal: 11, energy: [2, 7, 6] },
        { title: 'Wind', scenario: 0, energy: [6, 4, 3, 3] },
    ])('matches the board for $title scenario $scenario', ({ title, scenario, crystal, energy }) => {
        const topic = nomadGroups.flatMap(group => group.topics).find(topic => topic.title === title)!;
        const { steps } = topic.examples![scenario];
        expect(steps.map(step => Number(step.counters[0][1]))).toEqual(energy);
        const board = setup(steps[0], crystal);
        const mode = board.nomad!;

        for (const [i, step] of steps.entries()) {
            const target = point(step.journey!.position);
            if (i > 0) {
                if (board.cells[target.y][target.x].state === CellState.Hidden) {
                    expect(board.reveal(target.x, target.y)).toBe('safe');
                } else {
                    const plan = mode.planWalk(target)!;
                    expect(plan.state).toBe('ready');
                    expect(plan.route!.steps).toEqual([target]);
                    mode.walk(plan.route!);
                }
            }

            expect(mode.position).toEqual(target);
            expect(mode.trail).toEqual(step.journey!.trail.map(point));
            expect(mode.stamina).toBe(energy[i]);
            expect(step.tiles).toEqual(board.cells.map(row => row.map(cell => tileFor(cell, false))));
            for (const index of step.highlight) expect(step.tiles.flat()[index]).toBeDefined();
            const [icon, value, rotation] = step.counters[1];
            if (icon === 'trail') expect(Number(value)).toBe(mode.trail.length);
            if (icon === 'wind') {
                expect(value).toBe(mode.wind.direction);
                expect(rotation).toBe(90);
            }
            if (crystal !== undefined) {
                expect(icon).toBe('crystal');
                expect(Number(value)).toBe(mode.supplies.collected);
                expect(step.effect === 'pickup').toBe(step.journey!.position === crystal);
            }
        }
    });
});
