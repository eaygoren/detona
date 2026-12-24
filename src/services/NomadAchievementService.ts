import type { EventBus } from '../core/EventBus';
import type { NomadAchievementId } from '../types/player';

/** Only committed Nomad actions publish progress. Round counters live with the expedition. */
export class NomadAchievementService {
    constructor(events: EventBus, unlock: (id: NomadAchievementId) => void,
        increment: (key: 'totalTunnelsUsed' | 'nomadCompletions') => number) {
        events.on('nomadPickup', ({ crystals, total, campEnergy }) => {
            if (total > 0 && crystals === total) unlock('crystal_hunter');
            if (campEnergy > 0) unlock('home_sweet_home');
        });
        events.on('nomadWalk', ({ downwindSteps }) => {
            if (downwindSteps >= 5) unlock('tailwind');
        });
        events.on('tunnelUsed', ({ distinct, total }) => {
            if (total > 0 && distinct === total) unlock('underground');
            if (increment('totalTunnelsUsed') >= 25) unlock('tunnel_vision');
        });
        events.on('gameWon', ({ isNomad, preset }) => {
            if (!isNomad) return;
            unlock('first_expedition');
            if (preset === 'massive') unlock('against_all_odds');
            if (increment('nomadCompletions') >= 25) unlock('wandering_victor');
        });
        events.on('expeditionFinished', ({ result, remaining, teleports }) => {
            if (result === 'exhausted') unlock('out_of_breath');
            if (result !== 'win') return;
            if (teleports === 0) unlock('grounded');
            if (remaining === 1) unlock('on_the_edge');
        });
    }
}
