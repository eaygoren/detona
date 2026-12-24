import { MUTATION_START } from '../../../../game/mechanics/MutationZone';
import { field, mutationField } from './field';
import type { ExampleScene } from './types';

const flagged = field('.F###', '..###', '##*##', '#*###');

export const basics: ExampleScene[] = [{
    label: 'Reveal and chord',
    steps: [
        {
            tiles: field('#*###', '..###', '##*##', '#*###'), highlight: [0], cue: 'target',
            counters: [['mouse', 'Reveal']],
            pace: 'complex', caption: 'Open the corner. It touches three cells.',
        },
        {
            tiles: field('.*###', '..###', '##*##', '#*###'), highlight: [0, 1], actionCell: 0,
            counters: [['numbers', '1 mine']],
            pace: 'complex', caption: 'The 1 has just one covered neighbor. That must be the mine.',
        },
        {
            tiles: flagged, highlight: [1], actionCell: 1,
            counters: [['board-flag', '1 flag']],
            caption: 'Flag the mine. The 1 below the corner also touches it.',
        },
        {
            tiles: flagged, highlight: [5], cue: 'target',
            counters: [['chord', 'Chord']],
            pace: 'complex', caption: 'One flag matches the 1. Use Chord on this clue.',
        },
        {
            tiles: field('.F###', '..###', '..*##', '#*###'), highlight: [10, 11], actionCell: 5, effect: 'chain',
            counters: [['board-flag', '1 flag'], ['chord', '2 open']],
            caption: 'Chord opens both remaining neighbors. The flag stays put.',
        },
    ],
}];

const guarded = field('#*###', '#..##', '#.*##', '#..*#');
const defused = field('#*###', '#..##', '#..##', '#..*#');

export const shields: ExampleScene[] = [{
    label: 'Shield protection',
    steps: [
        {
            tiles: field('#*###', '#..##', '##*##', '#..*#'), highlight: [11], cue: 'target',
            counters: [['shield', '0'], ['board-mine', '3']],
            pace: 'complex', caption: 'Open the shield cell directly. A chain gives no protection.',
        },
        {
            tiles: field('#*###', '#..##', '#S*##', '#..*#'), highlight: [11], actionCell: 11, effect: 'pickup',
            counters: [['shield', '1'], ['board-mine', '3']],
            pace: 'complex', caption: 'You have one shield. It activates on the next mine hit.',
        },
        {
            tiles: guarded, hiddenMine: 12, highlight: [12],
            counters: [['shield', '1'], ['board-mine', '3']],
            caption: 'Open the cell on the right. Only the demo shows the mine.',
        },
        {
            tiles: defused, highlight: [12], actionCell: 12, effect: 'absorb',
            counters: [['shield', '0'], ['board-mine', '2']],
            pace: 'complex', caption: 'The shield absorbs the hit. Both shield and mine are gone.',
        },
        {
            tiles: defused, highlight: [6, 7, 11, 16, 17],
            counters: [['numbers', 'Clues updated']],
            caption: 'The cell is safe. Each nearby clue drops by one.',
        },
    ],
}];

function mutation(label: string, center: number, rows: string[]): ExampleScene {
    const { tiles, zone, neighbors, safe } = mutationField(center, rows);
    const count = neighbors.length;
    const mines = count - safe;
    const answer = mines === 1 ? '1 mine' : `${mines} mines`;
    return {
        label,
        steps: [
            {
                tiles: field(...rows), highlight: [center],
                counters: [['board-mine', answer]],
                caption: `The highlighted clue counts mines. It shows ${mines}.`,
            },
            {
                tiles, zone, highlight: [center],
                counters: [['dna', `Move ${MUTATION_START}`]],
                pace: 'complex', caption: `The clue turns green. It now counts ${safe} safe neighbors.`,
            },
            {
                tiles, zone, highlight: neighbors,
                counters: [['numbers', `${count} neighbors`]],
                caption: count === 3 ? 'This corner has 3 neighbors, including the diagonal.'
                    : 'Count all 8 neighbors, including the 4 diagonals.',
            },
            {
                tiles, zone, highlight: [center],
                counters: [['board-mine', `${count} − ${safe} = ${mines}`]],
                pace: 'calculation', caption: `Of ${count} neighbors, ${safe} are safe. That leaves ${answer}.`,
            },
        ],
    };
}

export const cornerMutation = mutation('Corner', 0, ['.*###', '..#*#', '#..##', '#*###']);

export const mutationZone = [
    mutation('Center', 7, ['#*#*#', '#...#', '#...#', '##*##']),
    cornerMutation,
];
