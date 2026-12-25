import { chromium } from 'playwright-core';
import { build, preview } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { cpus, totalmem, release } from 'node:os';

const sections = process.argv.slice(2);
const all = ['splash', 'effects', 'modes', 'difficulty', 'layouts', 'gameplay', 'mechanics', 'feedback', 'touch', 'performance', 'hover', 'stress'];
const suites = sections.length ? sections : all;
const dir = resolve('build/qa646');
const outDir = resolve(dir, 'web');
await mkdir(dir, { recursive: true });
// Production optimizations, with one round reference for deterministic fixtures.
// The QA bundle is separate from dist, served only on loopback.
await build({
    logLevel: 'warn',
    build: { outDir, emptyOutDir: false },
    plugins: [{
        name: 'test-round', enforce: 'pre',
        transform(code, id) {
            if (!id.endsWith('/src/app/GameController.ts')) return;
            const start = 'this.engine = new GameEngine(';
            if (!code.includes(start)) throw Error('GameController test hook not installed');
            return code.replace(start, 'globalThis.qaRound = this; scope.onDispose(() => { delete globalThis.qaRound }); ' + start);
        },
    }],
});
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0, open: false } });
try {
    for (const suite of suites) {
        // GPU isolation launches a fresh browser for every case. Keep this longer test opt-in.
        if (!all.includes(suite) && suite !== 'gpu') throw Error('Unknown suite');
        const launch = () => chromium.launch({ channel: process.env.QA_BROWSER || 'chrome', args: ['--mute-audio'] });
        const browser = await launch();
        const result = { suite, start: new Date(), os: release(), browser: browser.version(), cpu: cpus()[0].model,
            ramGiB: Math.round(totalmem() / 2**30), errors: [] };
        console.log('Starting', suite, result.start);
        try {
            const module = await import('./' + suite + '.mjs');
            await module.run({ browser, launch, url: server.resolvedUrls.local[0], dir, result });
        } catch (e) {
            result.errors.push(e.stack);
        } finally {
            await browser.close();
            result.end = new Date();
            await writeFile(resolve(dir, suite + '.json'), JSON.stringify(result, null, 2));
            console.log('Finished', suite, result.end, 'errors', result.errors.length, result.errors.slice(0, 2));
            if (result.errors.length) process.exitCode = 1;
        }
    }
} finally {
    await server.close();
}
