import { button, element } from '../dom';

export function confirmation(title: string, description: string, confirm: () => Promise<void>, cancel: () => void) {
    const overlay = element('div', 'modal');
    const box = element('section', 'dialog');
    box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-label', title);
    box.setAttribute('aria-modal', 'true');
    const message = element('p', '', description);
    const yes = button('Yes', async () => {
        box.inert = true;
        try {
            await confirm();
            cancel();
        } catch (error) {
            console.error(error);
            message.textContent = 'Could not complete the action. Please try again.';
            box.inert = false;
        }
    }, 'danger');
    box.append(element('h1', '', title), message, yes, button('No', cancel));
    overlay.append(box);
    return overlay;
}
