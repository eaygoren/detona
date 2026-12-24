import { MUTATION_START } from '../../../game/mechanics/MutationZone';
import { distortionMines, insight, magnets, movingMines } from './examples/classic';
import { basics, mutationZone, shields } from './examples/shared';
import type { GuideGroup } from './topics';

export const general: GuideGroup = {
    label: 'General',
    topics: [
        {
            title: 'Basics', icon: 'mouse',
            scope: 'both', examples: basics,
            summary: 'Open every safe cell to win. Ordinary numbers count neighboring mines, including diagonals.',
            rows: [
                ['Reveal', { desktop: 'Left-click a covered cell.', touch: 'Choose Reveal and tap a covered cell.' }],
                ['Flag', { desktop: 'Right-click to place or remove a flag.', touch: 'Choose Flag and tap a covered cell to mark or unmark it.' }],
                ['Insight', { desktop: 'Middle-click a covered cell for a safe check.', touch: 'Choose Insight, then tap a covered cell for a safe check.' }],
                ['Chord', 'Match the flags to the clue. In Classic, select the number. In Nomad, stand on it and use Chord.'],
            ],
            tip: 'A misplaced flag can expose a mine. If all neighbors are open or flagged, a chord doesn’t count as a move.',
        },
        {
            title: 'Moving Mines', icon: 'board-mine',
            scope: 'classic', examples: movingMines,
            summary: 'In Classic, mines can move between covered cells. Flags stay where you put them.',
            rows: [
                ['Movement', 'Mines can move after a safe reveal or Chord. Placing a flag never moves them.'],
                ['Flags', 'A mine can leave a flagged cell or move under a flag, including one placed by Insight.'],
                ['Magnets', 'A magnet pins a mine in place. Distortion mines also stay put.'],
            ],
            tip: 'Recheck nearby clues before a chord. A flag that was right last turn can now be wrong.',
        },
        {
            title: 'Distortion Mines', icon: 'board-distortion',
            scope: 'classic', examples: distortionMines,
            summary: 'You survive an unshielded distortion hit. Clear the board before the 30-second countdown ends.',
            rows: [
                ['Confusion', 'Nearby cells can show “?” instead of a clue. Another unshielded distortion hit costs 5 seconds.'],
                ['Extra time', 'An ordinary safe reveal adds 3 seconds. A safe “?” adds 5 seconds.'],
                ['Power-ups', 'Collect a shield for 15 extra seconds or a magnet to pause the countdown.'],
            ],
            tip: 'A shield blocks a mine hit, but it cannot stop a timeout.',
        },
        {
            title: 'Shields', icon: 'shield',
            scope: 'both', examples: shields,
            summary: 'A shield protects you from one mine hit. It activates automatically and removes the mine.',
            rows: [
                ['Collect', 'Reveal the shield cell directly. A chain, Chord or Insight can uncover it without collecting it.'],
                ['Protection', 'The next hit uses one shield, even against a distortion mine.'],
                ['Countdown', 'In Classic, collecting a shield during distortion also adds 15 seconds.'],
            ],
            tip: 'Check the new numbers around a defused mine before opening another cell.',
        },
        {
            title: 'Magnets', icon: 'magnet',
            scope: 'both', examples: magnets,
            summary: 'Reveal a magnet directly to charge one scan. A chain, Chord or Insight gives no scan.',
            rows: [
                ['Target', 'Your next reveal scans a 3 × 3 area centered on the target. The cell stays covered.'],
                ['Scan', 'The pulse pins one hidden mine if it can. It skips flagged and already pinned mines.'],
                ['Countdown', 'In Classic, a magnet pauses the distortion clock. Using the scan resumes it.'],
            ],
            tip: 'A scan can pin a neighbor while the target still hides a mine.',
        },
        {
            title: 'Insight', icon: 'eye',
            scope: 'both', examples: insight,
            summary: 'Spend one charge to check a covered cell safely. In Nomad the target must be next to your explorer.',
            rows: [
                ['Use', { desktop: 'Middle-click a covered cell.', touch: 'Select Insight, then tap a covered cell.' }],
                ['Result', 'A mine gets a flag. A safe cell opens. In Nomad, your explorer stays put.'],
                ['Trade-off', 'Insight adds a mine elsewhere if possible. In Classic it can appear under a flag.'],
            ],
            tip: 'In Classic, an Insight flag marks where a mine was found. The mine can still move.',
        },
        {
            title: 'Mutation Zone', icon: 'dna',
            scope: 'both', examples: mutationZone,
            summary: 'Green numbers count safe neighbors. Ordinary numbers count mines.',
            rows: [
                ['When', `On Normal and above, the zone starts at move ${MUTATION_START} and grows as you open cells.`],
                ['Read a clue', 'Subtract the green number from the total number of neighbors to find the mine count.'],
                ['Example', 'A green 6 with eight neighbors means 8 − 6 = 2 mines.'],
            ],
            tip: 'Remember that corner cells have only three neighbors and edge cells have five.',
        },
    ],
};
