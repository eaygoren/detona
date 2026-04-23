import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const packageJsonPath = path.join(root, 'package.json');
const tauriConfigPath = path.join(root, 'tauri', 'tauri.conf.json');

const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const tauriConfig = JSON.parse(fs.readFileSync(tauriConfigPath, 'utf8'));

if (!pkg.version) {
  throw new Error('package.json version is missing');
}

const prev = tauriConfig.version;
if (prev !== pkg.version) {
  tauriConfig.version = pkg.version;
  fs.writeFileSync(tauriConfigPath, `${JSON.stringify(tauriConfig, null, 2)}\n`, 'utf8');
  console.log(`Synced tauri version: ${prev ?? '(none)'} -> ${pkg.version}`);
} else {
  console.log(`Version already synced: ${pkg.version}`);
}
