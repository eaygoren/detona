export type DeviceType = 'mobile' | 'tablet' | 'desktop';

export type PresetName = 'small' | 'medium' | 'large' | 'massive';

export enum CellState {
    Hidden,
    Revealed,
    Flagged,
}

export type ResultType =
    | 'mine'
    | 'distortion'
    | 'safe'
    | 'win'
    | 'already'
    | 'shield'
    | 'shielded'
    | 'magnet'
    | 'magnetPulse'
    | 'insightSafe'
    | 'insightMine'
    | 'nomadMove'
    | 'nomadTeleport'
    | 'nomadTunnel'
    | 'noStamina'
    | 'tooFar';

export type AchievementId =
    | 'first_win' // first win
    | 'great_start' // first time hitting a mine
    | 'afk' // lose a game in Distortion mode by reaching 0
    | 'whats_happening' // first time hitting a distortion mine
    | 'radioactive' // reveal 10 cells in Mutation zone
    | 'flag_master' // win a game without placing any incorrect flags
    | 'no_flag_hero' // win a game without placing any flags
    | 'flag_abuser' // use more flags than the number of mines in a game
    | 'beginner_luck' // win a game on the Easy (9×9) difficulty for the first time
    | 'counting_i_think' // win a game on the Normal (16×16) difficulty for the first time
    | 'detective' // win a game on the Hard (30×16) difficulty for the first time
    | 'detona_master' // win a game on the Nightmare (50×50) difficulty for the first time
    | 'not_slow_anymore' // win a game on the Easy (9×9) difficulty in under 10 seconds
    | 'fast_and_furious' // win a game on the Normal (16×16) difficulty in under 1 minute
    | 'speed_demon' // win a game on the Hard (30×16) difficulty in under 2 minutes
    | 'was_that_human' // win a game on the Nightmare (50×50) difficulty in under 5 minutes
    | 'mine_collector' // detonate 100 mines
    | 'sixth_sense' // use 25 insights
    | 'magneto' // use 25 magnets
    | 'shield_wall' // use 25 shields
    | 'survivor' // win 25 games while under distortion effect
    | 'wandering_victor' // complete 25 games in Nomad mode
    | 'tunnel_vision' // use 25 tunnels
    | 'prodigy' // unlock all achievements
    ;