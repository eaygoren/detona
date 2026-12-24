import type { Board } from '../../game/board/Board';
import type { NomadMode, WalkPlan } from '../../game/modes/NomadMode';
import { CellState, type Position } from '../../types/game';

const portalColors = ['#49c8ff', '#ff8256', '#ce94ff', '#81ee79'];

export type MapSource = Pick<Board, 'width' | 'height' | 'cells' | 'tunnelPairs' | 'gameOver'> & {
    nomad: Pick<NomadMode, 'position' | 'exploration' | 'trail'> | null;
};

/** Coordinates below are in board cells so both maps use identical geometry. */
export function drawMap(canvas: HTMLCanvasElement, board: MapSource, plan: WalkPlan | null,
    selected: Position | null, debug: boolean) {
    const ctx = canvas.getContext('2d')!;
    const { width, height, cells } = board;
    const { position, exploration, trail } = board.nomad!;
    const eye = board.gameOver || debug ? null : position;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.fillStyle = '#090e21';
    ctx.fillRect(0, 0, width, height);
    ctx.lineCap = 'round';

    function line(a: Position, b: Position, color: string, thickness: number) {
        ctx.strokeStyle = color;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        ctx.moveTo(a.x + 0.5, a.y + 0.5);
        ctx.lineTo(b.x + 0.5, b.y + 0.5);
        ctx.stroke();
    }

    function dot(p: Position, radius: number, color: string) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x + 0.5, p.y + 0.5, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    cells.forEach((row, y) => row.forEach((cell, x) => {
        const sight = exploration.sight(x, y, eye);
        if (sight === 'unknown') return;
        const open = cell.state === CellState.Revealed;
        const seen = sight === 'memory';
        ctx.fillStyle = open ? (seen ? '#496584' : '#6485ab') : (seen ? '#1b243d' : '#303d58');
        if (cell.mutated) ctx.fillStyle = open ? '#376a59' : '#203932';
        else if (cell.fuzzy) ctx.fillStyle = open ? '#9b713c' : '#53402f';
        if (cell.state === CellState.Flagged || (open && cell.mine)) ctx.fillStyle = '#ff6075';
        ctx.fillRect(x + 0.04, y + 0.04, 0.92, 0.92);
        if ((open || debug) && cell.crystal) {
            ctx.save();
            ctx.translate(x + 0.5, y + 0.5);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = '#69fbff';
            ctx.fillRect(-0.32, -0.32, 0.64, 0.64);
            ctx.restore();
        }
        if (cell.campReserve !== undefined) {
            dot({ x, y }, 0.45, cell.campReserve > 0 ? '#ff803d' : '#915a51');
            dot({ x, y }, 0.22, '#fff79b');
        }
    }));

    if (eye) {
        const radius = exploration.radius(eye);
        ctx.fillStyle = '#92edff0e';
        ctx.strokeStyle = '#b2e9ff94';
        ctx.lineWidth = 0.08;
        ctx.fillRect(eye.x - radius, eye.y - radius, 2 * radius + 1, 2 * radius + 1);
        ctx.strokeRect(eye.x - radius, eye.y - radius, 2 * radius + 1, 2 * radius + 1);
    }
    for (const [a, b] of board.tunnelPairs) {
        const entrance = cells[a.y][a.x];
        if (entrance.state !== CellState.Revealed || cells[b.y][b.x].state !== CellState.Revealed) continue;
        const color = portalColors[entrance.tunnel - 1];
        ctx.setLineDash([0.25, 0.27]);
        line(a, b, color, 0.1);
        ctx.setLineDash([]);
        for (const end of [a, b]) {
            dot(end, 0.46, color);
            dot(end, 0.23, '#111528');
        }
    }
    if (!position) return;
    if (plan?.route) {
        const { steps, costs } = plan.route;
        steps.forEach((step, i) => {
            const color = plan.state === 'short' ? '#ff566c' : ['#60ffe4', '#ffce60', '#ff934f'][costs[i]];
            line(steps[i - 1] ?? position, step, color, 0.24);
        });
    } else {
        trail.forEach((p, i) => line(p, trail[i + 1] ?? position, '#50efdf', 0.18));
    }
    const atCamp = cells[position.y][position.x].campReserve !== undefined;
    dot(position, atCamp ? 0.69 : 0.59, atCamp ? '#ff8a3a' : '#131731');
    dot(position, 0.47, '#6dffde');
    dot(position, 0.23, '#0c5362');
    const target = selected ?? plan?.target;
    if (target) {
        ctx.strokeStyle = selected ? '#e1c2ff' : plan?.state === 'blocked' || plan?.state === 'short' ? '#ff617d' : '#fffad0';
        ctx.lineWidth = 0.16;
        ctx.strokeRect(target.x + 0.08, target.y + 0.08, 0.84, 0.84);
    }
}
