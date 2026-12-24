import { describe, expect, it } from 'vitest';
import { cellCue, counterCue, interactionCell, interactionCue } from '../src/ui/menus/guide/examples/ExampleFeedback';
import { distortionMines, insight, magnets, movingMines } from '../src/ui/menus/guide/examples/classic';
import { campfire, chord, energyCrystal, routePreview, stamina, teleport, trail, tunnels } from '../src/ui/menus/guide/examples/nomad';
import { general } from '../src/ui/menus/guide/general';
import { nomadGroups } from '../src/ui/menus/guide/nomad';

describe('guide interaction cues', () => {
    it('keeps the action inside the board and distinct from the cells it exposes', () => {
        for (const group of [general, ...nomadGroups]) {
            for (const topic of group.topics) {
                for (const scene of topic.examples ?? []) {
                    scene.steps.forEach((step, i) => {
                        if (!i) return;
                        const action = interactionCell(step, scene.steps[i - 1]);
                        if (step.effect === 'chain') expect(action).toBeDefined();
                        if (action !== undefined) expect(step.tiles.flat()[action]).toBeDefined();
                    });
                }
            }
        }
        const [start, exposed] = magnets[0].steps;
        expect(interactionCell(exposed, start)).toBe(5);
        expect(exposed.highlight).toEqual([6]);
        const [, , ready, opened] = chord[0].steps;
        expect(interactionCell(opened, ready)).toBe(6);
        expect(opened.highlight).toEqual([0, 2]);
    });

    it('does not show taps on automatic movement, route previews or mine spawns', () => {
        const [, , entered, exited] = tunnels[0].steps;
        expect(interactionCell(exited, entered)).toBeUndefined();
        const [start, target] = routePreview[0].steps;
        expect(interactionCell(target, start)).toBeUndefined();
        const [, result, extra] = insight[0].steps;
        expect(interactionCell(extra, result)).toBeUndefined();
        const [, aim, moved] = movingMines[0].steps;
        expect(interactionCell(moved, aim)).toBe(0);
        expect(cellCue(moved, moved.hiddenMine!)).toBe('danger');
        expect(cellCue(moved, 12)).toBe('detail');
    });

    it('distinguishes a target, danger, teleport and free retrace', () => {
        const [risk, safe] = stamina[0].steps;
        expect(cellCue(risk, 10)).toBe('danger');
        expect(cellCue(safe, 12)).toBe('target');
        const [, aim, jump] = teleport[0].steps;
        expect(interactionCue(jump, aim, 14)).toBe('special');
        const [start, back] = trail[0].steps;
        expect(interactionCue(back, start, 12)).toBe('trail');
    });
});

describe('guide counter feedback', () => {
    it('distinguishes spending, recovery and unchanged resources', () => {
        const [first, exposed, walked, collected] = energyCrystal[0].steps;
        expect(counterCue(exposed.counters[0], first, exposed)).toBeUndefined();
        expect(counterCue(walked.counters[0], exposed, walked)).toBe('spend');
        expect(counterCue(collected.counters[0], walked, collected)).toBe('gain');
        const [, , away, back] = campfire[0].steps;
        expect(counterCue(back.counters[0], away, back)).toBe('gain');
        expect(counterCue(back.counters[1], away, back)).toBe('spend');
    });

    it('warns on hits, extra mines and unaffordable walks', () => {
        const [before, hit, cleared, bonus] = distortionMines[0].steps;
        expect(counterCue(hit.counters[0], before, hit)).toBe('danger');
        expect(counterCue(bonus.counters[0], cleared, bonus)).toBe('gain');
        const [, result, extra] = insight[1].steps;
        expect(counterCue(extra.counters[1], result, extra)).toBe('danger');
        const [, last, short] = routePreview[1].steps;
        expect(counterCue(short.counters[1], last, short)).toBe('danger');
        expect(counterCue(short.counters[0], last, short)).toBeUndefined();
    });
});
