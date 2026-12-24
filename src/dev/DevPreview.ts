import { element } from '../ui/dom';
import { toggleDevMode } from './devMode';
import { devices, fitViewport, resolutions, type Viewport } from './viewports';
import './dev-preview.css';

function selector(label: string, presets: readonly Viewport[], initial: string) {
    const select = element('select');
    select.setAttribute('aria-label', label);
    presets.forEach(({ name }, index) => select.add(new Option(name, String(index), false, name === initial)));
    return select;
}

function toggleGroup(key: 'mode' | 'orientation', labels: string[], onChange: (value: string) => void) {
    const group = element('div', 'dev-preview-switch');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', key === 'mode' ? 'Preview mode' : 'Orientation');
    const buttons = labels.map((label, index) => {
        const button = element('button', '', label);
        button.type = 'button';
        button.dataset[key] = label.toLowerCase();
        button.setAttribute('aria-pressed', String(index === 0));
        button.addEventListener('click', () => {
            for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
            onChange(label);
        });
        return button;
    });
    group.append(...buttons);
    return group;
}

export function mountDevPreview() {
    const shell = element('div', 'dev-preview');
    const toolbar = element('div', 'dev-preview-toolbar');
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Development preview');
    const stage = element('div', 'dev-preview-stage');
    const frame = element('iframe');
    frame.title = 'Game preview';

    const resolution = selector('Resolution', resolutions, 'Full HD');
    const device = selector('Device', devices, 'iPhone 15');
    const mobileControls = element('div', 'dev-preview-mobile');
    mobileControls.hidden = true;
    const dimensions = element('output');
    dimensions.setAttribute('aria-label', 'Viewport size');
    const devMode = element('button', '', 'Dev Mode');
    devMode.type = 'button';
    devMode.title = 'Show locked achievements and hidden cells after the first reveal';
    devMode.setAttribute('aria-pressed', 'false');
    devMode.addEventListener('click', () => {
        devMode.setAttribute('aria-pressed', String(toggleDevMode(frame)));
        frame.focus();
    });
    const fullscreen = element('button', '', 'Fullscreen');
    fullscreen.type = 'button';
    fullscreen.dataset.fullscreen = '';
    fullscreen.hidden = !document.fullscreenEnabled;

    let mobile = false;
    let landscape = false;

    function updateViewport() {
        if (document.fullscreenElement === stage) {
            delete frame.dataset.mode;
            return;
        }
        const preset = mobile ? devices[device.selectedIndex] : resolutions[resolution.selectedIndex];
        const { width, height, scale } = fitViewport(preset, stage.getBoundingClientRect(), mobile && landscape);
        frame.dataset.mode = mobile ? 'mobile' : 'desktop';
        frame.style.setProperty('--preview-width', width + 'px');
        frame.style.setProperty('--preview-height', height + 'px');
        frame.style.setProperty('--preview-scale', String(scale));
        dimensions.textContent = `${width} × ${height}`;
    }

    const modes = toggleGroup('mode', ['Desktop', 'Mobile'], value => {
        mobile = value === 'Mobile';
        mobileControls.hidden = !mobile;
        resolution.hidden = mobile;
        updateViewport();
    });
    const orientations = toggleGroup('orientation', ['Portrait', 'Landscape'], value => {
        landscape = value === 'Landscape';
        updateViewport();
    });
    resolution.addEventListener('change', updateViewport);
    device.addEventListener('change', updateViewport);
    fullscreen.addEventListener('click', async () => {
        try {
            await stage.requestFullscreen({ navigationUI: 'hide' });
        } catch (error) {
            console.warn('Could not enter fullscreen preview.', error);
        }
    });
    stage.addEventListener('fullscreenchange', () => {
        const active = document.fullscreenElement === stage;
        toolbar.hidden = active;
        updateViewport();
        if (active) frame.focus();
        else fullscreen.focus({ preventScroll: true });
    });

    mobileControls.append(device, orientations);
    toolbar.append(modes, resolution, mobileControls, dimensions, devMode, fullscreen);
    shell.append(toolbar, stage);
    document.body.replaceChildren(shell);

    // Set the viewport before loading the game. Changing a preset never reloads the round.
    updateViewport();
    frame.src = window.location.href;
    frame.addEventListener('load', () => frame.focus(), { once: true });
    stage.append(frame);
    new ResizeObserver(updateViewport).observe(stage);
}
