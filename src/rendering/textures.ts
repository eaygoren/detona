import { Application, Container, Graphics, Text, Texture, Sprite } from 'pixi.js';
import { GAP, NUMBER_COLORS, MUTATED_NUMBER_COLORS, TUNNEL_COLORS, CellState } from '../shared';
import type { Cell } from '../shared';
import { defaultTextStyle } from '../shared/constants';

export class TextureManager {
    public static generateTextures(app: Application, cellSize: number): Map<string, Texture> {
        const textures = new Map<string, Texture>();
        const inner = cellSize - GAP;
        const r = Math.max(1, Math.floor(cellSize / 8));

        // Hidden cell
        {
            const g = new Graphics();
            g.roundRect(0, 0, inner, inner, r).fill("#4a5568");
            g.rect(0, 0, inner, 2).fill({ color: "#718096", alpha: 0.4 });
            g.rect(0, 0, 2, inner).fill({ color: "#718096", alpha: 0.4 });
            textures.set('hidden', app.renderer.generateTexture(g));
            g.destroy();
        }

        // Revealed empty
        {
            const g = new Graphics();
            g.roundRect(0, 0, inner, inner, r).fill("#2d3748");
            textures.set('revealed', app.renderer.generateTexture(g));
            g.destroy();
        }

        // Flag
        {
            const g = new Graphics();
            g.roundRect(0, 0, inner, inner, r).fill("#4a5568");
            const poleX = inner * 0.4;
            g.moveTo(poleX, inner * 0.2).lineTo(poleX, inner * 0.8).stroke({ width: 2, color: "#cccccc" });
            g.poly([poleX, inner * 0.2, poleX + inner * 0.35, inner * 0.35, poleX, inner * 0.5]).fill("#e53e3e");
            textures.set('flag', app.renderer.generateTexture(g));
            g.destroy();
        }

        // Mine
        {
            const g = new Graphics();
            g.roundRect(0, 0, inner, inner, r).fill("#742a2a");
            g.circle(inner / 2, inner / 2, inner * 0.3).fill("#1a1a2e");
            g.circle(inner * 0.4, inner * 0.4, inner * 0.08).fill("#999999");
            textures.set('mine', app.renderer.generateTexture(g));
            g.destroy();
        }

        // Number cells 1-8
        for (let n = 1; n <= 8; n++) {
            const container = new Container();
            const bg = new Graphics();
            bg.roundRect(0, 0, inner, inner, r).fill("#2d3748");
            container.addChild(bg);

            const textStyle = defaultTextStyle.clone();
            textStyle.fontSize = Math.max(8, Math.floor(inner * 0.7));
            textStyle.fill = NUMBER_COLORS[n];
            const text = new Text({
                text: String(n),
                style: textStyle,
            });
            text.anchor.set(0.5);
            text.position.set(inner / 2, inner / 2);
            container.addChild(text);

            textures.set(`num${n}`, app.renderer.generateTexture(container));
            container.destroy({ children: true });
        }

        // Mutated number cells 1-8 (green-toned, dark green bg)
        for (let n = 1; n <= 8; n++) {
            const container = new Container();
            const bg = new Graphics();
            bg.roundRect(0, 0, inner, inner, r).fill("#1a3320");
            container.addChild(bg);

            const textStyle = defaultTextStyle.clone();
            textStyle.fontSize = Math.max(8, Math.floor(inner * 0.7));
            textStyle.fill = MUTATED_NUMBER_COLORS[n];
            const text = new Text({
                text: String(n),
                style: textStyle,
            });
            text.anchor.set(0.5);
            text.position.set(inner / 2, inner / 2);
            container.addChild(text);

            textures.set(`mutNum${n}`, app.renderer.generateTexture(container));
            container.destroy({ children: true });
        }

        // Mutated empty (0 safe neighbors — shouldn't happen often but just in case)
        {
            const g = new Graphics();
            g.roundRect(0, 0, inner, inner, r).fill("#1a3320");
            textures.set('mutRevealed', app.renderer.generateTexture(g));
            g.destroy();
        }

        // Confused cell ("?")
        {
            const container = new Container();
            const bg = new Graphics();
            bg.roundRect(0, 0, inner, inner, r).fill("#3d2e5c");
            container.addChild(bg);

            const textStyle = defaultTextStyle.clone();
            textStyle.fontSize = Math.max(8, Math.floor(inner * 0.7));
            textStyle.fill = "#d6bcfa";
            const text = new Text({
                text: '?',
                style: textStyle,
            });
            text.anchor.set(0.5);
            text.position.set(inner / 2, inner / 2);
            container.addChild(text);

            textures.set('confused', app.renderer.generateTexture(container));
            container.destroy({ children: true });
        }

        // Distortion mine
        {
            const g = new Graphics();
            g.roundRect(0, 0, inner, inner, r).fill("#553c7a");
            g.circle(inner / 2, inner / 2, inner * 0.3).fill("#2d1f4e");
            g.circle(inner * 0.4, inner * 0.4, inner * 0.08).fill("#d6bcfa");
            textures.set('distortionMine', app.renderer.generateTexture(g));
            g.destroy();
        }

        // Tunnel portals (2 colors for 2 pairs)
        TUNNEL_COLORS.forEach((color, i) => {
            const container = new Container();
            const bg = new Graphics();
            bg.roundRect(0, 0, inner, inner, r).fill("#2d3748");
            container.addChild(bg);
            const ring = new Graphics();
            ring.circle(inner / 2, inner / 2, inner * 0.35).stroke({ width: 3, color, alpha: 0.9 });
            ring.circle(inner / 2, inner / 2, inner * 0.15).fill({ color, alpha: 0.5 });
            container.addChild(ring);
            textures.set(`tunnel${i + 1}`, app.renderer.generateTexture(container));
            container.destroy({ children: true });
        });

        // Fuzzy number cells (amber-tinted background)
        for (let n = 1; n <= 8; n++) {
            const container = new Container();
            const bg = new Graphics();
            bg.roundRect(0, 0, inner, inner, r).fill("#3d2e1a");
            container.addChild(bg);

            const textStyle = defaultTextStyle.clone();
            textStyle.fontSize = Math.max(8, Math.floor(inner * 0.7));
            textStyle.fill = NUMBER_COLORS[n];
            const text = new Text({
                text: String(n),
                style: textStyle,
            });
            text.anchor.set(0.5);
            text.position.set(inner / 2, inner / 2);
            container.addChild(text);

            textures.set(`fuzzyNum${n}`, app.renderer.generateTexture(container));
            container.destroy({ children: true });
        }

        // Fuzzy revealed empty (amber-tinted)
        {
            const g = new Graphics();
            g.roundRect(0, 0, inner, inner, r).fill("#3d2e1a");
            textures.set('fuzzyRevealed', app.renderer.generateTexture(g));
            g.destroy();
        }

        // Shield pickup
        textures.set('shield', TextureManager.createEmojiTile(app, inner, r, '🛡️', "#1a3a5c", "#63b3ed", 0.6));

        // Magnet pickup
        textures.set('magnet', TextureManager.createEmojiTile(app, inner, r, '🧲', "#747854", "#f6ad55", 0.6));

        // Magnet-marked mine
        {
            const container = new Container();
            const bg = new Graphics();
            bg.roundRect(0, 0, inner, inner, r).fill("#4a5568");
            bg.roundRect(1, 1, inner - 2, inner - 2, r).stroke({ width: 1, color: "#f6ad55", alpha: 0.8 });
            container.addChild(bg);

            const textStyle = defaultTextStyle.clone();
            textStyle.fontSize = Math.max(6, Math.floor(inner * 0.5));
            textStyle.fill = "#f6ad55";
            const text = new Text({
                text: '🧲',
                style: textStyle,
            });
            text.anchor.set(0.5);
            text.position.set(inner / 2, inner / 2);
            container.addChild(text);

            textures.set('magnetMarked', app.renderer.generateTexture(container));
            container.destroy({ children: true });
        }

        return textures;
    }

    private static createEmojiTile(
        app: Application, inner: number, r: number,
        emoji: string, bgColor: string, fillColor: string, sizeFactor: number,
    ): Texture {
        const container = new Container();
        const bg = new Graphics();
        bg.roundRect(0, 0, inner, inner, r).fill(bgColor);
        container.addChild(bg);

        const textStyle = defaultTextStyle.clone();
        textStyle.fontSize = Math.max(6, Math.floor(inner * sizeFactor));
        textStyle.fill = fillColor;
        const text = new Text({
            text: emoji,
            style: textStyle,
        });
        text.anchor.set(0.5);
        text.position.set(inner / 2, inner / 2);
        container.addChild(text);

        const texture = app.renderer.generateTexture(container);
        container.destroy({ children: true });
        return texture;
    }

    public static createNoiseTexture(w: number, h: number): Texture {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;

        const grid = 16;
        const rand = Array.from({ length: (grid + 1) * (grid + 1) }, () => Math.random());
        const g = (gx: number, gy: number) => rand[gy * (grid + 1) + gx];
        const smoothstep = (t: number) => t * t * (3 - 2 * t);

        const noise = (px: number, py: number) => {
            const sx = (px / w) * grid;
            const sy = (py / h) * grid;
            const x0 = Math.floor(sx);
            const y0 = Math.floor(sy);
            const x1 = x0 + 1;
            const y1 = y0 + 1;
            const fx = smoothstep(sx - x0);
            const fy = smoothstep(sy - y0);
            const top = g(x0, y0) * (1 - fx) + g(x1, y0) * fx;
            const bot = g(x0, y1) * (1 - fx) + g(x1, y1) * fx;
            return top * (1 - fy) + bot * fy;
        };

        const imageData = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const v1 = noise(x, y);
                const v2 = noise(x * 2 % w, y * 2 % h);
                const v = (v1 * 0.65 + v2 * 0.35) * 500;
                const i = (y * w + x) * 4;
                imageData.data[i] = v;
                imageData.data[i + 1] = v;
                imageData.data[i + 2] = v;
                imageData.data[i + 3] = 500;
            }
        }
        ctx.putImageData(imageData, 0, 0);
        return Texture.from(canvas);
    }

    public static createEmojiCursor(emoji: string, size: number): string {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d')!;
        ctx.font = `${size - 4}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emoji, size / 2, size / 2);
        return `url(${canvas.toDataURL()}) ${size / 2} ${size / 2}, crosshair`;
    }

    public static createGridSprites(
        rows: number, cols: number, cellSize: number,
        gridContainer: Container, textures: Map<string, Texture>,
    ): Sprite[][] {
        const sprites: Sprite[][] = [];
        for (let y = 0; y < rows; y++) {
            sprites[y] = [];
            for (let x = 0; x < cols; x++) {
                const sprite = new Sprite(textures.get('hidden')!);
                sprite.position.set(x * cellSize, y * cellSize);
                gridContainer.addChild(sprite);
                sprites[y][x] = sprite;
            }
        }
        return sprites;
    }

    public static updateGridSprites(
        rows: number, cols: number, devMode: boolean,
        cells: Cell[][],
        sprites: Sprite[][], textures: Map<string, Texture>,
    ) {
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const cell = cells[y][x];
                const sprite = sprites[y][x];

                const showContent = devMode || cell.state === CellState.Revealed;

                if (!showContent && cell.magnetMarked) {
                    sprite.texture = textures.get('magnetMarked')!;
                } else if (!showContent && cell.state === CellState.Flagged) {
                    sprite.texture = textures.get('flag')!;
                } else if (!showContent) {
                    sprite.texture = textures.get('hidden')!;
                } else if (cell.mine && cell.distortion) {
                    sprite.texture = textures.get('distortionMine')!;
                } else if (cell.mine) {
                    sprite.texture = textures.get('mine')!;
                } else if (cell.shield) {
                    sprite.texture = textures.get('shield')!;
                } else if (cell.magnet) {
                    sprite.texture = textures.get('magnet')!;
                } else if (cell.confused) {
                    sprite.texture = textures.get('confused')!;
                } else if (cell.tunnel > 0) {
                    sprite.texture = textures.get(`tunnel${cell.tunnel}`)!;
                } else if (cell.mutated && cell.adjacentSafe > 0) {
                    sprite.texture = textures.get(`mutNum${cell.adjacentSafe}`)!;
                } else if (cell.mutated) {
                    sprite.texture = textures.get('mutRevealed')!;
                } else if (cell.fuzzy && cell.adjacentMines > 0) {
                    const displayNum = Math.max(1, Math.min(8, cell.adjacentMines + cell.fuzzyOffset));
                    sprite.texture = textures.get(`fuzzyNum${displayNum}`)!;
                } else if (cell.fuzzy && cell.adjacentMines === 0) {
                    sprite.texture = textures.get('fuzzyRevealed')!;
                } else if (cell.adjacentMines > 0) {
                    sprite.texture = textures.get(`num${cell.adjacentMines}`)!;
                } else {
                    sprite.texture = textures.get('revealed')!;
                }
            }
        }
    }
}
