import { NOMAD_PRESETS } from '../../../config/presets';
import { MUTATION_START } from '../../../game/mechanics/MutationZone';
import { TRAIL_LENGTH } from '../../../game/modes/NomadMode';
import { SIGHT_RADIUS } from '../../../game/nomad/Exploration';
import { CAMP_COST, CAMP_GAIN, CAMP_RESERVE, CRYSTAL_GAIN } from '../../../game/nomad/Supplies';
import { stepCost } from '../../../game/nomad/Wind';
import { desktopZoom, MAX_ZOOM } from '../../board/NomadFraming';
import * as examples from './examples/nomad';
import type { GuideGroup } from './topics';

const { small, medium, large, massive } = NOMAD_PRESETS;
const movement: GuideGroup = {
    label: 'Movement',
    topics: [
        {
            title: 'Getting Started', icon: 'nomad',
            examples: examples.gettingStarted,
            summary: 'Open every safe cell before you run out of stamina. Your explorer starts on the first cell you reveal.',
            rows: [
                ['Start', 'Choose any covered cell to begin. The camera follows your explorer.'],
                ['Explore', 'Reveal, flag or use Insight on one of the eight cells around you.'],
                ['Travel', 'Choose an open cell to walk there. Crossing known ground can cost stamina.'],
            ],
            tip: `On Easy you start with ${small.stamina} stamina and ${small.teleports} teleports. Try a short walk first.`,
        },
        {
            title: 'Walking', icon: 'walking',
            examples: examples.walking,
            summary: 'Opening a new safe neighbor moves you there for free. Walking across open cells can cost stamina.',
            rows: [
                ['Walk', { desktop: 'With Reveal selected, click another open cell.', touch: 'With Reveal selected, tap another open cell.' }],
                ['Path', 'Your explorer takes the lowest-cost route. If two routes cost the same, the shorter one wins.'],
                ['Cost', 'A normal step costs 1 stamina. Wind and your trail can change the cost.'],
            ],
            tip: 'A longer route can be cheaper if the wind is behind you.',
        },
        {
            title: 'Route Preview', icon: 'route-preview',
            examples: examples.routePreview,
            summary: 'Preview the route, stamina cost and recovery before you walk.',
            rows: [
                ['Preview', { desktop: 'With Reveal selected, hover over an open destination.', touch: 'In Reveal mode, hold an open cell. Slide to aim and release to walk. Slide off the board to cancel.' }],
                ['Colors', 'Teal steps are free. Gold costs 1 stamina and orange costs 2.'],
                ['Outline', 'Orange warns you would finish at zero. Red means the route is blocked or costs too much.'],
            ],
            tip: 'Pay for each step before collecting anything on that cell. A crystal farther ahead cannot pay for an earlier step.',
        },
        {
            title: 'Trail', icon: 'trail',
            examples: examples.trail,
            summary: `Retrace up to ${TRAIL_LENGTH} recent steps without spending stamina, even against the wind.`,
            rows: [
                ['Follow', 'The teal trail leads back through cells you just visited.'],
                ['Return', 'Each step back uses one trail mark. Walking forward again can cost stamina.'],
                ['Reset', 'Taking a tunnel or teleporting clears your trail.'],
            ],
            tip: 'Explore a short side path and retrace it before your starting point drops off the trail.',
        },
        {
            title: 'Teleport', icon: 'vortex',
            examples: examples.teleport,
            summary: 'Spend one charge to jump to another open cell without paying for the walk.',
            rows: [
                ['Target', { desktop: 'Press T or select Teleport, then click an open cell.', touch: 'Choose Teleport and tap an open cell on the board.' }],
                ['Arrival', 'You collect a crystal or recover energy from a camp at your destination.'],
                ['Charges', 'A jump clears your trail. An invalid target costs no charge.'],
            ],
            tip: 'Save a charge for a distant area that would take many paid steps to reach.',
        },
        {
            title: 'Tunnels', icon: 'hole',
            examples: examples.tunnels,
            summary: 'Two matching portals form a shortcut. Revealing one end also opens its partner.',
            rows: [
                ['Enter', 'End a walk on a portal to cross. If you already stand on it, select your cell to travel.'],
                ['Cost', 'Normal step costs apply on the way in. Crossing is free and clears your trail.'],
                ['Stay', 'Use the Chord button to open neighbors without entering the portal.'],
            ],
            tip: 'Look for a dashed line on the map to see where a tunnel leads.',
        },
        {
            title: 'Zoom', icon: 'zoom',
            examples: examples.zoom,
            summary: 'Zoom in to inspect clues or fit the whole board to plan a longer journey.',
            rows: [
                ['Adjust', {
                    desktop: 'Use the mouse wheel over the board or the − and + buttons.',
                    touch: 'Use the − and + buttons. The first reveal adjusts zoom automatically unless you already chose a scale.',
                }],
                ['Fit', 'Select the zoom value between the buttons to see the entire board.'],
                ['Range', `Zoom reaches ${MAX_ZOOM}×. Your explorer stays in view while moving.`],
            ],
            tip: {
                desktop: `The first reveal zooms to ${desktopZoom('large', true)}× on Hard and ${desktopZoom('massive', true)}× on Nightmare unless you already chose a zoom or Fit.`,
                touch: 'Zooming changes the view. Walk closer to bring distant clues out of the fog.',
            },
        },
    ],
};

const survival: GuideGroup = {
    label: 'Survival',
    topics: [
        {
            title: 'Stamina', icon: 'lightning',
            examples: examples.stamina,
            summary: 'Your expedition ends if you finish a walk at zero stamina after collecting any supplies.',
            rows: [
                ['Spend', 'Walks and camps can cost stamina. Revealing a safe neighbor is free.'],
                ['Recover', 'Use Chord, collect crystals or revisit a camp. You can store twice your starting stamina.'],
                ['Last step', 'You get a warning before a walk that would leave you at zero. Cancel to choose another route.'],
            ],
            tip: 'A crystal on your last affordable step can save the expedition.',
        },
        {
            title: 'Chord', icon: 'chord',
            examples: examples.chord,
            summary: 'Open several neighbors from your current cell and recover stamina without moving.',
            rows: [
                ['Prepare', 'Stand on a numbered cell. For an ordinary clue, match the flags to the number.'],
                ['Open', 'Choose Chord to reveal the remaining covered neighbors. A misplaced flag can expose a mine.'],
                ['Recover', 'Gain 1 stamina per newly opened cell, up to your capacity.'],
            ],
            tip: 'For green clues, subtract the clue from the neighbor count. An amber clue can mislead you.',
        },
        {
            title: 'Energy Crystal', icon: 'crystal',
            examples: examples.energyCrystal,
            summary: `Collect a crystal to restore up to ${CRYSTAL_GAIN} stamina. Each crystal works once.`,
            rows: [
                ['Direct reveal', 'Open a crystal cell yourself to move onto it and collect it immediately.'],
                ['Chain reveal', 'A chain, Chord or Insight can expose a crystal. Walk or teleport onto it to collect it.'],
                ['Capacity', 'Any energy above your stamina limit is lost.'],
            ],
            tip: 'Leave a visible crystal for the return journey if your stamina is already full.',
        },
        {
            title: 'Campfire', icon: 'campfire',
            examples: examples.campfire,
            summary: 'Turn an ordinary open cell into a rest stop you can visit again.',
            rows: [
                ['Build', `Choose Build camp in the expedition kit. It costs 1 kit and ${CAMP_COST} stamina. Keep at least 1 stamina.`],
                ['Return', `Each visit restores up to ${CAMP_GAIN} stamina from a reserve of ${CAMP_RESERVE}.`],
                ['Sight', 'Standing at camp lets you see one ring farther, even after the reserve runs out.'],
            ],
            tip: 'Place a camp at a junction you expect to cross several times.',
        },
        {
            title: 'Wind', icon: 'wind',
            examples: examples.wind,
            summary: 'The arrow shows the free direction for the entire walk.',
            rows: [
                ['With wind', `${stepCost(1, 0, 'East')} stamina per step along the arrow.`],
                ['Across', `${stepCost(0, 1, 'East')} stamina per sideways or diagonal step.`],
                ['Against', `${stepCost(-1, 0, 'East')} stamina per step into the wind. Retracing stays free.`],
            ],
            tip: `Easy has no wind. It changes every ${medium.expedition.windInterval} turns on Normal, ${large.expedition.windInterval} on Hard and ${massive.expedition.windInterval} on Nightmare.`,
        },
        {
            title: 'Expedition Kit', icon: 'expedition-kit',
            examples: examples.expeditionKit,
            summary: 'Open the crystal and campfire panel to check your supplies and prepare a campsite.',
            rows: [
                ['Crystals', 'Compare the number collected with the total on this board.'],
                ['Camps', 'Check how many camps you can still build and whether your current cell is suitable.'],
                ['Forecast', 'When wind is active, the arrow and counter show its direction and turns remaining.'],
            ],
            tip: 'One walk counts as one turn regardless of its length. Placing a flag leaves the wind counter unchanged.',
        },
    ],
};

const exploration: GuideGroup = {
    label: 'Exploration',
    topics: [
        {
            title: 'Fog of War', icon: 'fog-of-war',
            examples: examples.fogOfWar,
            summary: `Your explorer sees the nearest ${SIGHT_RADIUS} rings clearly. Visibility fades over the next two rings.`,
            rows: [
                ['Memory', 'Distant explored cells remain visible as silhouettes. Unexplored ground stays dark.'],
                ['Walking', 'Every step records the area around you.'],
                ['Warping', 'Teleporting updates your view at the destination. You learn nothing about the cells in between.'],
            ],
            tip: `Stand at a camp to extend clear sight to ${SIGHT_RADIUS + 1} rings.`,
        },
        {
            title: 'Minimap', icon: 'minimap',
            examples: examples.minimap,
            summary: 'Use the small map to see your position, field of view and the terrain you have explored.',
            rows: [
                ['You', 'The mint dot marks your explorer. The pale square shows your sight range.'],
                ['Terrain', 'Light cells are open. Red marks flags, cyan diamonds mark crystals and orange dots mark camps.'],
                ['Routes', 'A teal line traces your steps. Dashed lines connect matching tunnel portals.'],
            ],
            tip: 'Preview a walk on the board to see its route on the minimap.',
        },
        {
            title: 'Expedition Map', icon: 'expedition-map',
            examples: examples.expeditionMap,
            summary: 'Expand the map to inspect distant areas and choose a teleport destination.',
            rows: [
                ['Open', { desktop: 'Press M or use the expand button on the minimap.', touch: 'Tap the minimap to open the expedition map.' }],
                ['Choose', 'Select another open cell and check its column and row.'],
                ['Confirm', 'Choose Teleport to spend one charge. Close cancels the selection.'],
            ],
            tip: { desktop: 'Clicking an open cell on the small map teleports immediately. Expand it first to confirm your target.', touch: 'You can change your target on the expanded map before you confirm.' },
        },
        {
            title: 'Fuzzy Zone', icon: 'fuzzy-zone',
            examples: examples.fuzzyZone,
            summary: 'Amber clues can be one higher or lower than the real mine count.',
            rows: [
                ['Example', 'An amber 2 could mean one mine or three.'],
                ['Chord', 'The game checks flags against the displayed clue. Matching it can still uncover a mine.'],
                ['Overlap', 'A green mutation takes priority over the amber clue.'],
            ],
            tip: 'Use ordinary numbers outside the zone to check which cells are safe.',
        },
        {
            title: 'Mutation Zone', icon: 'dna',
            examples: examples.nomadMutation,
            summary: `On Normal and above, a green zone starts after move ${MUTATION_START}. Its numbers count safe neighbors.`,
            rows: [
                ['Count', 'Subtract the green number from the total number of neighboring cells to find the mines.'],
                ['Chord', 'Match flags to the mine count. A green 6 with eight neighbors needs two flags.'],
                ['Overlap', 'Where the zones overlap, the green clue takes priority.'],
            ],
            tip: 'A corner has 3 neighbors. A green 2 there means 1 mine.',
        },
    ],
};

export const nomadGroups = [movement, survival, exploration];
