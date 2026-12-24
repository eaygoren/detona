import { invoke, isTauri } from '@tauri-apps/api/core';
import { Store } from '@tauri-apps/plugin-store';

export async function openProfile() {
    if (!isTauri()) return null;
    return Store.load('player-data.json', { autoSave: false, defaults: {} });
}

export async function deleteProfile() {
    if (isTauri()) await invoke('delete_player_profile');
}

export async function quit() {
    if (isTauri()) await invoke('exit_app');
    else window.close();
}
