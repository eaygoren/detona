import { MUTATION_START } from '../../../../game/mechanics/MutationZone';
import { Exploration, SIGHT_RADIUS } from '../../../../game/nomad/Exploration';
import { point, traveler } from './expedition';
import { field, mutationField, terrain } from './field';
import { cornerMutation } from './shared';
import type { ExampleScene, ExampleStep } from './types';

const frontier = field(
    '##########',
    '#F#*###*##',
    '....*#*...',
    '....*#*...',
    '....*#*...',
    '#F#*######',
    '##########',
    '##########',
);

function visibility(...path: number[]) {
    const grid = terrain(frontier);
    const exploration = new Exploration(grid);
    const visits = path.map(index => point(index, grid.width));
    visits.forEach(p => exploration.visit(p));
    const eye = visits[visits.length - 1];
    return grid.cells.flatMap((row, y) => row.map((_, x) => exploration.sight(x, y, eye)));
}

export const fogOfWar: ExampleScene[] = [{
    label: 'Sight and memory',
    steps: [
        {
            tiles: frontier, sight: visibility(31), highlight: [], ...traveler(31, [], 6, ['vortex', '1']),
            pace: 'complex', caption: `You see ${SIGHT_RADIUS} rings clearly. The next two fade into fog.`,
        },
        {
            tiles: frontier, sight: visibility(31, 32), highlight: [], ...traveler(32, [31], 5, ['vortex', '1']),
            pace: 'movement', caption: 'Step right. Your view moves with you.',
        },
        {
            tiles: frontier, sight: visibility(31, 32, 38), highlight: [], warp: 'teleport',
            ...traveler(38, [], 5, ['vortex', '0']),
            caption: 'Teleport across. Your old clearing fades into memory.',
        },
    ],
}];

const landscape = field(
    '##########',
    '#F##F##F##',
    '..........',
    '..K...C...',
    '..........',
    '.T......T.',
    '..........',
    '#F##F##F##',
);

function mapStep(position: number, trail: number[], highlight: number[], caption: string,
    counters: ExampleStep['counters'], selected?: number): ExampleStep {
    const grid = terrain(landscape);
    const locate = (i: number) => point(i, grid.width);
    const exploration = new Exploration(grid);
    for (const index of [34, ...trail, position]) exploration.visit(locate(index));
    const nomad = { position: locate(position), trail: trail.map(locate), exploration };
    const source = { ...grid, gameOver: false, nomad };
    return {
        tiles: landscape, highlight, counters, pace: 'complex', caption,
        map: { source, selected: selected === undefined ? undefined : locate(selected) },
    };
}

export const minimap: ExampleScene[] = [{
    label: 'Read the map',
    steps: [
        mapStep(34, [], [34], 'The mint dot is you. The pale square shows clear sight.', [['nomad', 'You']]),
        mapStep(34, [], [14, 32, 36], 'Find the red flag, orange camp and cyan crystal.', [['minimap', 'Landmarks']]),
        mapStep(35, [34], [51, 58], 'Teal traces your walk. The dashed line links two portals.', [['hole', 'Tunnel pair']]),
    ],
}];

export const expeditionMap: ExampleScene[] = [{
    label: 'Choose a destination',
    steps: [
        mapStep(34, [33], [], 'Expand the minimap. You have two teleport charges.', [['vortex', '2']]),
        mapStep(34, [33], [], 'Select column 9, row 5. Look for the purple outline.', [['vortex', '2'], ['expedition-map', '9 · 5']], 48),
        mapStep(34, [33], [], 'Switch to column 8, row 4. You still have both charges.', [['vortex', '2'], ['expedition-map', '8 · 4']], 37),
        mapStep(37, [], [37], 'Confirm Teleport. Your trail clears. One charge remains.', [['vortex', '1']]),
    ],
}];

function fuzzy(three: boolean): ExampleScene {
    const row = three ? '#***#' : '#*###';
    const clue = three ? '##-##' : '##+##';
    const tiles = field(row, clue, '#####', '#####');
    const count = three ? 3 : 1;
    return {
        label: three ? 'Three mines' : 'One mine',
        steps: [
            {
                tiles, highlight: [7], counters: [['fuzzy-zone', 'Amber 2']],
                pace: 'complex', caption: 'An amber 2 could mean 1 mine or 3.',
            },
            {
                tiles, highlight: [1, 2, 3, 6, 8, 11, 12, 13], counters: [['numbers', '8 neighbors']],
                pace: 'complex', caption: 'Check all 8 neighbors before trusting two flags.',
            },
            {
                tiles: field(three ? '#FFF#' : '#F###', clue, '#####', '#####'),
                highlight: three ? [1, 2, 3] : [1], cue: 'danger', counters: [['board-mine', String(count)]],
                caption: three ? 'There are 3 mines. The amber 2 is one too low.'
                    : 'There is 1 mine. The amber 2 is one too high.',
            },
        ],
    };
}

export const fuzzyZone = [fuzzy(false), fuzzy(true)];

const before = ['#F#F#', '.....', '.....', '.....'];
const active = mutationField(7, before);
const after = mutationField(7, ['#F.F#', ...before.slice(1)]);

export const nomadMutation: ExampleScene[] = [{
    label: 'Chord',
    steps: [
        {
            tiles: field(...before), highlight: [1, 3], ...traveler(7, [], 4, ['board-flag', '2']),
            caption: 'The 2 counts two mines. Both are flagged.',
        },
        {
            tiles: active.tiles, zone: active.zone, highlight: [7], ...traveler(7, [], 4, ['dna', 'Move ' + MUTATION_START]),
            pace: 'complex', caption: 'The 2 turns into a green 6. It now counts safe cells.',
        },
        {
            tiles: active.tiles, zone: active.zone, highlight: [1, 3], ...traveler(7, [], 4, ['board-flag', '8 − 6 = 2']),
            pace: 'calculation', caption: 'Of 8 neighbors, 6 are safe. Both mines have flags. Use Chord.',
        },
        {
            tiles: after.tiles, zone: after.zone, highlight: [2], actionCell: 7, effect: 'chain', ...traveler(7, [], 5, ['chord', '+1']),
            caption: 'Chord opens one cell and restores 1 stamina.',
        },
    ],
}, cornerMutation];
