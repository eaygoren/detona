import { element } from '../dom';
import type { MobileParts } from './NomadMobile';

/** Keep the preview above the player's finger and the map and kit below the board. */
export function composePortrait({ title, stamina, meter, wind, map, items, powers }: MobileParts) {
    const layer = element('div', 'portrait-panels');
    const energy = element('section', 'portrait-energy');
    const line = element('div', 'energy-line');
    line.append(stamina, wind);
    energy.append(line, meter.track, meter.strip);

    const supplies = element('section', 'portrait-supplies');
    const pack = element('div', 'portrait-pack');
    const miniature = element('div', 'portrait-map');
    pack.append(items, powers);
    miniature.append(map);
    supplies.append(pack, miniature);
    layer.append(title, energy, supplies);
    return layer;
}
