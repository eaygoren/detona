import type { Board } from '../../game/board/Board';
import { CAMP_COST, CAMP_GAIN, CAMP_RESERVE, CRYSTAL_GAIN } from '../../game/nomad/Supplies';
import type { Direction } from '../../game/nomad/Wind';
import { element } from '../dom';
import { icon } from '../icon';

export const angles: Record<Direction, number> = { North: 0, East: 90, South: 180, West: 270 };

function indicator(name: 'crystal' | 'campfire' | 'wind', label: string) {
    const row = element('span', 'kit-' + name);
    const image = icon(name);
    const value = element('strong');
    const title = element('span', 'kit-label', label);
    row.append(image, title, value);
    return { row, image, value, title };
}

/** One compact entry point for checking supplies and confirming a campsite. */
export class ExpeditionPanel {
    readonly trigger = element('button', 'expedition-kit');
    private readonly crystal = indicator('crystal', 'Crystals');
    private readonly camp = indicator('campfire', 'Campfire');
    private readonly wind = indicator('wind', 'Wind');
    private readonly dialog = element('dialog', 'kit-dialog');
    private readonly build = element('button', 'kit-build', `Build camp · −${CAMP_COST}`);
    private readonly status = element('p', 'kit-status');
    private readonly breeze = element('strong');
    private readonly direction = icon('wind');

    constructor(root: HTMLElement, private readonly board: Board, busy: () => boolean, buildCamp: () => void,
        signal: AbortSignal) {
        const mode = board.nomad!;
        this.trigger.setAttribute('aria-label', 'Expedition kit and campfire');
        this.trigger.setAttribute('aria-haspopup', 'dialog');
        this.trigger.append(this.crystal.row);
        if (mode.wind.interval) this.trigger.append(this.wind.row);
        this.trigger.append(this.camp.row);
        this.camp.value.dataset.total = String(mode.supplies.camps);
        this.dialog.setAttribute('aria-label', 'Expedition kit');
        this.dialog.append(element('h2', '', 'Expedition kit'));
        const entry = (name: 'crystal' | 'wind' | 'campfire', title: string, description: string) => {
            const section = element('section');
            const heading = element('h3', '', title);
            section.append(name === 'wind' ? this.direction : icon(name), heading, element('p', '', description));
            this.dialog.append(section);
            return heading;
        };
        entry('crystal', 'Energy Crystal',
            `Gain up to ${CRYSTAL_GAIN} stamina. Walk onto crystals uncovered by a chain reveal to collect them.`);
        if (mode.wind.interval) {
            entry('wind', 'Wind', `Changes every ${mode.wind.interval} turns. With the wind costs 0, against it costs 2. Sideways and diagonal steps cost 1. Retracing is free.`)
                .append(this.breeze);
        }
        entry('campfire', 'Campfire',
            `Build on your cell for ${CAMP_COST} stamina. Each return restores up to ${CAMP_GAIN} from a reserve of ${CAMP_RESERVE}. See one ring farther while here.`);
        const actions = element('div', 'kit-actions');
        const close = element('button', '', 'Close');
        actions.append(close, this.build);
        this.dialog.append(this.status, actions);
        root.append(this.trigger, this.dialog);
        this.trigger.addEventListener('click', () => {
            if (!busy()) this.dialog.showModal();
        });
        close.addEventListener('click', () => this.dialog.close());
        this.build.addEventListener('click', () => {
            if (busy() || !mode.canCamp) return;
            this.dialog.close();
            buildCamp();
        });
        signal.addEventListener('abort', () => this.dialog.close(), { once: true });
    }

    get open() { return this.dialog.open; }

    update() {
        const { board } = this;
        const { supplies, wind, position, canCamp, stamina } = board.nomad!;
        const reserve = position ? board.cells[position.y][position.x].campReserve : undefined;
        this.crystal.value.textContent = `${supplies.collected}/${supplies.total}`;
        this.camp.value.textContent = String(supplies.camps);
        this.wind.title.textContent = wind.direction ?? 'Wind';
        this.wind.image.style.rotate = (wind.direction ? angles[wind.direction] : 0) + 'deg';
        this.direction.style.rotate = this.wind.image.style.rotate;
        this.wind.value.textContent = wind.direction ? String(wind.remaining) : '–';
        this.breeze.textContent = wind.direction
            ? `${wind.direction} · ${wind.remaining} turn${wind.remaining === 1 ? '' : 's'} left`
            : `Changes every ${wind.interval} turns`;
        this.build.disabled = board.gameOver || !canCamp;
        this.status.textContent = board.gameOver ? 'Expedition ended'
            : !position ? 'Reveal a cell to start'
            : reserve !== undefined ? `At camp · ${reserve}/${CAMP_RESERVE} reserve · +1 sight`
            : !supplies.camps ? 'All camps placed'
            : stamina <= CAMP_COST ? `You need at least ${CAMP_COST + 1} stamina`
            : !canCamp ? 'Move to an open cell without a special item'
            : `${supplies.camps} camp${supplies.camps === 1 ? '' : 's'} left · ${stamina - CAMP_COST} stamina after building`;
    }
}
