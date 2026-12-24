export function bindTabKeys(list: HTMLElement, tabs: HTMLButtonElement[], select: (index: number) => void) {
    list.addEventListener('keydown', event => {
        const current = tabs.findIndex(tab => tab === event.target);
        if (current < 0) return;
        const count = tabs.length;
        let next: number;
        switch (event.key) {
            case 'Home': next = 0; break;
            case 'End': next = count - 1; break;
            case 'ArrowLeft': next = (current + count - 1) % count; break;
            case 'ArrowRight': next = (current + 1) % count; break;
            default: return;
        }
        event.preventDefault();
        select(next);
        tabs[next].focus();
    });
}
