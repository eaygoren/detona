export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
}

export function logo(name: string, className: string, alt: string) {
    const image = element('img', className);
    image.draggable = false;
    image.alt = alt;
    image.src = `assets/images/${name}.png`;
    return image;
}

export function menuTitle(text: string, accent: string) {
    const title = element('h1', '', text);
    title.append(' ', element('span', 'accent', accent));
    return title;
}

/** Exo 2's digits vary slightly in width even with tabular-nums enabled. */
export function setCounter(node: HTMLElement, value: string | number) {
    const text = String(value);
    if (node.textContent === text) return;
    node.replaceChildren(...Array.from(text, char =>
        /\d/.test(char) ? element('span', 'counter-digit', char) : char));
}

export function button(text: string, click: () => void, className = '') {
    const node = element('button', 'button ' + className, text);
    node.type = 'button';
    node.addEventListener('click', click);
    return node;
}
