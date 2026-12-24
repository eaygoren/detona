import { NOMAD_PRESETS } from '../../../../config/presets';
import { CAMP_COST, CAMP_GAIN, CAMP_RESERVE, CRYSTAL_GAIN } from '../../../../game/nomad/Supplies';
import { stepCost } from '../../../../game/nomad/Wind';
import { angles } from '../../../components/ExpeditionPanel';
import { edge, open, traveler } from './expedition';
import { field } from './field';
import type { ExampleCounter, ExampleScene } from './types';

const exposed = field('#F#F#', '.....', '...C.', '.....');
const depleted = field('#F#F#', '.....', '..C..', '.....');

export const stamina: ExampleScene[] = [{
    label: 'Last point',
    steps: [
        {
            tiles: depleted, highlight: [10], cue: 'danger', ...traveler(11, [], 1, ['walking', '−1']),
            pace: 'complex', caption: 'Only 1 stamina left. A step to the left would end the run.',
        },
        {
            tiles: depleted, highlight: [12], cue: 'target', ...traveler(11, [], 1, ['crystal', '+' + CRYSTAL_GAIN]),
            caption: 'Cancel the walk. Aim for the crystal on the right.',
        },
        {
            tiles: open, highlight: [], effect: 'pickup', ...traveler(12, [11], CRYSTAL_GAIN, ['crystal', '1']),
            pace: 'calculation', caption: `Spend 1 to arrive. The crystal restores ${CRYSTAL_GAIN} just in time.`,
        },
    ],
}];

const flagged = field('#F#*#', '.....', '.....', '.....');
export const chord: ExampleScene[] = [{
    label: 'Recover in place',
    steps: [
        {
            tiles: field('#*#*#', '.....', '.....', '.....'), highlight: [1], cue: 'target',
            ...traveler(6, [11], 3, ['board-flag', '0 / 1']),
            pace: 'movement', caption: 'From the 1, flag the mine above you.',
        },
        {
            tiles: flagged, highlight: [1], actionCell: 1, ...traveler(6, [11], 3, ['board-flag', '1 / 1']),
            caption: 'One flag matches the 1. Check that it marks the mine.',
        },
        {
            tiles: flagged, highlight: [0, 2], ...traveler(6, [11], 3, ['chord', 'Ready']),
            caption: 'Use Chord to open the two unflagged neighbors.',
        },
        {
            tiles: field('.F.*#', '.....', '.....', '.....'), highlight: [0, 2], actionCell: 6, effect: 'chain',
            ...traveler(6, [11], 5, ['chord', '+2']),
            caption: 'Two cells open. You regain 2 stamina without moving.',
        },
    ],
}];

const camp = field('#F#F#', '.....', '..K..', '.....');
const afterBuild = 8 - CAMP_COST;
export const campfire: ExampleScene[] = [{
    label: 'Build and return',
    steps: [
        {
            tiles: open, highlight: [], ...traveler(12, [], 8, ['expedition-kit', '1 kit']),
            pace: 'calculation', caption: `Spend 1 kit and ${CAMP_COST} stamina. Keep at least 1 stamina.`,
        },
        {
            tiles: camp, highlight: [], actionCell: 12, ...traveler(12, [], afterBuild, ['campfire', String(CAMP_RESERVE)]),
            pace: 'complex', caption: `Camp stores ${CAMP_RESERVE} stamina. Here you see one ring farther.`,
        },
        {
            tiles: camp, highlight: [12], cue: 'trail', ...traveler(13, [12], afterBuild - 1, ['campfire', String(CAMP_RESERVE)]),
            caption: 'Step right. The teal trail gives you a free return.',
        },
        {
            tiles: camp, highlight: [], ...traveler(12, [], afterBuild - 1 + CAMP_GAIN, ['campfire', String(CAMP_RESERVE - CAMP_GAIN)]),
            pace: 'calculation', caption: `Back at camp, you gain ${CAMP_GAIN} stamina. The reserve drops to ${CAMP_RESERVE - CAMP_GAIN}.`,
        },
    ],
}];

const { crystals, camps } = NOMAD_PRESETS.medium.expedition;
export const energyCrystal: ExampleScene[] = [{
    label: 'Chain reveal',
    steps: [
        {
            tiles: edge, highlight: [11], cue: 'target', ...traveler(6, [], 2, ['crystal', '0']),
            pace: 'movement', caption: 'With 2 stamina, open the cell below.',
        },
        {
            tiles: exposed, highlight: [13], effect: 'chain', ...traveler(11, [6], 2, ['crystal', '0']),
            pace: 'complex', caption: 'The chain uncovers a crystal. Reach it to collect it.',
        },
        {
            tiles: exposed, highlight: [13], cue: 'target', ...traveler(12, [6, 11], 1, ['crystal', '0']),
            pace: 'complex', caption: 'One step costs 1. You have just enough for the next.',
        },
        {
            tiles: open, highlight: [], effect: 'pickup', ...traveler(13, [6, 11, 12], CRYSTAL_GAIN, ['crystal', '1']),
            pace: 'calculation', caption: `Pay for the step first. Then collect the crystal. 1 − 1 + ${CRYSTAL_GAIN} = ${CRYSTAL_GAIN}.`,
        },
    ],
}, {
    label: 'Direct reveal',
    steps: [
        {
            tiles: edge, highlight: [11], cue: 'target', ...traveler(6, [], 2, ['crystal', '0']),
            caption: 'This time, open the crystal cell directly.',
        },
        {
            tiles: open, highlight: [], effect: 'pickup', ...traveler(11, [6], 2 + CRYSTAL_GAIN, ['crystal', '1']),
            pace: 'complex', caption: `You move for free and gain ${CRYSTAL_GAIN} stamina immediately.`,
        },
        {
            tiles: open, highlight: [], ...traveler(12, [6, 11], 1 + CRYSTAL_GAIN, ['crystal', '1']),
            caption: 'Step away. The crystal is gone for good.',
        },
    ],
}];

const direction = 'East';
const arrow: ExampleCounter = ['wind', direction, angles[direction]];
const against = stepCost(-1, 0, direction);
const across = stepCost(0, 1, direction);
const along = stepCost(1, 0, direction);

export const wind: ExampleScene[] = [{
    label: 'East wind',
    steps: [
        {
            tiles: open, highlight: [12], cue: 'target', ...traveler(13, [], 6, arrow),
            caption: 'The wind blows right. Walk left against it.',
        },
        {
            tiles: open, highlight: [17], cue: 'target', ...traveler(12, [13], 6 - against, arrow),
            pace: 'calculation', caption: `Going against the wind costs ${against} stamina. Now go down.`,
        },
        {
            tiles: open, highlight: [18], cue: 'target', ...traveler(17, [13, 12], 6 - against - across, arrow),
            pace: 'calculation', caption: `Going across the wind costs ${across}. Now turn right.`,
        },
        {
            tiles: open, highlight: [], ...traveler(18, [13, 12, 17], 6 - against - across - along, arrow),
            caption: `With the wind, you spend ${along} stamina.`,
        },
    ],
}];

export const expeditionKit: ExampleScene[] = [{
    label: 'Check supplies',
    steps: [
        {
            tiles: depleted, journey: { position: 11, trail: [] }, highlight: [12], cue: 'target',
            counters: [['crystal', '0 / ' + crystals], ['campfire', String(camps)]],
            caption: 'The kit tracks crystals collected and camps left to build.',
        },
        {
            tiles: open, journey: { position: 12, trail: [11] }, highlight: [], effect: 'pickup',
            counters: [['crystal', '1 / ' + crystals], ['campfire', String(camps)]],
            caption: 'Walk onto the crystal. Your count rises to 1.',
        },
        {
            tiles: camp, journey: { position: 12, trail: [11] }, highlight: [], actionCell: 12,
            counters: [['campfire', String(camps - 1)], ['wind', '2 turns', angles.East]],
            pace: 'complex', caption: 'Building uses one kit. The wind blows east for two more turns.',
        },
        {
            tiles: camp, journey: { position: 13, trail: [11, 12] }, highlight: [],
            counters: [['campfire', String(camps - 1)], ['wind', '1 turn', angles.East]],
            caption: 'One walk uses one turn. The wind changes after the next.',
        },
    ],
}];
