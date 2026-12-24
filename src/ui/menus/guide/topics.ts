import type { IconName } from '../../../config/icons';
import type { ExampleScene } from './examples/types';

type Instruction = string | { desktop: string; touch: string };

export interface GuideTopic {
    title: string;
    icon: IconName;
    scope?: 'both' | 'classic';
    summary: string;
    rows: readonly [label: string, instruction: Instruction][];
    tip: Instruction;
    examples?: readonly ExampleScene[];
}

export interface GuideGroup {
    label: string;
    topics: readonly GuideTopic[];
}

export function instructionFor(instruction: Instruction, touch: boolean) {
    if (typeof instruction === 'string') return instruction;
    return touch ? instruction.touch : instruction.desktop;
}
