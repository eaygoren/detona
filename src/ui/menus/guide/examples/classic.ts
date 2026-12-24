import { field } from './field';
import type { ExampleScene, ExampleStep } from './types';

const beforeMove = field('#*##M', '#...#', '#.F.#', '##.##');
const afterMove = field('.*##M', '#...#', '#.f.#', '##.*#');
export const movingMines: ExampleScene[] = [{
    label: 'Moving mines',
    steps: [
        {
            tiles: beforeMove, hiddenMine: 12, highlight: [12, 4],
            counters: [['board-flag', 'Guess'], ['magnet', 'Pinned']],
            pace: 'complex', caption: 'Watch the flagged mine and the one pinned by a magnet.',
        },
        {
            tiles: beforeMove, hiddenMine: 12, highlight: [0], cue: 'target',
            counters: [['mouse', 'Reveal']],
            pace: 'complex', caption: 'Open the corner. Watch the mine under the flag.',
        },
        {
            tiles: afterMove, hiddenMine: 18, highlight: [12, 18], actionCell: 0,
            counters: [['board-mine', 'Moved']],
            pace: 'complex', caption: 'The mine moves. The flag now sits on a safe cell.',
        },
        {
            tiles: afterMove, hiddenMine: 18, highlight: [6, 7, 8, 11],
            counters: [['numbers', 'Clues updated']],
            caption: 'The nearby clues changed. Recheck the flag before using Chord.',
        },
    ],
}];

const hit = field('#*##*', '#..##', '#.D##', '#*##*');
const cleared = field('#*##*', '#..##', '#..##', '#*##*');
const confused = field('#*##*', '#..##', '#..?#', '#*##*');
export const distortionMines: ExampleScene[] = [
    {
        label: 'First hit',
        steps: [
            {
                tiles: field('#*##*', '#..##', '#.*##', '#*##*'), highlight: [12], cue: 'target',
                counters: [['shield', '0'], ['timer', '00:46']],
                caption: 'You have no shield. This cell hides a distortion mine.',
            },
            {
                tiles: hit, highlight: [12], actionCell: 12, effect: 'distortion',
                counters: [['hourglass', '00:30']],
                pace: 'complex', caption: 'You survive the hit. You have 30 seconds to clear the board.',
            },
            {
                tiles: cleared, highlight: [13], cue: 'target',
                counters: [['hourglass', '00:29']],
                pace: 'complex', caption: 'The mine is gone. Open the cell beside it.',
            },
            {
                tiles: confused, highlight: [13], actionCell: 13,
                counters: [['hourglass', '00:34'], ['question', '+5s']],
                pace: 'calculation', caption: 'The “?” hides the clue. This safe reveal adds 5 seconds.',
            },
            {
                tiles: field('#*##D', '#..##', '#..?#', '#*##*'), highlight: [4], actionCell: 4, effect: 'distortion',
                counters: [['hourglass', '00:29'], ['board-distortion', '−5s']],
                caption: 'Another distortion hit costs 5 seconds. You have 29 left.',
            },
        ],
    },
    {
        label: 'Survival',
        steps: [
            {
                tiles: field('#*##*', '#...#', '#..?#', '#*##*'), highlight: [8],
                counters: [['hourglass', '00:09'], ['timer', '+3s']],
                pace: 'calculation', caption: 'An ordinary safe reveal adds 3 seconds, taking you from 6 to 9.',
            },
            {
                tiles: field('#*##*', '#...S', '#..?#', '#*##*'), highlight: [9], actionCell: 9, effect: 'pickup',
                counters: [['hourglass', '00:24'], ['shield', '+15s']],
                pace: 'complex', caption: 'The shield adds 15 seconds and protects you from one hit.',
            },
            {
                tiles: field('#*##*', '#....', 'U..?#', '#*##*'), highlight: [10], actionCell: 10, effect: 'pickup',
                counters: [['hourglass', '00:24'], ['magnet', 'Paused']],
                caption: 'The magnet pauses the clock at 24 seconds. Pick a scan target.',
            },
            {
                tiles: field('#*##M', '#....', '...?#', '#*##*'), highlight: [3], actionCell: 3, effect: 'scan',
                counters: [['hourglass', '00:23'], ['magnet', 'Scan']],
                pace: 'movement', caption: 'The scan restarts the clock and pins a mine.',
            },
            {
                tiles: field('#*##M', '#....', '...?#', '#*##*'), highlight: [],
                counters: [['hourglass', '00:00'], ['skull', 'Game over']],
                caption: 'Time runs out. A shield cannot protect you from a timeout.',
            },
        ],
    },
];

const covered = field('##*##', '##.##', '##.##', '##*##');
const charged = field('##*##', '#U.##', '##.##', '##*##');
// Both mines are in range. Only the unflagged mine can be pinned.
const ready = field('##*#F', '#..##', '##.##', '##*##');
const pinned = field('##M#F', '#..##', '##.##', '##*##');
export const magnets: ExampleScene[] = [
    {
        label: 'Pickup',
        steps: [
            {
                tiles: covered, highlight: [5], cue: 'target', counters: [['magnet', '0']],
                pace: 'movement', caption: 'Open the empty cell beside the magnet.',
            },
            {
                tiles: field('..*##', '.U.##', '...##', '..*##'), highlight: [6], actionCell: 5, effect: 'chain',
                counters: [['magnet', '0']],
                pace: 'complex', caption: 'The chain uncovers the magnet. You get no scan.',
            },
            {
                tiles: covered, highlight: [6], cue: 'target', counters: [['magnet', '0']],
                caption: 'Try again. Open the magnet cell directly.',
            },
            {
                tiles: charged, highlight: [6], actionCell: 6, effect: 'pickup', counters: [['magnet', 'Ready']],
                caption: 'You now have one scan. Your next reveal will use it.',
            },
        ],
    },
    {
        label: 'Scan',
        steps: [
            {
                tiles: ready, highlight: [8], cue: 'target', counters: [['magnet', 'Ready']],
                caption: 'Aim beside the flag. Two mines are within range.',
            },
            {
                tiles: ready, highlight: [8], actionCell: 8, effect: 'scan', counters: [['magnet', '3 × 3']],
                pace: 'complex', caption: 'The scan checks the target and its eight neighbors.',
            },
            {
                tiles: pinned, highlight: [2], cue: 'special',
                counters: [['magnet', 'Used']],
                pace: 'complex', caption: 'The scan skips the flag and pins the mine on the left.',
            },
            {
                tiles: pinned, highlight: [8],
                counters: [['magnet', '0']],
                caption: 'The target stays covered. Check the clues before opening it.',
            },
        ],
    },
];

function inspect(mine: boolean): ExampleScene {
    const top = mine ? '#*#f#' : '#*###';
    const start = field(top, '#...#', mine ? '#.*.#' : '#.#.#', '#*##*');
    const result = field(top, '#...#', mine ? '#.F.#' : '#...#', '#*##*');
    const extra = field(mine ? '#*#F#' : '#*#*#', '#...#', mine ? '#.F.#' : '#...#', '#*##*');
    const count = mine ? 4 : 3;
    const counters = (charges: number, mines: number): ExampleStep['counters'] =>
        [['eye', String(charges)], ['board-mine', String(mines)]];
    return {
        label: mine ? 'Mine' : 'Safe cell',
        steps: [
            {
                tiles: start, highlight: [12], effect: 'inspect', counters: counters(1, count),
                caption: 'Spend one Insight charge to check this cell safely.',
            },
            {
                tiles: result, highlight: [12], actionCell: 12, cue: mine ? 'danger' : 'detail', counters: counters(0, count),
                pace: 'complex', caption: mine ? 'Insight flags the mine. In Classic it can still move.'
                    : 'The cell is safe. Insight opens it for you.',
            },
            {
                tiles: extra, highlight: [3], hiddenMine: 3, counters: counters(0, count + 1),
                pace: 'complex', caption: mine ? 'In Classic, the extra mine can land under a flag.'
                    : 'Insight adds a hidden mine elsewhere if there is room.',
            },
            {
                tiles: extra, highlight: [7, 8], counters: counters(0, count + 1),
                caption: 'Only the demo shows the new mine. In play, watch the clues.',
            },
        ],
    };
}

export const insight = [inspect(false), inspect(true)];
