import { Howl, Howler } from 'howler';

const sounds = {
    collect: 0.5, countdown: 0.05, explosion: 0.5, glitch: 0.5,
    menu: 0.25, mutation: 0.5, notification: 0.5, radar: 0.5,
    reveal: 0.5, shield: 0.5, start: 0.5, teleport: 0.4, theme: 0.5,
    tunnel: 0.5, 'ui-click': 0.25, 'ui-close': 0.5, 'ui-hover': 0.5,
    vision: 0.5, win: 0.5,
};

type Sound = keyof typeof sounds;
type Music = 'theme' | 'menu' | 'countdown';

export class AudioService {
    private readonly tracks = new Map<Sound, Howl>();
    private current?: Music;

    setEnabled(enabled: boolean) {
        Howler.mute(!enabled);
    }

    private track(name: Sound) {
        let track = this.tracks.get(name);
        if (!track) {
            track = new Howl({
                src: [`assets/sounds/${name}.mp3`],
                volume: sounds[name],
                loop: name === 'theme' || name === 'menu' || name === 'countdown',
                rate: name === 'countdown' ? 0.335 : 1,
            });
            this.tracks.set(name, track);
        }
        return track;
    }

    play(name: Exclude<Sound, Music>, speed = 1) {
        const track = this.track(name);
        const id = track.play();
        if (speed !== 1) track.rate(speed, id);
    }

    music(next?: Music) {
        if (this.current === next) return;
        if (this.current === 'theme' && next === 'countdown') this.track('theme').pause();
        else if (this.current) this.track(this.current).stop();
        if (next === 'menu') this.tracks.get('theme')?.stop();
        this.current = next;
        if (next) this.track(next).play();
    }
}
