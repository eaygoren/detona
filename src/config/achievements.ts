import type { AchievementMeta, AchievementId, NomadAchievementId } from '../types/player';

export const NOMAD_ACHIEVEMENTS: Record<NomadAchievementId, AchievementMeta> = {
    first_expedition: {
        id: 'first_expedition',
        header: "First Expedition",
        description: "Win your first Nomad game",
        icon: "first-expedition",
    },
    crystal_hunter: {
        id: 'crystal_hunter',
        header: "Crystal Hunter",
        description: "Collect every crystal in one expedition",
        icon: "crystal-hunter",
    },
    home_sweet_home: {
        id: 'home_sweet_home',
        header: "Home Sweet Home",
        description: "Return to your camp and recover stamina",
        icon: "home-sweet-home",
    },
    out_of_breath: {
        id: 'out_of_breath',
        header: "Out of Breath",
        description: "Run out of stamina for the first time",
        icon: "out-of-breath",
    },
    grounded: {
        id: 'grounded',
        header: "Grounded",
        description: "Win without using Teleport",
        icon: "grounded",
    },
    tailwind: {
        id: 'tailwind',
        header: "Tailwind",
        description: "Take 5 free downwind steps in one walk",
        icon: "tailwind",
    },
    underground: {
        id: 'underground',
        header: "Underground",
        description: "Use every tunnel pair in one expedition",
        icon: "underground",
    },
    on_the_edge: {
        id: 'on_the_edge',
        header: "On the Edge",
        description: "Win with exactly 1 stamina left",
        icon: "on-the-edge",
    },
    against_all_odds: {
        id: 'against_all_odds',
        header: "Against All Odds",
        description: "Win a Nomad game on Nightmare",
        icon: "against-all-odds",
    },
    wandering_victor: {
        id: 'wandering_victor',
        header: "Wandering Victor",
        description: "Win 25 games in Nomad mode",
        icon: "compass",
    },
    tunnel_vision: {
        id: 'tunnel_vision',
        header: "Tunnel Vision",
        description: "Use 25 tunnels",
        icon: "hole",
    },
};

export const ACHIEVEMENTS: Record<AchievementId, AchievementMeta> = {
    first_win: {
        id: 'first_win',
        header: "First Win",
        description: "Win your first game",
        icon: "trophy",
    },
    great_start: {
        id: 'great_start',
        header: "Great Start",
        description: "Hit a mine for the first time",
        icon: "explosion",
    },
    afk: {
        id: 'afk',
        header: "AFK",
        description: "Lose a game in Distortion mode by reaching 0",
        icon: "sleep",
    },
    radioactive: {
        id: 'radioactive',
        header: "Radioactive",
        description: "Reveal 10 cells in Mutation zone",
        icon: "radiation",
    },
    whats_happening: {
        id: 'whats_happening',
        header: "What's Happening?",
        description: "Hit a distortion mine for the first time",
        icon: "question",
    },
    flag_master: {
        id: 'flag_master',
        header: "Flag Master",
        description: "Win a game without placing any incorrect flags",
        icon: "flag",
    },
    no_flag_hero: {
        id: 'no_flag_hero',
        header: "No-Flag Hero",
        description: "Win a game without placing any flags",
        icon: "brain",
    },
    flag_abuser: {
        id: 'flag_abuser',
        header: "Flag Abuser",
        description: "Use more flags than the number of mines in a game",
        icon: "clown",
    },
    beginner_luck: {
        id: 'beginner_luck',
        header: "Beginner's Luck",
        description: "Win a game on the Easy difficulty for the first time",
        icon: "clover",
    },
    counting_i_think: {
        id: 'counting_i_think',
        header: "Counting, I Think",
        description: "Win a game on the Normal difficulty for the first time",
        icon: "numbers",
    },
    detective: {
        id: 'detective',
        header: "Detective",
        description: "Win a game on the Hard difficulty for the first time",
        icon: "detective",
    },
    detona_master: {
        id: 'detona_master',
        header: "Detona Master",
        description: "Win a game on the Nightmare difficulty for the first time",
        icon: "crown",
    },
    not_slow_anymore: {
        id: 'not_slow_anymore',
        header: "Not Slow Anymore",
        description: "Win a game on the Easy difficulty in under 10 seconds",
        icon: "lightning",
    },
    fast_and_furious: {
        id: 'fast_and_furious',
        header: "Fast and Furious",
        description: "Win a game on the Normal difficulty in under 1 minute",
        icon: "stopwatch",
    },
    speed_demon: {
        id: 'speed_demon',
        header: "Speed Demon",
        description: "Win a game on the Hard difficulty in under 2 minutes",
        icon: "ogre",
    },
    was_that_human: {
        id: 'was_that_human',
        header: "Was That.. Human?",
        description: "Win a game on the Nightmare difficulty in under 5 minutes",
        icon: "robot",
    },
    mine_collector: {
        id: 'mine_collector',
        header: "Mine Collector",
        description: "Detonate 100 mines",
        icon: "hundred",
    },
    sixth_sense: {
        id: 'sixth_sense',
        header: "Sixth Sense",
        description: "Use 25 insights",
        icon: "eye",
    },
    magneto: {
        id: 'magneto',
        header: "Magneto",
        description: "Use 25 magnets",
        icon: "magnet",
    },
    shield_wall: {
        id: 'shield_wall',
        header: "Shield Wall",
        description: "Use 25 shields",
        icon: "shield",
    },
    survivor: {
        id: 'survivor',
        header: "Survivor",
        description: "Win 25 games while under distortion effect",
        icon: "vortex",
    },
    ...NOMAD_ACHIEVEMENTS,
    prodigy: {
        id: 'prodigy',
        header: "Prodigy",
        description: "Unlock all achievements",
        icon: "medal",
    },
};

export function qualifiesForProdigy(earned: Partial<Record<AchievementId, number>>) {
    return Object.values(ACHIEVEMENTS).every(({ id }) => id === 'prodigy' || earned[id] !== undefined);
}
