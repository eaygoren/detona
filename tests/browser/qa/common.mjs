import assert from 'node:assert/strict';

export const button = (p, name) => p.getByRole('button', { name, exact: true });
export const sizes = ['small','medium','large','massive'];
export const cols = (mode, level) => [9, 16, 25, mode === 'Nomad' ? 40 : 50][sizes.indexOf(level)];
export const cell = (p, i) => p.locator('.board .cell').nth(i);
export const settle = p => p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
export const ready = p => p.waitForFunction(() => window.qaRound && !qaRound.busy);

export async function menu(page, url, errors) {
    page.setDefaultTimeout(9000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', response => {
        if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    });
    await page.goto(url);
    await page.locator('.splash img').evaluate(el => el.getAnimations().forEach(a => a.finish()));
    await button(page, 'Start Game').waitFor();
    await page.evaluate(() => {
        let seed = 99;
        window.reseed = n => { seed = n; };
        Math.random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
    });
}

export async function pageFor(ctx, touch = false, reduce = false, size = touch ? [390,844] : [1920,1080]) {
    const [width, height] = size;
    const page = await ctx.browser.newPage({ viewport: { width, height }, hasTouch: touch,
        reducedMotion: reduce ? 'reduce' : 'no-preference' });
    await menu(page, ctx.url, ctx.result.errors);
    return page;
}

export async function start(p, mode, level) {
    await button(p, 'Start Game').click();
    await button(p, mode).click();
    await p.locator('.difficulty button.' + level).click();
    await p.locator('.game-screen.' + mode.toLowerCase() + ' .board').waitFor();
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.locator('.board .cell').count(), cols(mode,level)**2);
}

export async function first(p, seed = 99) {
    const i = await p.evaluate(seed => {
        reseed(seed);
        const n = qaRound.engine.board.width;
        return Math.floor(n/2) * (n+1);
    }, seed);
    const c = cell(p,i);
    if (await p.evaluate(() => matchMedia('(pointer: coarse)').matches)) await c.tap();
    else await c.click();
    await p.waitForFunction(() => qaRound.engine.board.status === 'playing');
    await c.locator('.tile:not(.hidden)').waitFor();
    return i;
}

export async function back(p) {
    await p.locator('.hud .back').click();
    await button(p,'Start Game').waitFor();
    assert.equal(await p.locator('.board').count(), 0);
}

// A repeatable, straight, revealed corridor with hidden neighbors. No writes to player data.
export function corridor({ x = 5, y = 8, stamina = 25, wind = 'North' } = {}) {
    const { engine, camera } = qaRound;
    const b = engine.board, m = b.nomad;
    b.tunnelPairs.length = 0;
    for (const [j, row] of b.cells.entries()) for (const c of row) {
        Object.assign(c, { state: j === y ? 1 : 0, mine:false, distortion:false, shield:false, magnet:false,
            fuzzy:false, mutated:false, confused:false, crystal:undefined, campReserve:undefined,
            adjacentMines:0, adjacentSafe:0, magnetMarked:false, tunnel:0 });
    }
    m.position = {x,y};
    m.trail = [];
    m.stamina = stamina;
    m.wind.current = wind;
    m.wind.remaining = m.wind.interval;
    camera.focus(m.position,'snap');
    qaRound.render();
}
