import assert from 'node:assert/strict';
import { button, pageFor, settle } from './common.mjs';

async function open(p) {
    await button(p, 'Start Game').click();
    await p.mouse.move(1, 1);
    await button(p, 'Classic').waitFor();
    await p.locator('.mode-select').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    await p.evaluate(() => document.fonts.ready);
}

async function layout(p, dir, width, height, mobile) {
    await p.setViewportSize({ width, height });
    await settle(p);
    const [heading, classic, nomad, back] = await p.locator('.mode-select h1, .mode-select button')
        .evaluateAll(nodes => nodes.map(el => {
            const { top, bottom, left, right } = el.getBoundingClientRect();
            const label = el.querySelector('.mode-label')?.getBoundingClientRect();
            const desc = el.querySelector('.mode-description')?.getBoundingClientRect();
            return { top, bottom, left, right, fits: !label || (label.bottom < desc.top && desc.bottom < bottom - 4) };
        }));
    for (const item of [heading, classic, nomad, back]) {
        assert(item.fits && item.top >= 0 && item.left >= -1 && item.bottom <= height && item.right <= width + 1,
            JSON.stringify({ width, height, item }));
    }
    assert(heading.bottom < classic.top && nomad.bottom < back.top);
    assert(mobile && height >= width ? classic.bottom < nomad.top : classic.right < nomad.left);
    assert(await p.evaluate(() => {
        const core = document.querySelector('#mode-classic-core').getBoundingClientRect();
        const art = document.querySelector('.mode-classic .mode-picture').getBoundingClientRect();
        return core.top > art.top && core.right < art.right;
    }));
    await p.screenshot({ path: dir + '/modes-' + width + 'x' + height + '.png' });
}

async function idle(p) {
    await p.waitForFunction(() => ['#mode-classic-sparks', '#mode-nomad-snow-near'].every(id =>
        document.querySelector(id)?.getAttribute('opacity') === '0') &&
        [...document.querySelectorAll('.mode-picture > svg')].every(el => getComputedStyle(el).transform === 'none'));
}

async function checkBoard(card) {
    const { axis, tiles, digits } = await card.evaluate(el => {
        const field = el.querySelector('#mode-classic-board');
        const frame = field.ownerSVGElement.getBoundingClientRect();
        const box = node => {
            const r = node.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
        };
        return {
            axis: frame.left + frame.width / 2,
            tiles: Array.from(field.querySelectorAll(':scope > g:not([opacity="0"]) > path:first-child'), box),
            digits: Array.from(field.querySelectorAll(':scope > g:not([opacity="0"]) use'), box),
        };
    });
    const near = (a,b) => Math.abs(a - b) < .1;
    const mirrored = (a,b) => near(a.x + b.x, 2 * axis) && near(a.y, b.y) && near(a.w, b.w) && near(a.h, b.h);
    assert(tiles.length > 0 && tiles.every(a => tiles.some(b => mirrored(a,b))));
    // The single number in the back row sits opposite the flag.
    assert(digits.length >= 4);
    for (const a of digits) {
        const row = digits.filter(b => near(a.y, b.y));
        if (row.length > 1) assert(row.some(b => mirrored(a,b)));
    }
}

async function desktop(ctx) {
    const p = await pageFor(ctx);
    await open(p);
    for (const [w,h] of [[1920,1080],[1600,1200],[2560,1080],[1280,720]]) await layout(p,ctx.dir,w,h,false);
    const classic = button(p, 'Classic'), nomad = button(p, 'Nomad');
    const revealed = classic.locator('#mode-classic-board > g[opacity="1"] use');
    assert.equal(await revealed.count(), 0);
    await checkBoard(classic);
    await classic.hover();
    await p.waitForFunction(() => document.querySelector('#mode-classic-pin').getAttribute('opacity') === '0');
    assert.equal(await revealed.count(), 5);
    assert.equal(await classic.locator('#mode-classic-sparks').getAttribute('opacity'), '1');
    assert.notEqual(await classic.locator('.mode-picture svg').evaluate(el => getComputedStyle(el).transform), 'none');
    await p.waitForFunction(() => +document.querySelector('#mode-classic-pinring').getAttribute('opacity') > 0);
    await checkBoard(classic);
    const cape = nomad.locator('#mode-nomad-cape path').first();
    const rest = await cape.getAttribute('d');
    await nomad.hover();
    await p.waitForFunction(() => document.querySelector('#mode-nomad-eyes').getBoundingClientRect().height < 5);
    assert.notEqual(await cape.getAttribute('d'), rest);
    assert.equal(await nomad.locator('#mode-nomad-snow-near').getAttribute('opacity'), '1');
    assert.equal(await classic.locator('#mode-classic-sparks').getAttribute('opacity'), '0');
    assert.equal(await revealed.count(), 0);
    const star = nomad.locator('#mode-nomad-twinkles g g').first();
    const initial = await star.getAttribute('opacity');
    await p.waitForFunction(value => document.querySelector('#mode-nomad-twinkles g g').getAttribute('opacity') !== value, initial);
    await p.mouse.move(1, 1);
    await idle(p);
    assert.equal(await cape.getAttribute('d'), rest);

    await classic.focus();
    await p.keyboard.press('Tab');
    await p.waitForSelector('#mode-nomad-snow-near[opacity="1"]');
    await p.keyboard.press('Enter');
    await p.locator('.difficulty').waitFor();
    await p.keyboard.press('Escape');
    await classic.waitFor();
    await p.mouse.move(1, 1);
    await idle(p);
    assert.equal(await p.locator('.mode-select').count(), 1);

    await p.emulateMedia({ reducedMotion: 'reduce' });
    await classic.hover();
    await settle(p);
    await idle(p);
    await button(p, 'Back').click();
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await button(p, 'Settings').click();
    await button(p, 'Effects: ON').click();
    await button(p, 'Back').click();
    await open(p);
    for (const b of [classic, nomad]) {
        await b.hover();
        await settle(p);
        await idle(p);
    }
    await p.close();
}

async function mobile(ctx) {
    const p = await pageFor(ctx, true);
    await open(p);
    for (const [w,h] of [[320,568],[375,667],[393,852],[744,1133],[820,1180],[800,1280]]) {
        await layout(p,ctx.dir,w,h,true);
        await layout(p,ctx.dir,h,w,true);
    }
    const touch = await p.context().newCDPSession(p);
    const { x,y,width,height } = await button(p,'Nomad').boundingBox();
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart',
        touchPoints: [{ x:x+width/2, y:y+height/2 }] });
    await p.waitForSelector('#mode-nomad-snow-near[opacity="1"]');
    await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await idle(p);
    for (const mode of ['Classic', 'Nomad']) {
        await button(p,mode).tap();
        await p.locator('.difficulty').waitFor();
        assert.equal((await p.locator('.difficulty-select .level-mode').textContent()).trim(), mode);
        // The departing card screen keeps its own inert Back button during the crossfade.
        await button(p.locator('.difficulty-select:not([inert])'), 'Back').tap();
    }
    await button(p,'Classic').waitFor();
    await p.close();
}

export async function run(ctx) {
    await desktop(ctx);
    await mobile(ctx);
}
