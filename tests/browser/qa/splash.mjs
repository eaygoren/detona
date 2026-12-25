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
    const motionStart = 1900;
    const motionEnd = motionStart + 6500;
    const seekMotion = frameMs => seek(motionStart + frameMs / 4020 * 6500);
    const word = () => logo.evaluate(canvas => {
        const style = getComputedStyle(canvas);
        return [Number(style.opacity), style.scale === 'none' ? 1 : Number(style.scale)];
    });
    const starlight = () => stars.evaluate(canvas => {
        const ctx = canvas.getContext('2d');
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let total = 0;
        for (let i = 3; i < pixels.length; i += 4) total += pixels[i];
        return total;
    });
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
    const checkDetonaLogo = async selector => {
        const image = page.locator(selector);
        await image.evaluate(img => img.decode());
        assert(await image.isVisible());
        assert.equal(await image.getAttribute('src'), 'assets/images/game_logo.svg');
    };
    const menu = async () => {
        await button(page, 'Start Game').waitFor();
        assert.equal(await page.locator('.splash, .splash-stars, .splash-logo').count(), 0);
        assert.equal(await page.locator('.menu-route').count(), 1);
        assert.equal(await page.locator('html').getAttribute('data-boot'), null);
        await checkDetonaLogo('.main-logo');
    };
    try {
        // Inspect the page before the JS bundle can mount the splash.
        await page.route('**/*.js', route => route.fulfill({ contentType: 'application/javascript', body: '' }));
        await page.goto(url);
        assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(0, 0, 0)');
        await page.unroute('**/*.js');
        await page.reload();
        assert.equal(await duration(), 9400);
        await seek(299);
        assert.equal(await page.locator('.splash').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(0, 0, 0)');
        assert(await stars.isHidden());
        assert(await brand.isHidden());
        assert.deepEqual(await word(), [0, 0.98]);
        await seek(650);
        assert(await stars.isVisible());
        const earlyLight = await starlight();
        assert(earlyLight > 0);
        assert.deepEqual(await word(), [0, 0.98]);
        await seek(1200);
        assert(await starlight() > earlyLight);
        assert.deepEqual(await word(), [0.5, 0.99]);
        await seek(1600);
        assert.deepEqual(await word(), [1, 1]);
        await seek(motionStart);
        assert.deepEqual(await word(), [1, 1]);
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
        await seek(motionEnd - 1);
        assert(await logo.isVisible());
        assert(await brand.isHidden());
        await seek(motionEnd);
        assert(await logo.isHidden());
        assert(await brand.isVisible());
        await seek(motionEnd + 500);
        assert.equal(await brand.evaluate(image => Number(getComputedStyle(image).opacity)), 1);
        await seek(motionEnd + 750);
        const opacity = await brand.evaluate(image => Number(getComputedStyle(image).opacity));
        assert(Math.abs(opacity - 0.5) < 0.01);
        await brand.evaluate(image => image.getAnimations()[0].play());
        await menu();
        await button(page, 'Credits').click();
        await checkDetonaLogo('.credits-logo');
        await page.waitForFunction(() => {
            const image = document.querySelector('.credits .studio-logo');
            return image?.complete && image.naturalWidth > 1000;
        });
        assert.equal(await page.locator('.studio-logo').getAttribute('alt'), 'Black Hope');

        await page.reload();
        await seek(100);
        await page.locator('.splash').tap();
        await menu();
        for (const key of ['Enter', 'Space']) {
            await page.reload();
            await seek(100);
            await page.keyboard.press(key);
            await menu();
        }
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
