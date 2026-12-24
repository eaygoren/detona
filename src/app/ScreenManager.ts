import { Scope } from '../core/Scope';

export type Screen = (root: HTMLElement, scope: Scope) => void;

export class ScreenManager {
    private active?: Scope;

    constructor(private readonly root: HTMLElement) {}

    show(screen: Screen) {
        this.active?.dispose();
        this.root.replaceChildren();
        this.active = new Scope();
        screen(this.root, this.active);
    }
}
