import { element } from '../dom';
import type { MobileParts } from './NomadMobile';

/** Stack navigation on the left. The kit shares the right column with the tool buttons. */
export function composeLandscape({ title, stamina, meter, wind, map, zoom, items, powers }: MobileParts) {
    const layer = element('div', 'landscape-panels');
    const navigation = element('aside', 'landscape-navigation');
    const energy = element('section', 'landscape-energy');
    energy.append(stamina, meter.track, meter.strip, wind);

    const supplies = element('section', 'landscape-supplies');
    const miniature = element('div', 'landscape-map');
    miniature.append(map);
    supplies.append(miniature, powers);
    navigation.append(title, energy, supplies, zoom);
    layer.append(navigation, items);
    return layer;
}
