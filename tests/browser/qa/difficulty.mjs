import assert from 'node:assert/strict';
import { back, button, cols, pageFor, settle, sizes } from './common.mjs';

const desktop = [[1280,720],[1600,1200],[1920,1080],[1920,1200],[2560,1440],[2560,1080],[3840,1080]];
const portrait = [[320,568],[375,667],[393,852],[430,932],[360,780],[412,915],[744,1133],[820,1180],[1024,1366]];
const mobile = [...portrait, ...portrait.map(([w,h]) => [h,w]), [640,280]];

async function open(p, mode) {
    await button(p, 'Start Game').click();
    await button(p, mode).click();
    await p.mouse.move(1, 1);
    const page = p.locator('.difficulty-select');
    await page.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('h1').textContent(), 'Select Difficulty');
    assert.equal((await page.locator('.level-mode').textContent()).trim(), mode);
    assert.equal(await page.locator('.level-walker:visible').count(), mode === 'Nomad' ? 4 : 0);
    assert.equal(await page.locator('.small .level-particles, .large .level-birds').count(), 0);
    assert.equal(await page.locator('.medium .level-gust').count(), 3);
    for (const [i, level] of sizes.entries()) {
        const card = page.locator('.level-card.' + level);
        const n = cols(mode, level);
        assert.equal(await card.locator('.level-pips .lit').count(), i + 1);
        assert.equal(await card.locator('.level-stats svg').count(), 2);
        const values = await card.locator('.level-stats span').allTextContents();
        assert.deepEqual(values.map(v => v.trim()), [n + '×' + n, ['10','40','125',mode === 'Nomad' ? '320' : '500'][i]]);
    }
}

async function layouts(p, dir, touch) {
    for (const [width, height] of touch ? mobile : desktop) {
        await p.setViewportSize({ width, height });
        await settle(p);
        const layout = await p.locator('.difficulty-select').evaluate(page => {
            const rect = el => el.getBoundingClientRect();
            const heading = rect(page.querySelector('header'));
            const back = rect(page.querySelector('.mode-back'));
            const cards = [...page.querySelectorAll('.level-card')].map(card => {
                const r = rect(card), mid = r.left + r.width / 2;
                const [left, right] = [...card.querySelectorAll('.level-stats span')].map(rect);
                const name = card.querySelector('.level-name');
                const range = new Range();
                range.selectNodeContents(name.firstChild);
                const gap = rect(name.querySelector('svg')).left - rect(range).right;
                const [a, , b] = getComputedStyle(card.querySelector('.level-stats')).gridTemplateColumns.split(' ').map(parseFloat);
                return {
                    x: r.left, y: r.top, gap, center: Math.abs(a - b),
                    fits: r.left >= 0 && r.right <= innerWidth && heading.bottom < r.top && back.top > r.bottom &&
                        rect(card.querySelector('.level-pips')).bottom < rect(name).top && rect(name).bottom < left.top &&
                        Math.abs(left.left + right.right - 2 * mid) < 1 && left.right < mid - 2 && right.left > mid + 2,
                };
            });
            return { cards, back: back.bottom <= innerHeight && back.top >= 0, rows: new Set(cards.map(c => c.y)).size };
        });
        const label = JSON.stringify({ width, height, ...layout });
        assert(layout.back && layout.cards.every(c => c.fits && c.center < 1 && c.gap > 2), label);
        assert.equal(layout.rows, touch && height > width ? 2 : 1, label);
        if ([1920,320,393,568,852,820,1180].includes(width)) {
            await p.screenshot({ path: dir + '/difficulty-' + width + 'x' + height + '.png' });
        }
    }
}

async function motion(p) {
    const names = [
        ['level-turn','level-bird'], ['level-snow','level-gust','level-star'],
        ['level-crosswind','level-sandflow'], ['level-bolt','level-pulse-vent','level-launch','level-ballistic'],
    ];
    const animations = el => el.getAnimations({ subtree: true }).map(a => a.animationName).filter(Boolean);
    for (const [i, level] of sizes.entries()) {
        const card = p.locator('.level-card.' + level);
        await card.hover();
        const playing = await card.evaluate(animations);
        for (const name of [...names[i], 'level-fly']) assert(playing.includes(name), name);
        await p.mouse.move(0, 0);
        await settle(p);
        assert.deepEqual(await card.evaluate(animations), []);
    }
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await button(p, 'Nightmare').hover();
    await settle(p);
    assert.deepEqual(await p.locator('.difficulty').evaluate(animations), []);
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.mouse.move(1, 1);
    await button(p, 'Normal').focus();
    await p.keyboard.press('Tab');
    assert((await button(p, 'Hard').evaluate(animations)).includes('level-crosswind'));
    await p.keyboard.press('Enter');
    await p.locator('.classic .board').waitFor();
    assert.equal(await p.locator('.board .cell').count(), 625);
    await back(p);
    await button(p, 'Settings').click();
    await button(p, 'Effects: ON').click();
    await button(p, 'Back').click();
    await open(p, 'Nomad');
    for (const level of sizes) {
        const card = p.locator('.level-card.' + level);
        await card.hover();
        await settle(p);
        assert.equal(await card.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
        assert.equal(await card.locator('.level-picture svg').evaluate(el => getComputedStyle(el).transform), 'none');
    }
    await p.keyboard.press('Escape');
    await button(p, 'Classic').waitFor();
}

async function touchCard(p) {
    await p.setViewportSize({ width: 393, height: 852 });
    await settle(p);
    const card = button(p, 'Hard');
    const { x,y,width,height } = await card.boundingBox();
    const session = await p.context().newCDPSession(p);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart',
        touchPoints: [{ x: x + width / 2, y: y + height / 2 }] });
    await p.waitForFunction(() => document.querySelector('.level-card.large.active .level-span')?.getAnimations().length);
    await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await p.waitForFunction(() => !document.querySelector('.level-card.active'));
    await button(p, 'Nightmare').tap();
    await p.locator('.nomad .board').waitFor();
    assert.equal(await p.locator('.board .cell').count(), 1600);
}

export async function run(ctx) {
    for (const touch of [false, true]) {
        const p = await pageFor(ctx, touch);
        await open(p, touch ? 'Nomad' : 'Classic');
        await layouts(p, ctx.dir, touch);
        if (touch) await touchCard(p);
        else await motion(p);
        await p.close();
    }
}
