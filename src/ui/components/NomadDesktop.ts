import type { IconName } from '../../config/icons';
import type { Board } from '../../game/board/Board';
import { MUTATION_START } from '../../game/mechanics/MutationZone';
import { CRYSTAL_GAIN } from '../../game/nomad/Supplies';
import { element, setCounter } from '../dom';
import { icon } from '../icon';
import { angles } from './ExpeditionPanel';
import { hudHints } from './hints';
import { StaminaMeter } from './StaminaMeter';
import { nomadTitle, type NomadSlots } from './NomadPanels';

function panel(name: string) {
    const node = element('section', 'nomad-panel');
    node.append(element('h2', '', name));
    return node;
}

function stat(parent: HTMLElement, name: IconName, label: string, hint: string) {
    const row = element('div', 'nomad-stat');
    const image = icon(name);
    const title = element('span', '', label);
    const value = element('strong');
    row.dataset.hint = hint;
    row.dataset.stat = name;
    row.append(image, title, value);
    parent.append(row);
    return { row, image, title, value };
}

function countdown(value: HTMLElement, count: number, unit: string) {
    setCounter(value, count);
    value.append(element('small', 'count-unit', ' ' + unit + (count === 1 ? '' : 's')));
}

/** Desktop composition only. The map, tools and dialogs retain their round-scoped bindings. */
export class NomadDesktop {
    private readonly layer = element('div', 'nomad-panels');
    private readonly teleports: HTMLElement;
    private readonly crystals: HTMLElement;
    private readonly shields: HTMLElement;
    private readonly magnets: HTMLElement;
    private readonly insight: HTMLElement;
    private readonly mutation: HTMLElement;
    private readonly wind: ReturnType<typeof stat>;
    private readonly direction = element('small');
    readonly meter: StaminaMeter;

    constructor(private readonly root: HTMLElement, private readonly board: Board, private readonly slots: NomadSlots) {
        const { config, nomad } = board;
        const hints = hudHints(config.movingMines);
        const title = nomadTitle(board);

        const left = element('div', 'nomad-stack supplies');
        const expedition = panel('Expedition');
        const stamina = stat(expedition, 'lightning', 'Stamina', hints.stamina);
        this.meter = new StaminaMeter(nomad!, stamina.value, slots.summary);
        expedition.append(this.meter.track, this.meter.strip);
        this.teleports = stat(expedition, 'vortex', 'Teleports', hints.teleport).value;
        this.crystals = stat(expedition, 'crystal', 'Crystals',
            `Reveal a crystal directly or visit one to recover up to ${CRYSTAL_GAIN} stamina.`).value;
        expedition.append(slots.kit);
        const powers = panel('Power-ups');
        this.shields = stat(powers, 'shield', 'Shields', 'A shield absorbs one mine hit.').value;
        this.magnets = stat(powers, 'magnet', 'Magnets', 'Scan a 3×3 area to pin a hidden mine.').value;
        this.insight = stat(powers, 'eye', 'Insight', hints.insight).value;
        left.append(expedition, powers);

        const right = element('div', 'nomad-stack navigation');
        const map = panel('Minimap');
        map.append(slots.map, slots.zoom);
        const field = panel('Field');
        this.wind = stat(field, 'wind', 'Wind', nomad!.wind.interval
            ? 'With the wind costs 0 stamina, against it costs 2. Other steps cost 1. Retracing is free.'
            : 'Wind is disabled on Easy.');
        this.wind.title.append(this.direction);
        if (!nomad!.wind.interval) this.wind.row.classList.add('off');
        const size = config.fuzzyZoneSize;
        stat(field, 'dice', 'Fuzzy zone', 'Numbers in the amber zone can be off by one. Chord with care.')
            .value.textContent = size ? `${size} × ${size}` : 'Off';
        const mutation = stat(field, 'dna', 'Mutation', config.mutationZone
            ? hints.mutationZone : 'Mutation is disabled on Easy.');
        this.mutation = mutation.value;
        if (!config.mutationZone) {
            mutation.row.classList.add('off');
            this.mutation.textContent = 'Off';
        }
        right.append(map, field);
        this.layer.append(title, left, right);
        root.append(this.layer);
        this.update();
    }

    update() {
        const { board } = this;
        const { config, mutationZone } = board;
        const { supplies, charges, wind } = board.nomad!;
        this.meter.update();
        setCounter(this.teleports, `${charges}/${config.teleports}`);
        setCounter(this.crystals, `${supplies.collected}/${supplies.total}`);
        setCounter(this.shields, `${board.collectedShields}/${config.shields}`);
        setCounter(this.magnets, `${board.collectedMagnets}/${config.magnets}`);
        setCounter(this.insight, board.insightCharges);
        if (mutationZone) {
            const side = 2 * mutationZone.radius + 1;
            setCounter(this.mutation, `${side} × ${side}`);
        } else if (config.mutationZone) {
            countdown(this.mutation, Math.max(0, MUTATION_START - board.moveCount), 'move');
        }
        const { direction, remaining, interval } = wind;
        if (!direction) {
            this.wind.value.textContent = interval ? '–' : 'Off';
            return;
        }
        if (this.direction.textContent !== direction) {
            if (this.direction.textContent && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                this.wind.image.animate([{ scale: 1 }, { scale: 1.24 }, { scale: 1 }], 420);
            }
            this.direction.textContent = direction;
            this.wind.image.style.rotate = angles[direction] + 'deg';
        }
        countdown(this.wind.value, remaining, 'turn');
    }

    remove() {
        const { map, zoom, kit, summary } = this.slots;
        this.root.append(map, zoom, kit, summary);
        this.layer.remove();
    }
}
