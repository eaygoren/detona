import type { Services } from '../../app/Services';
import { button, element } from '../dom';

export function settings(services: Services, confirmDelete: () => void) {
    const section = element('section', 'selection');
    const choices = element('div', 'choices settings');
    function toggle(label: string, key: 'soundEnabled' | 'effectsEnabled') {
        const state = element('span');
        const control = button(label + ': ', () => {
            services.storage.setItem(key, !services.storage.getItem(key));
            update();
        });
        function update() {
            const enabled = services.storage.getItem(key);
            state.textContent = enabled ? 'ON' : 'OFF';
            state.classList.toggle('disabled', !enabled);
            control.setAttribute('aria-pressed', String(enabled));
        }
        control.append(state);
        update();
        return control;
    }
    choices.append(toggle('Sound', 'soundEnabled'), toggle('Effects', 'effectsEnabled'),
        button('Delete User Data', confirmDelete, 'delete'),
        element('p', '', 'Deleting user data removes\nyour local player data'));
    section.append(element('h1', '', 'Settings'), choices);
    return section;
}
