import { field } from './field';
import type { ExampleCounter } from './types';

export const edge = field('#F#F#', '#.###', '#####', '#####');
export const open = field('#F#F#', '.....', '.....', '.....');

export function traveler(position: number, trail: number[], stamina: number, status: ExampleCounter) {
    const counters: ExampleCounter[] = [['lightning', String(stamina)], status];
    return { journey: { position, trail }, counters };
}

export function point(index: number, cols: number) {
    return { x: index % cols, y: Math.floor(index / cols) };
}
