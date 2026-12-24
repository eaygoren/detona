import type { ExampleCounter, ExampleCue, ExampleStep } from './types';

export function cellCue(step: ExampleStep, index: number): ExampleCue {
    if (index === step.hiddenMine || step.effect === 'distortion') return 'danger';
    if (step.cue) return step.cue;
    if (step.effect === 'inspect' || step.effect === 'scan' || step.warp || step.zone) return 'special';
    return 'detail';
}

/** Highlights can describe an outcome. Only actual inputs get a tap ring. */
export function interactionCell(step: ExampleStep, previous: ExampleStep) {
    if (step.actionCell !== undefined) return step.actionCell;
    if (step.warp === 'tunnel' || !step.journey || step.preview) return;
    if (step.journey.position !== previous.journey?.position) return step.journey.position;
}

export function interactionCue(step: ExampleStep, previous: ExampleStep, index: number): ExampleCue {
    if (step.warp || step.effect === 'scan' || step.effect === 'inspect') return 'special';
    if (step.effect === 'distortion' || step.effect === 'absorb') return 'danger';
    if (previous.journey?.trail.includes(index)) return 'trail';
    if (previous.highlight.includes(index) && cellCue(previous, index) !== 'detail') return cellCue(previous, index);
    return 'target';
}

function amount(value: string) {
    if (/^\d+:\d\d$/.test(value)) {
        const [minutes, seconds] = value.split(':').map(Number);
        return minutes * 60 + seconds;
    }
    const match = /^(\d+)(?: \/ \d+)?$/.exec(value);
    return match ? Number(match[1]) : undefined;
}

/** Compare like resources by icon, even when the chips switch slots. */
export function counterCue([icon, value]: ExampleCounter, previous: ExampleStep, step: ExampleStep) {
    if (icon === 'skull' || (step.preview?.state === 'short' && icon === 'route-preview')) return 'danger';
    const before = previous.counters.find(([name]) => name === icon)?.[1];
    if (before === value) return;
    if (value.startsWith('+')) return 'gain';
    if (value.startsWith('−')) return 'spend';
    if (icon === 'hourglass' && step.effect === 'distortion') return 'danger';
    if (before === undefined) return;
    const from = amount(before);
    const to = amount(value);
    if (from === undefined || to === undefined || from === to) return 'change';
    if (icon === 'board-mine') return to > from ? 'danger' : 'gain';
    if (icon === 'hourglass' && to === 0) return 'danger';
    if (icon === 'trail') return 'change';
    return to > from ? 'gain' : 'spend';
}
