import { expect, it } from 'vitest';
import { iconLabels } from '../src/config/icons';

const icons = import.meta.glob<string>('../public/assets/icons/*.svg', {
    eager: true, query: '?raw', import: 'default',
});

it('ships a local vector file for every registered icon', () => {
    const paths = Object.keys(iconLabels).map(name => `../public/assets/icons/${name}.svg`);
    expect(Object.keys(icons).sort()).toEqual(paths.sort());
});

it('uses a 64-unit drawing grid and a 32px intrinsic size for the cursor hotspot', () => {
    for (const [path, svg] of Object.entries(icons)) {
        expect(svg, path).toContain('viewBox="0 0 64 64"');
        expect(svg, path).toMatch(/<svg\b[^>]*\bwidth="32"/);
        expect(svg, path).toMatch(/<svg\b[^>]*\bheight="32"/);
    }
});

it('renders icons without fonts, embedded images or external references', () => {
    for (const [path, svg] of Object.entries(icons)) {
        expect(svg, path).not.toMatch(/<(?:text|image|script|foreignObject)\b|href="(?!#)|url\((?!#)/i);
        for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) {
            expect(svg, path).toContain(`id="${id}"`);
        }
    }
});
