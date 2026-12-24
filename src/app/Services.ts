import { EventBus } from '../core/EventBus';
import { AudioService } from '../services/AudioService';
import { StorageService } from '../services/StorageService';
import { AchievementService } from '../services/AchievementService';

export class Services {
    readonly events = new EventBus();
    readonly audio = new AudioService();
    readonly storage = new StorageService(this.events);
    readonly achievements = new AchievementService(this.events, this.storage);

    async init() {
        await this.storage.init();
        this.audio.setEnabled(this.storage.getItem('soundEnabled'));
        this.events.on('soundChanged', enabled => this.audio.setEnabled(enabled));
    }

    toggleSound() {
        this.storage.setItem('soundEnabled', !this.storage.getItem('soundEnabled'));
    }
}
