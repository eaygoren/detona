import { expect, it } from 'vitest';
import { iconLabels } from '../src/config/icons';
import { CAMP_COST, CAMP_GAIN, CAMP_RESERVE, CRYSTAL_GAIN } from '../src/game/nomad/Supplies';
import { general } from '../src/ui/menus/guide/general';
import { nomadGroups } from '../src/ui/menus/guide/nomad';
import { instructionFor } from '../src/ui/menus/guide/topics';

it('keeps the general index separate from the three Nomad sections', () => {
    expect(general.topics).toHaveLength(7);
    expect(nomadGroups.map(group => [group.label, group.topics.length])).toEqual([
        ['Movement', 7], ['Survival', 6], ['Exploration', 5],
    ]);
    const titles = nomadGroups.flatMap(group => group.topics.map(topic => topic.title));
    expect(new Set(titles).size).toBe(18);
});

it('provides complete guide entries for both control schemes', () => {
    for (const group of [general, ...nomadGroups]) {
        for (const topic of group.topics) {
            expect(iconLabels).toHaveProperty(topic.icon);
            expect(topic.rows.length).toBeGreaterThan(0);
            for (const touch of [false, true]) {
                const rows = topic.rows.flatMap(([label, value]) => [label, instructionFor(value, touch)]);
                const copy = [topic.title, topic.summary, ...rows, instructionFor(topic.tip, touch)];
                expect(copy.every(text => text.trim().length > 0)).toBe(true);
                expect(copy.join(' ')).not.toContain('${');
                if (touch) expect(copy.join(' ')).not.toMatch(/\b(click|hover|right-click|middle-click)\b/i);
            }
        }
    }
});

it('keeps shared walkthrough text usable with a mouse or a touchscreen', () => {
    for (const group of [general, ...nomadGroups]) {
        for (const topic of group.topics) {
            for (const scene of topic.examples ?? []) {
                const text = [scene.label, ...scene.steps.flatMap(step =>
                    [step.caption, ...step.counters.map(([, value]) => value)])].join(' ');
                expect(text, topic.title).not.toContain('${');
                expect(text, topic.title).not.toMatch(/\b(click|tap|hover|swipe|mouse|keyboard)\b/i);
            }
        }
    }
});

it('explains the configured crystal gain and campfire limits', () => {
    const survival = nomadGroups.find(group => group.label === 'Survival')!.topics;
    const crystal = survival.find(topic => topic.title === 'Energy Crystal')!;
    const camp = survival.find(topic => topic.title === 'Campfire')!;
    expect(crystal.summary).toContain(`${CRYSTAL_GAIN} stamina`);
    const build = camp.rows.find(([label]) => label === 'Build')![1];
    for (const explanation of [build, camp.examples![0].steps[0].caption]) {
        expect(explanation).toContain(`${CAMP_COST} stamina`);
        expect(explanation).toContain('at least 1 stamina');
    }
    const returns = camp.rows.find(([label]) => label === 'Return')![1];
    expect(returns).toContain(`${CAMP_GAIN} stamina`);
    expect(returns).toContain(`reserve of ${CAMP_RESERVE}`);
});
