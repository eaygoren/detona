import type { Services } from '../../app/Services';
import { button, element } from '../dom';

export function settings(services: Services, confirmDelete: () => void) {
    const section = element('section', 'selection');
    const choices = element('div', 'choices settings');
    const toggle = button('Sound: ', () => {
        services.toggleSound();
        update();
    });
    const state = element('span');
    function update() {
        const enabled = services.storage.getItem('soundEnabled');
        state.textContent = enabled ? 'ON' : 'OFF';
        state.classList.toggle('disabled', !enabled);
    }
    update();
    toggle.append(state);
    choices.append(toggle, button('Delete User Data', confirmDelete, 'delete'),
        element('p', '', 'Deleting user data removes\nyour local player data'));
    section.append(element('h1', '', 'Settings'), choices);
    return section;
}
