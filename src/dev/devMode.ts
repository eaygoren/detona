// The preview frame outlives individual rounds and device changes.
const attribute = 'data-dev-mode';
const change = 'devmodechange';

export function toggleDevMode(frame: HTMLIFrameElement) {
    const active = frame.toggleAttribute(attribute);
    frame.dispatchEvent(new Event(change));
    return active;
}

export function devModeEnabled() {
    return window.frameElement?.hasAttribute(attribute) ?? false;
}

export function onDevModeChange(refresh: () => void, signal: AbortSignal) {
    window.frameElement?.addEventListener(change, refresh, { signal });
}
