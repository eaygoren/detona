import { AchievementMeta } from "./interfaces";
import { AchievementId } from "./types";

export const ACHIEVEMENTS: Record<AchievementId, AchievementMeta> = {
    first_win: {
        id: 'first_win',
        header: "First Win",
        description: "Win your first game",
        icon: "🏆",
    },
    great_start: {
        id: 'great_start',
        header: "Great Start",
        description: "Hit a mine for the first time",
        icon: "💥",
    },
    afk: {
        id: 'afk',
        header: "AFK",
        description: "Lose a game in Distortion mode by reaching 0",
        icon: "💤",
    },
    radioactive: {
        id: 'radioactive',
        header: "Radioactive",
        description: "Reveal 10 cells in Mutation zone",
        icon: "☢️",
    },
    whats_happening: {
        id: 'whats_happening',
        header: "What's Happening?",
        description: "Hit a distortion mine for the first time",
        icon: "❓",
    },
    flag_master: {
        id: 'flag_master',
        header: "Flag Master",
        description: "Win a game without placing any incorrect flags",
        icon: "🚩",
    },
    no_flag_hero: {
        id: 'no_flag_hero',
        header: "No-Flag Hero",
        description: "Win a game without placing any flags",
        icon: "🧠",
    },
    flag_abuser: {
        id: 'flag_abuser',
        header: "Flag Abuser",
        description: "Use more flags than the number of mines in a game",
        icon: "🤡",
    },
    beginner_luck: {
        id: 'beginner_luck',
        header: "Beginner's Luck",
        description: "Win a game on the Easy difficulty for the first time",
        icon: "🍀",
    },
    counting_i_think: {
        id: 'counting_i_think',
        header: "Counting, I Think",
        description: "Win a game on the Normal difficulty for the first time",
        icon: "🔢",
    },
    detective: {
        id: 'detective',
        header: "Detective",
        description: "Win a game on the Hard difficulty for the first time",
        icon: "🕵️‍♂️",
    },
    detona_master: {
        id: 'detona_master',
        header: "Detona Master",
        description: "Win a game on the Nightmare difficulty for the first time",
        icon: "👑",
    },
    not_slow_anymore: {
        id: 'not_slow_anymore',
        header: "Not Slow Anymore",
        description: "Win a game on the Easy difficulty in under 10 seconds",
        icon: "⚡",
    },
    fast_and_furious: {
        id: 'fast_and_furious',
        header: "Fast and Furious",
        description: "Win a game on the Normal difficulty in under 1 minute",
        icon: "⏱️",
    },
    speed_demon: {
        id: 'speed_demon',
        header: "Speed Demon",
        description: "Win a game on the Hard difficulty in under 2 minutes",
        icon: "👹",
    },
    was_that_human: {
        id: 'was_that_human',
        header: "Was That.. Human?",
        description: "Win a game on the Nightmare difficulty in under 5 minutes",
        icon: "🤖",
    },
    mine_collector: {
        id: 'mine_collector',
        header: "Mine Collector",
        description: "Detonate 100 mines",
        icon: "💯",
    },
    sixth_sense: {
        id: 'sixth_sense',
        header: "Sixth Sense",
        description: "Use 25 insights",
        icon: "👁️",
    },
    magneto: {
        id: 'magneto',
        header: "Magneto",
        description: "Use 25 magnets",
        icon: "🧲",
    },
    shield_wall: {
        id: 'shield_wall',
        header: "Shield Wall",
        description: "Use 25 shields",
        icon: "🛡️",
    },
    survivor: {
        id: 'survivor',
        header: "Survivor",
        description: "Win 25 games while under distortion effect",
        icon: "🌀",
    },
    wandering_victor: {
        id: 'wandering_victor',
        header: "Wandering Victor",
        description: "Complete 25 games in Nomad mode",
        icon: "🧭",
    },
    tunnel_vision: {
        id: 'tunnel_vision',
        header: "Tunnel Vision",
        description: "Use 25 tunnels",
        icon: "🕳️",
    },
    prodigy: {
        id: 'prodigy',
        header: "Prodigy",
        description: "Unlock all achievements",
        icon: "🎖️",
    },
};