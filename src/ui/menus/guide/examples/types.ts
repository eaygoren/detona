import type { IconName } from '../../../../config/icons';
import type { MutationZone } from '../../../../game/mechanics/MutationZone';
import type { WalkPlan } from '../../../../game/modes/NomadMode';
import type { Sight } from '../../../../game/nomad/Exploration';
import type { Position } from '../../../../types/game';
import type { MapSource } from '../../../board/MapRenderer';

export interface Journey {
    position: number;
    /** Previous cells, oldest first, just like the Nomad trail. */
    trail: readonly number[];
}

export type ExampleCounter = [icon: IconName, value: string, rotation?: number];
export type ExampleCue = 'target' | 'danger' | 'special' | 'trail' | 'detail';

export interface ExampleStep {
    /** Row-major tile names understood by paintTile. Positions are zero-based cell indices. */
    tiles: readonly (readonly string[])[];
    caption: string;
    /** Omit for a standard explanation. The last step stays visible until replay. */
    pace?: 'movement' | 'normal' | 'complex' | 'calculation';
    counters: readonly ExampleCounter[];
    highlight: readonly number[];
    /** Meaning of the highlighted cells, independent of the action that produced this step. */
    cue?: ExampleCue;
    /** Explicit board input for actions that do not move the explorer. */
    actionCell?: number;
    effect?: 'distortion' | 'scan' | 'inspect' | 'pickup' | 'chain' | 'absorb';
    hiddenMine?: number;
    zone?: MutationZone;
    journey?: Journey;
    warp?: 'tunnel' | 'teleport';
    preview?: WalkPlan;
    sight?: readonly Sight[];
    zoom?: number;
    map?: { source: MapSource; selected?: Position };
}

export interface ExampleScene {
    label: string;
    steps: readonly ExampleStep[];
}
