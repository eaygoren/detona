import type { IconName } from '../../config/icons';
import type { Board } from '../../game/board/Board';
import { MUTATION_START } from '../../game/mechanics/MutationZone';
import { CRYSTAL_GAIN } from '../../game/nomad/Supplies';
import { element, setCounter } from '../dom';
import { icon } from '../icon';
import { hudHints } from './hints';
import { nomadTitle, WindArrow, type NomadSlots } from './NomadPanels';
import { StaminaMeter } from './StaminaMeter';
import { composeLandscape } from './NomadLandscape';
import { composePortrait } from './NomadPortrait';
import type { NomadLayoutKind } from '../viewport';

interface MobileSlots extends NomadSlots {
    feedback: HTMLElement;
    insight: HTMLElement;
    teleport: HTMLElement;
}

function indicator(name: IconName, label: string, caption = label) {
    const button = element('button', 'mobile-stat');
    button.dataset.stat = name;
    button.dataset.label = caption;
    button.setAttribute('aria-label', label + ' information');
    const image = icon(name);
    const value = element('strong');
    button.append(image, value);
    return { button, image, value };
}

function badge(parent: HTMLElement) {
    const node = element('strong', 'charge-badge');
    node.setAttribute('aria-hidden', 'true');
    parent.append(node);
    return node;
}

export interface MobileParts {
    title: HTMLElement;
    stamina: HTMLElement;
    meter: StaminaMeter;
    wind: HTMLElement;
    map: HTMLElement;
    powers: HTMLElement;
    items: HTMLElement;
    zoom: HTMLElement;
}

/** The same live counters, hints and tools serve both touch orientations. */
export class NomadMobile {
    private readonly layer: HTMLElement;
    private readonly wind = indicator('wind', 'Wind');
    private readonly direction = element('span');
    private readonly crystal = indicator('crystal', 'Energy Crystal', 'Crystals');
    private readonly shield = indicator('shield', 'Shields');
    private readonly magnet = indicator('magnet', 'Magnets');
    private readonly mutation = indicator('dna', 'Mutation and Fuzzy Zone', 'Mutation');
    private readonly insight: HTMLElement;
    private readonly teleport: HTMLElement;
    readonly meter: StaminaMeter;
    readonly arrow = new WindArrow(this.wind.image);

    constructor(private readonly root: HTMLElement, private readonly board: Board, private readonly slots: MobileSlots,
        readonly orientation: Exclude<NomadLayoutKind, 'desktop'>) {
        const mode = board.nomad!;
        const hints = hudHints(board.config.movingMines, true);
        const stamina = indicator('lightning', 'Stamina');
        stamina.value.before(element('span', 'stamina-label', 'Stamina'));
        stamina.button.dataset.hint = hints.stamina;
        this.meter = new StaminaMeter(mode, stamina.value, slots.summary, orientation === 'landscape');
        this.meter.strip.append(slots.feedback);
        this.wind.value.before(this.direction);
        this.wind.button.dataset.hint = mode.wind.interval
            ? `Wind changes every ${mode.wind.interval} turns. Steps with the wind are free, against it cost 2, and other steps cost 1. Retracing is free.`
            : 'Wind is disabled on Easy.';
        this.wind.button.classList.toggle('off', !mode.wind.interval);
        const items = element('div', 'pack-items');
        const powers = element('div', 'pack-powers');
        this.crystal.button.dataset.hint = `Reveal a crystal directly or visit one to recover up to ${CRYSTAL_GAIN} stamina.`;
        this.shield.button.dataset.hint = 'Each shield absorbs one mine hit.';
        this.magnet.button.dataset.hint = 'A magnetic pulse scans a 3×3 area and pins a hidden mine.';
        const size = board.config.fuzzyZoneSize;
        this.mutation.button.dataset.hint = (board.config.mutationZone
            ? 'Mutation starts after 15 moves. Green numbers count safe neighbors. The zone grows every 5 moves.'
            : 'Mutation is disabled on Easy.')
            + `\nFuzzy Zone (${size}×${size}) · Amber numbers can be off by one. Chord with care.`;
        this.mutation.button.classList.toggle('off', !board.config.mutationZone);
        items.append(this.crystal.button, slots.kit);
        powers.append(this.shield.button, this.magnet.button, this.mutation.button);
        this.insight = badge(slots.insight);
        this.teleport = badge(slots.teleport);
        const compose = orientation === 'portrait' ? composePortrait : composeLandscape;
        this.layer = compose({
            title: nomadTitle(board), stamina: stamina.button, meter: this.meter, wind: this.wind.button,
            map: slots.map, zoom: slots.zoom, powers, items,
        });
        root.append(this.layer);
        this.update();
    }

    update() {
        const { board } = this;
        const { config, mutationZone } = board;
        const { wind, supplies, charges } = board.nomad!;
        this.meter.update(board.status === 'playing');
        setCounter(this.insight, board.insightCharges);
        setCounter(this.teleport, charges);
        setCounter(this.crystal.value, `${supplies.collected}/${supplies.total}`);
        setCounter(this.shield.value, `${board.collectedShields}/${config.shields}`);
        setCounter(this.magnet.value, `${board.collectedMagnets}/${config.magnets}`);
        const side = mutationZone ? 2 * mutationZone.radius + 1 : 0;
        setCounter(this.mutation.value, side ? `${side}×${side}`
            : config.mutationZone ? Math.max(0, MUTATION_START - board.moveCount) : 'Off');
        const landscape = this.orientation === 'landscape';
        this.direction.textContent = wind.direction ?? (wind.interval || landscape ? 'Wind' : 'Wind off');
        this.arrow.point(wind.direction);
        setCounter(this.wind.value, wind.direction
            ? `${landscape ? '' : '· '}${wind.remaining} turn${wind.remaining === 1 ? '' : 's'}`
            : landscape ? (wind.interval ? '–' : 'Off') : wind.interval ? '· –' : '');
    }

    remove() {
        const { map, kit, summary, feedback, zoom } = this.slots;
        this.root.append(map, zoom, kit, summary, feedback);
        this.insight.remove();
        this.teleport.remove();
        this.layer.remove();
    }
}
