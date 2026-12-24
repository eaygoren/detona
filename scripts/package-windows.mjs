import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import cli from '@tauri-apps/cli';

const releaseDir = resolve(process.env.CARGO_TARGET_DIR || 'tauri/target', 'release');
const output = resolve('releases');

// GNU builds load WebView2 dynamically. Include the loader in both distributions.
const loader = join(releaseDir, 'WebView2Loader.dll');
const args = ['bundle'];
if (existsSync(loader)) {
    const resources = { [loader]: 'WebView2Loader.dll' };
    args.push('--config', JSON.stringify({ bundle: { resources } }));
}
await cli.run(args, 'tauri');

mkdirSync(output, { recursive: true });
copyFileSync(join(releaseDir, 'Detona.exe'), join(output, 'Detona.exe'));
if (existsSync(loader)) copyFileSync(loader, join(output, 'WebView2Loader.dll'));
const installers = join(releaseDir, 'bundle', 'nsis');
if (existsSync(installers)) {
    for (const name of readdirSync(installers)) {
        if (name.endsWith('-setup.exe')) copyFileSync(join(installers, name), join(output, name));
    }
}
console.log('Windows artifacts copied to releases/');
