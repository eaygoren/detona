export const menuDurations = {
    enter: 250,
    back: 150,
    submenu: 200,
    dialog: 200,
};

export function fadeIn(node: HTMLElement, duration: number, from = 0) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    node.animate([{ opacity: from }, { opacity: 1 }], { duration, easing: 'ease-in-out' });
}

export function fadeOut(node: HTMLElement, duration: number, onRemoved?: () => void) {
    node.inert = true;
    function remove() {
        node.remove();
        onRemoved?.();
    }

    // Back can interrupt an entrance. Start at the opacity currently on screen.
    const opacity = Number(getComputedStyle(node).opacity);
    for (const animation of node.getAnimations()) animation.cancel();
    if (!opacity || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        remove();
        return;
    }
    const fade = node.animate([{ opacity }, { opacity: 0 }], {
        duration, easing: 'ease-in-out', fill: 'forwards',
    });
    fade.onfinish = remove;
    return fade;
}
