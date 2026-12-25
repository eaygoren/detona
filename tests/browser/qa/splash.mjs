import assert from 'node:assert/strict';
import { button, settle } from './common.mjs';

export async function run({ browser, url, result }) {
    const page = await browser.newPage({ hasTouch: true, reducedMotion: 'no-preference' });
    page.setDefaultTimeout(8000);
    page.on('pageerror', error => result.errors.push(error.message));
    const brand = page.locator('.splash img');
    const stars = page.locator('.splash-stars');
    const logo = page.locator('.splash-logo');
    const seek = async time => {
        await brand.evaluate((image, ms) => {
            const [clock] = image.getAnimations();
            clock.pause();
            clock.currentTime = ms;
        }, time);
        await settle(page);
    };
    const seekMotion = frameMs => seek(frameMs / 4020 * 6500);
    const duration = () => brand.evaluate(image => {
        const [clock] = image.getAnimations();
        return clock.effect.getTiming().duration / clock.playbackRate;
    });
    // Coordinates relative to the centre of the 1460 x 1040 logo artboard.
    const alpha = (x, y) => logo.evaluate((canvas, [x, y]) => {
        const px = Math.floor((0.5 + x / 1460) * canvas.width);
        const py = Math.floor((0.5 + y / 1040) * canvas.height);
        return canvas.getContext('2d').getImageData(px, py, 1, 1).data[3];
    }, [x, y]);
    const menu = async () => {
        await button(page, 'Start Game').waitFor();
        assert.equal(await page.locator('.splash, canvas').count(), 0);
    };
    try {
        await page.goto(url);
        assert.equal(await duration(), 7500);
        await seekMotion(1700);
        result.viewports = [];
        for (const [width, height] of [[1920, 1080], [390, 844], [844, 390]]) {
            await page.setViewportSize({ width, height });
            await settle(page);
            assert.deepEqual(await stars.boundingBox(), { x: 0, y: 0, width, height });
            const edges = await stars.evaluate(canvas => {
                const { width: w, height: h } = canvas;
                const ctx = canvas.getContext('2d');
                const lit = (x, y, width, height) =>
                    ctx.getImageData(x, y, width, height).data.some((v, i) => i % 4 === 3 && v > 10);
                return [lit(0, 0, w, h / 10), lit(0, h * 0.9, w, h / 10),
                    lit(0, 0, w / 10, h), lit(w * 0.9, 0, w / 10, h)];
            });
            assert(edges.every(Boolean), 'Expected stars in all four edge strips');
            assert(await logo.isVisible());
            assert(await brand.isHidden());
            result.viewports.push({ width, height, edges });
        }
        await seekMotion(3100);
        assert(await alpha(137, 152) > 240, 'Droplet should still join the ring');
        await seekMotion(3180);
        assert(await alpha(137, 163) < 15, 'The neck should separate cleanly');
        assert(await alpha(195, 257) > 240, 'The detached droplet should remain visible');
        await seekMotion(3450);
        assert(await stars.isHidden());
        await seek(6499);
        assert(await logo.isVisible());
        assert(await brand.isHidden());
        await seek(6500);
        assert(await logo.isHidden());
        assert(await brand.isVisible());
        await seek(7000);
        assert.equal(await brand.evaluate(image => Number(getComputedStyle(image).opacity)), 1);
        await seek(7250);
        const opacity = await brand.evaluate(image => Number(getComputedStyle(image).opacity));
        assert(Math.abs(opacity - 0.5) < 0.01);
        await brand.evaluate(image => image.getAnimations()[0].play());
        await menu();
        await button(page, 'Credits').click();
        await page.waitForFunction(() => {
            const image = document.querySelector('.credits .studio-logo');
            return image?.complete && image.naturalWidth > 1000;
        });
        assert.equal(await page.locator('.studio-logo').getAttribute('alt'), 'Black Hope');

        await page.reload();
        await page.locator('.splash').tap();
        await menu();
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.reload();
        await brand.waitFor();
        assert.equal(await duration(), 1000);
        assert.equal(await page.locator('.splash canvas').count(), 0);
        await page.keyboard.press('Escape');
        await menu();
    } finally {
        await page.close();
    }
}
