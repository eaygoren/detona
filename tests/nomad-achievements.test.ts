import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, NOMAD_ACHIEVEMENTS } from '../src/config/achievements';
import { NOMAD_PRESETS, PRESETS } from '../src/config/presets';
import { EventBus } from '../src/core/EventBus';
import { GameEngine } from '../src/game/GameEngine';
import { AchievementService } from '../src/services/AchievementService';
import { StorageService } from '../src/services/StorageService';
import { CellState, type GameConfig } from '../src/types/game';
import type { AchievementId } from '../src/types/player';

const at = (x: number, y = 0) => ({ x, y });

function setup() {
    const events = new EventBus();
    const storage = new StorageService(events);
    const achievements = new AchievementService(events, storage);
    const earned: AchievementId[] = [];
    events.on('achievementUnlocked', item => earned.push(item.id));

    function round(config: GameConfig = NOMAD_PRESETS.small) {
        const game = new GameEngine({ ...config, mines: 1 }, events, () => .3);
        const { board } = game;
        const mode = board.nomad!;
        board.status = 'playing';
        board.cells[1][1].mine = true;
        board.calculateNumbers();
        const row = board.cells[0];
        for (const cell of row) cell.state = CellState.Revealed;
        if (mode) mode.position = at(0);
        function win() {
            for (const cell of board.cells.flat()) if (!cell.mine) cell.state = CellState.Revealed;
            const target = at(0, 1);
            board.cells[1][0].state = CellState.Hidden;
            expect(game.act('open', target)?.result).toBe('win');
        }
        return { game, mode, row, win, walk: (x: number) => game.act('open', at(x)) };
    }
    return { round, storage, achievements, earned };
}

describe('Nomad achievements', () => {
    it('keeps the general awards available and isolates even a Nightmare Classic win', () => {
        const { round, earned, storage } = setup();
        round(PRESETS.massive).win();
        expect(earned).toEqual(['first_win', 'detona_master', 'was_that_human', 'no_flag_hero']);
        expect(storage.getItem('stats').nomadCompletions).toBe(0);
        expect(Object.keys(NOMAD_ACHIEVEMENTS)).toHaveLength(11);
        expect(Object.keys(ACHIEVEMENTS)).toHaveLength(33);
    });

    it('awards only new win conditions, including exactly one stamina and zero teleports', () => {
        const { round, storage, earned } = setup();
        const first = round();
        first.game.act('teleport', at(1));
        first.win();
        expect(earned.filter(id => id in NOMAD_ACHIEVEMENTS)).toEqual(['first_expedition']);
        const last = round(NOMAD_PRESETS.massive);
        last.mode.stamina = 1;
        last.win();
        expect(earned.filter(id => id in NOMAD_ACHIEVEMENTS)).toEqual([
            'first_expedition', 'against_all_odds', 'grounded', 'on_the_edge',
        ]);
        expect(storage.getItem('stats').nomadCompletions).toBe(2);
    });

    it('requires actual pickups and positive camp recovery, including at capacity', () => {
        const { round, earned } = setup();
        const { game, mode, row, walk } = round();
        game.act('camp', at(0));
        row[1].crystal = row[2].crystal = true;
        mode.stamina = mode.capacity;
        mode.planWalk(at(2));
        game.act('teleport', at(1));
        game.act('teleport', at(0));
        expect(earned).toEqual([]);
        walk(2);
        expect(earned).toEqual(['crystal_hunter']);
        mode.stamina--;
        walk(0);
        expect(earned).toEqual(['crystal_hunter', 'home_sweet_home']);
    });

    it('excludes retracing and separate walks from Tailwind', () => {
        const { round, earned } = setup();
        const { mode, walk } = round(NOMAD_PRESETS.medium);
        mode.wind.advance();
        expect(mode.wind.direction).toBe('East');
        walk(3);
        walk(6);
        walk(3);
        mode.planWalk(at(9));
        expect(earned).toEqual([]);
        walk(8);
        expect(earned).toEqual(['tailwind']);
    });

    it('counts different tunnel pairs once per round and every trip for Tunnel Vision', () => {
        const { round, earned, storage } = setup();
        storage.getItem('stats').totalTunnelsUsed = 23;
        for (const start of [1, 4]) {
            const { row, game, walk } = round();
            row[1].tunnel = row[2].tunnel = 1;
            row[4].tunnel = row[5].tunnel = 2;
            game.board.tunnelPairs.push([at(1), at(2)], [at(4), at(5)]);
            walk(start);
            walk(start + 1);
            expect(earned).toEqual(['tunnel_vision']);
            if (start === 4) walk(1);
        }
        expect(earned).toEqual(['tunnel_vision', 'underground']);
        expect(storage.getItem('stats').totalTunnelsUsed).toBe(28);
    });

    it('distinguishes mine losses, insufficient stamina, exhaustion and the 25th win', () => {
        const { round, earned, storage } = setup();
        storage.getItem('stats').nomadCompletions = 24;
        round().game.act('open', at(1, 1));
        const { walk, mode } = round();
        mode.stamina = 1;
        expect(walk(2)?.result).toBe('noStamina');
        expect(earned).toEqual(['great_start']);
        walk(1);
        expect(earned).toEqual(['great_start', 'out_of_breath']);
        round().win();
        expect(earned).toContain('wandering_victor');
    });
});
