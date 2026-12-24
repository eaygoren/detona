import { NOMAD_PRESETS } from '../../../../config/presets';
import { findRoute } from '../../../../game/nomad/Pathfinding';
import { CRYSTAL_GAIN } from '../../../../game/nomad/Supplies';
import { angles } from '../../../components/ExpeditionPanel';
import { edge, open, point, traveler } from './expedition';
import { field, terrain } from './field';
import type { ExampleScene, ExampleStep } from './types';

const { stamina, teleports } = NOMAD_PRESETS.small;
const start = field('#*#*#', '.....', '.....', '.....');

export const gettingStarted: ExampleScene[] = [{
    label: 'First moves',
    steps: [
        {
            tiles: field('#*#*#', '#####', '#####', '#####'), highlight: [11], cue: 'target',
            counters: [['lightning', String(stamina)], ['vortex', String(teleports)]],
            pace: 'movement', caption: 'On Easy, open any cell to start.',
        },
        {
            tiles: start, highlight: [6], cue: 'target', effect: 'chain', ...traveler(11, [], stamina, ['nomad', 'Start']),
            caption: 'You start here. The chain opens a path to the 1 above.',
        },
        {
            tiles: start, highlight: [1], cue: 'target', ...traveler(6, [11], stamina - 1, ['walking', '−1']),
            pace: 'movement', caption: 'Move up to the 1. You can now flag above it.',
        },
        {
            tiles: field('#F#*#', '.....', '.....', '.....'), highlight: [1], actionCell: 1,
            ...traveler(6, [11], stamina - 1, ['board-flag', '1']),
            pace: 'complex', caption: 'Placing a flag costs no stamina. You stay on the 1.',
        },
    ],
}];

export const walking: ExampleScene[] = [{
    label: 'Reveal and walk',
    steps: [
        {
            tiles: edge, highlight: [11], cue: 'target', ...traveler(6, [], 4, ['mouse', 'Reveal']),
            pace: 'movement', caption: 'Open the cell below you.',
        },
        {
            tiles: open, highlight: [12], cue: 'target', effect: 'chain', ...traveler(11, [6], 4, ['walking', 'Free']),
            pace: 'complex', caption: 'The reveal moves you for free. Now walk right.',
        },
        {
            tiles: open, highlight: [13], cue: 'target', ...traveler(12, [6, 11], 3, ['walking', '−1']),
            caption: 'One step costs 1 stamina. Walk right again.',
        },
        {
            tiles: open, highlight: [], ...traveler(13, [6, 11, 12], 2, ['walking', '−1']),
            caption: 'You spent 2 stamina on the walk and none on the reveal.',
        },
    ],
}];

function trailStep(position: number, trail: number[], stamina: number, caption: string,
    pace: ExampleStep['pace'] = 'movement'): ExampleStep {
    return {
        tiles: open, highlight: [], pace, caption,
        ...traveler(position, trail, stamina, ['trail', String(trail.length)]),
    };
}

export const trail: ExampleScene[] = [{
    label: 'Return trip',
    steps: [
        trailStep(13, [10, 11, 12], 5, 'Follow the teal trail back to the left.', 'normal'),
        trailStep(12, [10, 11], 5, 'One mark disappears. You still have 5 stamina.'),
        trailStep(11, [10], 5, 'Another free step. One mark remains.'),
        trailStep(10, [], 5, 'All three steps back were free.'),
        trailStep(11, [10], 4, 'Going right costs 1 and starts a new trail.'),
    ],
}];

const routeGrid = terrain(open);
function preview(index: number, caption: string): ExampleStep {
    const target = point(index, routeGrid.width);
    const route = findRoute(routeGrid, point(12, routeGrid.width), [], target, 'East')!;
    return {
        tiles: open, highlight: [], pace: 'complex', caption, journey: { position: 12, trail: [] },
        preview: { target, route, recovered: 0, state: 'ready' },
        counters: [['wind', 'East', angles.East], ['lightning', 'Cost ' + route.cost]],
    };
}

const supplies = field('#F#F#', '.....', '....C', '.....');
function reach(index: number, caption: string): ExampleStep {
    const grid = terrain(supplies);
    const target = point(index, grid.width);
    const route = findRoute(grid, point(11, grid.width), [], target)!;
    const energy = 2;
    // No pickups before the destination in this example.
    const state = route.cost > energy ? 'short' : route.cost === energy ? 'last' : 'ready';
    return {
        tiles: supplies, highlight: [], pace: 'calculation', caption,
        ...traveler(11, [], energy, ['route-preview', 'Cost ' + route.cost]),
        preview: { target, route, state, recovered: 0 },
    };
}

export const routePreview: ExampleScene[] = [{
    label: 'Step costs',
    steps: [
        preview(14, 'Both teal steps follow the wind. The walk is free.'),
        preview(17, 'Aim one cell down. The gold step costs 1 stamina.'),
        preview(11, 'Orange costs 2 against the wind. Previewing is free.'),
    ],
}, {
    label: 'Reach',
    steps: [
        reach(12, 'You have 2 stamina. This step costs 1 and leaves 1.'),
        reach(13, 'The orange outline warns you would finish at zero.'),
        reach(14, 'Red means you fall short. Reaching the crystal costs 3.'),
    ],
}];

const jump = field('#F#F#', '.....', '..C..', '.....');
export const teleport: ExampleScene[] = [{
    label: 'Jump over a crystal',
    steps: [
        {
            tiles: jump, highlight: [11], ...traveler(11, [10], 4, ['vortex', '2']),
            caption: 'Select Teleport. You have two charges.',
        },
        {
            tiles: jump, highlight: [14], cue: 'special', ...traveler(11, [10], 4, ['vortex', '2']),
            pace: 'movement', caption: 'Aim past the crystal at the open cell.',
        },
        {
            tiles: jump, highlight: [12], warp: 'teleport', ...traveler(14, [], 4, ['vortex', '1']),
            pace: 'complex', caption: 'One charge spent. Your trail clears. The crystal stays.',
        },
        {
            tiles: open, highlight: [], warp: 'teleport', effect: 'pickup',
            ...traveler(12, [], 4 + CRYSTAL_GAIN, ['vortex', '0']),
            caption: `Land on the crystal to gain ${CRYSTAL_GAIN} stamina.`,
        },
    ],
}];

const portals = field('#F#F#', '.....', 'T....', '....T');
export const tunnels: ExampleScene[] = [{
    label: 'Portal pair',
    steps: [
        {
            tiles: edge, highlight: [11], cue: 'target', ...traveler(6, [], 5, ['hole', 'Hidden']),
            pace: 'movement', caption: 'Open the cell below you.',
        },
        {
            tiles: portals, highlight: [10, 19], cue: 'special', effect: 'chain', ...traveler(11, [6], 5, ['hole', 'Pair']),
            pace: 'complex', caption: 'The two blue rings are linked. Opening one reveals both.',
        },
        {
            tiles: portals, highlight: [19], cue: 'special', ...traveler(10, [6, 11], 4, ['walking', '−1']),
            pace: 'complex', caption: 'Walk left for 1 stamina. The portal takes you across.',
        },
        {
            tiles: portals, highlight: [10], warp: 'tunnel', ...traveler(19, [], 4, ['hole', 'Free']),
            caption: 'You arrive at the other ring for free. Your trail clears.',
        },
    ],
}];

export const zoom: ExampleScene[] = [{
    label: 'Focus and fit',
    steps: [
        {
            tiles: open, highlight: [], zoom: 1, ...traveler(12, [11], 5, ['zoom', '1×']),
            caption: 'Find the 2 above you on the full board.',
        },
        {
            tiles: open, highlight: [7], zoom: 1.8, ...traveler(12, [11], 5, ['zoom', '1.8×']),
            caption: 'Zoom in on the 2. Your explorer stays put.',
        },
        {
            tiles: open, highlight: [7], zoom: 1, ...traveler(12, [11], 5, ['zoom', '1×']),
            caption: 'Select the zoom value to fit the board again.',
        },
    ],
}];
