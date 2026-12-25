import assert from 'node:assert/strict';
import { back, button, corridor, first, pageFor, settle, start } from './common.mjs';
import { specialCells } from './mechanics.mjs';

async function still(p) {
    await settle(p);
    assert.deepEqual(await p.evaluate(() => document.getAnimations().map(a => a.animationName || 'WAAPI')), []);
    assert.equal(await p.locator('.mine-popup, .insight-eye, .distorted, .supply-fx, .energy-flight, .wind-streak, .stamina-delta').count(), 0);
}

async function menuLayout(p, dir, name) {
    await settle(p);
    const route = p.locator('.menu-route');
    assert.equal(await route.count(), 1);
    assert.deepEqual(await route.boundingBox(), { x: 0, y: 0, ...p.viewportSize() });
    const controls = await p.locator('#screen button:not([inert] *), .main-logo, .version').evaluateAll(nodes =>
        nodes.map(el => {
            const { left, right, top, bottom } = el.getBoundingClientRect();
            return { left, right, top, bottom, label: el.textContent || el.alt };
        }));
    const { width, height } = p.viewportSize();
    if (await p.locator('.main-menu:not([inert])').count()) {
        const actions = await p.locator('.main-menu button').evaluateAll(nodes => nodes.map(el => {
            const box = el.getBoundingClientRect();
            const parts = [...el.querySelectorAll('.home-icon, .home-label, .home-arrow')]
                .map(part => part.getBoundingClientRect());
            return {
                label: el.textContent,
                fits: parts.length === 3 && parts.every((r, i) => r.width > 0 && r.height > 0 &&
                    r.top >= box.top && r.bottom <= box.bottom && r.right <= box.right &&
                    r.left >= (i ? parts[i-1].right : box.left)),
                touchSize: !matchMedia('(pointer: coarse)').matches || box.height >= 44,
            };
        }));
        assert.equal(actions.length, 5);
        for (const action of actions) {
            assert(action.fits, name + ' clips or overlaps the icon, label or arrow of ' + action.label);
            assert(action.touchSize, name + ' touch target is too short for ' + action.label);
        }
    }
    for (const [index, a] of controls.entries()) {
        assert(a.left >= 0 && a.top >= 0 && a.right <= width && a.bottom <= height, name + ' clips ' + a.label);
        for (const b of controls.slice(index + 1)) {
            assert(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
                name + ' overlap ' + a.label + ' / ' + b.label);
        }
    }
    await p.screenshot({ path: dir + '/route-' + name + '.png' });
}

async function mobile(ctx) {
    const p = await pageFor(ctx, true);
    await p.waitForTimeout(1350);
    for (const [w,h] of [[280,640],[320,568],[360,780],[375,667],[393,852],[590,610],[768,1024],[820,1180]]) {
        for (const [width, height] of [[w,h],[h,w]]) {
            await p.setViewportSize({ width, height });
            await menuLayout(p, ctx.dir, width + 'x' + height);
        }
    }
    await button(p, 'Settings').tap();
    await button(p, 'Effects: ON').tap();
    await still(p);
    for (const [width, height] of [[360,780],[667,375],[820,1180],[1180,820]]) {
        await p.setViewportSize({ width, height });
        await menuLayout(p, ctx.dir, 'settings-' + width);
        await still(p);
    }
    await button(p, 'Back').tap();
    for (const [mode,width,height] of [['Classic',390,844],['Nomad',1024,768]]) {
        await p.setViewportSize({width,height});
        await start(p,mode,'medium');
        await first(p);
        await still(p);
        await back(p);
    }
    await p.close();
}

async function staticRounds(p) {
    await start(p, 'Classic', 'medium');
    await first(p);
    assert.equal(await p.locator('.menu-route').count(), 0);
    await p.locator('.cell:has(.tile.hidden)').first().click({ button:'middle' });
    assert.deepEqual(await p.evaluate(() => [qaRound.busy, qaRound.engine.board.insightCharges]), [false,1]);
    await still(p);
    await p.locator('.hud .status').click();
    await first(p);
    await p.evaluate(specialCells, false);
    await still(p);
    await back(p);
    await start(p, 'Nomad', 'medium');
    await first(p);
    await p.evaluate(corridor);
    await p.evaluate(() => {
        const b = qaRound.engine.board;
        b.nomad.wind.remaining = 1;
        b.cells[8][6].crystal = true;
        b.cells[8][8].adjacentMines = 2;
        qaRound.render();
    });
    const act = async (command, x, expected) => {
        const state = await p.evaluate(([command,x]) => {
            const accepted = qaRound.act(command, {x,y:8}, true);
            const { view, busy, engine, camera } = qaRound;
            const center = view.center(engine.board.nomad.position);
            return [accepted, busy, engine.board.nomad.position.x, camera.focusPoint.x === center.x,
                camera.focusPoint.y === center.y, !!view.explorer.active, !!qaRound.feedback];
        }, [command,x]);
        assert.deepEqual(state, [true, false, expected, true, true, false, false]);
        await still(p);
    };
    await act('open',8,8);
    assert.equal(await p.evaluate(() => qaRound.engine.board.nomad.stamina),27);
    await act('camp',8,8);
    await act('open',5,5);
    await act('teleport',8,8);
    await p.evaluate(() => {
        const b = qaRound.engine.board;
        b.cells[8][10].tunnel = b.cells[8][2].tunnel = 1;
        b.tunnelPairs.push([{x:10,y:8},{x:2,y:8}]);
        qaRound.render();
    });
    await act('open',10,2);
    await act('open',2,10);
    await back(p);
    await still(p);
}

export async function run(ctx) {
    const p = await pageFor(ctx);
    const click = name => button(p,name).click();
    await p.waitForTimeout(1350);
    await menuLayout(p,ctx.dir,'desktop');
    const route = p.locator('.menu-route');
    assert.equal(await route.locator('path').evaluate(el => el.getAnimations()[0]?.animationName), 'route-flow');
    assert.equal(await route.locator('.route-terrain').evaluate(el => el.getAnimations().length), 2);
    assert(await route.locator('.route-beacons span').evaluateAll(nodes =>
        nodes.length >= 3 && nodes.every(n => n.getAnimations().some(a => a.animationName === 'beacon'))));
    const animation = await route.evaluateHandle(node => node.querySelector('path').getAnimations()[0]);
    for (const name of ['How to Play','Achievements','Credits']) {
        await click(name);
        assert.equal(await route.evaluate((node,a) => node.querySelector('path').getAnimations()[0] === a, animation),true);
        assert.equal(await route.evaluate(node => node.classList.contains('dense')), name !== 'Credits');
        await click('Back');
    }
    await click('Settings');
    await click('Effects: ON');
    await button(p,'Sound: ON').waitFor();
    await button(p,'Effects: OFF').waitFor();
    await still(p);
    await menuLayout(p,ctx.dir,'settings-desktop');
    await click('Sound: ON');
    await button(p,'Effects: OFF').waitFor();
    await click('Back');
    const startGame = button(p, 'Start Game');
    await startGame.hover();
    await still(p);
    assert.equal(await startGame.evaluate(el => getComputedStyle(el).transform), 'none');
    await click('How to Play');
    await click('Example');
    await still(p);
    await p.keyboard.press('Escape');
    await click('Back');
    await staticRounds(p);
    await click('Settings');
    await click('Effects: OFF');
    await button(p,'Sound: OFF').waitFor();
    assert(await route.evaluate(n => n.getAnimations({subtree:true}).length >= 5));
    await click('Back');
    await start(p,'Nomad','medium');
    await first(p);
    assert(await p.evaluate(() => !!qaRound.feedback && qaRound.view.explorer.active));
    await back(p);
    await p.emulateMedia({reducedMotion:'reduce'});
    await settle(p);
    assert.equal(await route.locator('path').evaluate(node => node.getAnimations().length),0);
    await p.close();
    await mobile(ctx);
}
