import { CellState, type Cell } from '../../types/game';
import { fuzzyNumber } from '../../game/board/Board';
import { icon } from '../icon';

export function tileFor(cell: Cell, debug: boolean): string {
    if (!debug && cell.state !== CellState.Revealed) {
        if (cell.magnetMarked) return 'marked';
        return cell.state === CellState.Flagged ? 'flag' : 'hidden';
    }
    if (cell.mine) return cell.distortion ? 'distortion' : 'mine';
    if (cell.crystal) return 'crystal';
    if (cell.campReserve !== undefined) return 'campfire';
    if (cell.shield) return 'shield';
    if (cell.magnet) return 'magnet';
    if (cell.confused) return 'confused';
    if (cell.tunnel) return 'tunnel' + cell.tunnel;
    const kind = cell.mutated ? 'mutated' : cell.fuzzy ? 'fuzzy' : 'normal';
    return kind + clueValue(cell);
}

export function clueValue(cell: Cell): number {
    if (cell.mutated) return cell.adjacentSafe;
    if (cell.fuzzy && cell.adjacentMines) return fuzzyNumber(cell);
    return cell.adjacentMines;
}

export function paintTile(node: HTMLElement, tile: string) {
    if (node.dataset.clue) delete node.dataset.clue;
    const number = /^(normal|mutated|fuzzy)(\d)$/.exec(tile);
    node.className = 'tile ' + (number ? number[1] + ' n' + number[2] : tile);
    if (tile === 'shield' || tile === 'magnet' || tile === 'marked' || tile === 'crystal' || tile === 'campfire') {
        node.replaceChildren(icon(tile === 'marked' ? 'magnet' : tile));
        return;
    }
    node.textContent = number && number[2] !== '0' ? number[2] : tile === 'confused' ? '?' : '';
}

export function cellHint(cell: Cell, onTrail: boolean) {
    if (cell.state === CellState.Hidden && cell.magnetMarked) return 'Magnet Marked: a mine is pinned here and cannot be moved.';
    if (cell.state !== CellState.Revealed) return '';
    if (cell.distortion) return 'Distortion Mine: starts a countdown and confuses nearby cells.';
    if (cell.shield) return 'Shield: direct reveals grant protection from one mine hit and +15s during countdown.';
    if (cell.magnet) return 'Magnet: direct reveals grant a 3×3 scan that pins a mine.';
    if (cell.confused) return 'Confused: scrambled by a Distortion Mine. Correct moves here give +5s instead of +3s.';
    if (cell.mutated && !cell.mine) return 'Mutated: number shows safe neighbor count instead of mine count.';
    if (cell.fuzzy && cell.adjacentMines > 0) return 'Fuzzy Zone: numbers here are off by ±1. Chord at your own risk.';
    if (onTrail) return 'Trail: walk back here for free — no stamina cost.';
    return '';
}
