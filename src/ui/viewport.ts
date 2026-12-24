export function isMobileView() {
    const preview = import.meta.env.DEV ? window.frameElement?.getAttribute('data-mode') : null;
    return preview ? preview === 'mobile' : matchMedia('(pointer: coarse)').matches;
}

export type NomadLayoutKind = 'desktop' | 'portrait' | 'landscape';

export function nomadLayout(): NomadLayoutKind {
    if (!isMobileView()) return 'desktop';
    return matchMedia('(orientation: portrait)').matches ? 'portrait' : 'landscape';
}
