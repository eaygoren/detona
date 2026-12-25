/** The player setting is shared by CSS, menu transitions and programmatic effects. */
export function effectsOff() {
    return document.documentElement.hasAttribute('data-effects-off');
}

export function reducedMotion() {
    return effectsOff() || matchMedia('(prefers-reduced-motion: reduce)').matches;
}
