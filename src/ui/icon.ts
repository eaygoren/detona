import { iconLabels, type IconName } from '../config/icons';
import { element, setCounter } from './dom';

/** Use an empty alt when accompanying text already describes the icon. */
export function icon(name: IconName, alt = '') {
    const image = document.createElement('img');
    image.className = 'icon';
    image.src = `assets/icons/${name}.svg`;
    image.alt = alt;
    image.draggable = false;
    return image;
}

/** Keep the image mounted while the counter or clock changes. */
export function iconLabel(node: HTMLElement, name: IconName, value?: number | string) {
    if (node.dataset.icon !== name) {
        node.dataset.icon = name;
        node.replaceChildren(icon(name, iconLabels[name]));
    }
    if (value === undefined) return;
    if (node.childElementCount === 1) node.append(' ', element('span', 'counter-value'));
    setCounter(node.lastElementChild as HTMLElement, value);
}
