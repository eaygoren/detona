import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { checkLayouts } from './guide-layout.mjs';

let browser;
let server;
before(async () => {
    server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
    browser = await chromium.launch({
        channel: process.env.GUIDE_BROWSER || 'chrome',
        ignoreDefaultArgs: ['--hide-scrollbars'],
    });
});
after(async () => {
    await browser?.close();
    await server?.close();
});

const button = (page, name) => page.getByRole('button', { name, exact: true });
const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const position = page => page.locator('.example-position').textContent();

async function openGuide(t, touch) {
    const page = await browser.newPage({
        hasTouch: touch, reducedMotion: 'reduce',
        viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    t.after(async () => {
        await page.close();
        assert.deepEqual(errors, []);
    });
    page.setDefaultTimeout(10000);
    await page.goto(server.resolvedUrls.local[0]);
    // Let the normal animationend handler mount the menu without waiting for the logo.
    await page.locator('.splash img').evaluate(el => el.getAnimations().forEach(animation => animation.finish()));
    await button(page, 'How to Play').click();
    await page.evaluate(() => document.fonts.ready);
    return page;
}

async function resize(page, width, height) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
}

for (const [type, touch, sizes] of [
    ['desktop', false, [[1280, 720], [1920, 1080]]],
    ['touch', true, [[320, 568], [568, 320], [640, 280], [390, 844], [844, 390], [744, 1133], [1133, 744]]],
]) {
    test(type + ' layouts cover every topic, scenario and step', async t => {
        const page = await openGuide(t, touch);
        let reference;
        for (const [width, height] of sizes) {
            await resize(page, width, height);
            const counts = await page.evaluate(checkLayouts, touch);
            assert.equal(counts.topics, 25);
            reference ??= counts;
            assert.deepEqual(counts, reference);
        }
        t.diagnostic(reference.frames + ' frames per viewport across ' + sizes.length + ' sizes');
    });
}

test('desktop shortcuts, motion preferences and teardown before Classic', async t => {
    const page = await openGuide(t, false);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await button(page, 'Distortion Mines').click();
    const trigger = page.locator('.example-trigger');
    await trigger.click();
    await page.keyboard.press('Space');
    await button(page, 'Play').waitFor();
    await page.keyboard.press('ArrowRight');
    assert.equal(await position(page), '2 / 5');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await position(page), '1 / 5');

    // Keep references to the old effects to detect animations on detached cells.
    const effects = await page.evaluateHandle(() => {
        document.querySelector('[aria-label="Next step"]').click();
        return document.querySelector('.example-board').getAnimations({ subtree: true });
    });
    assert.ok(await effects.evaluate(list => list.some(a => a.animationName === 'example-hit')));
    await button(page, 'Survival').click();
    assert.ok(await effects.evaluate(list => list.every(a => ['idle', 'finished'].includes(a.playState))));
    await effects.dispose();
    await button(page, 'First hit').click();
    await button(page, 'Next step').click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.example-view[data-static]').waitFor();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.equal(await page.locator('.example-board').evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    assert.equal(await page.locator('.example-counters [data-feedback]').count(), 0);
    await button(page, 'Play').click();
    await page.locator('.example-step[aria-current][aria-label="Go to step 3"]').waitFor();
    await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { value: true, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
    });
    await button(page, 'Play').waitFor();
    assert.equal(await position(page), '3 / 5');
    await page.keyboard.press('Escape');
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
    await trigger.click();
    await tab(page, 'General').press('ArrowRight');
    await tab(page, 'Movement').waitFor();
    await startRound(page, 'Classic');
});

test('touch seek, rotation, replay and teardown before Nomad', async t => {
    const page = await openGuide(t, true);
    await tab(page, 'Nomad').tap();
    await button(page, 'Teleport').tap();
    const trigger = page.locator('.example-trigger');
    await trigger.tap();
    await button(page, 'Go to step 3').tap();
    await resize(page, 844, 390);
    assert.equal(await position(page), '3 / 4');
    await button(page, 'Next step').tap();
    await button(page, 'Replay').tap();
    assert.equal(await position(page), '1 / 4');
    await button(page, 'Pause').tap();
    await resize(page, 390, 844);
    await button(page, 'Close example').tap();
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
    await startRound(page, 'Nomad');
});

async function startRound(page, mode) {
    assert.equal(await page.locator('.example-dialog,.example-view').count(), 0);
    await button(page, 'Back').click();
    await button(page, 'Start Game').click();
    await button(page, mode).click();
    await page.locator('.difficulty button').first().click();
    const center = page.locator('.game-screen.' + mode.toLowerCase() + ' .board .cell').nth(40);
    if (mode === 'Nomad') await center.tap();
    else await center.click();
    await center.locator('.tile:not(.hidden)').waitFor();
    assert.equal(await page.locator('.guide,.example-view').count(), 0);
}
