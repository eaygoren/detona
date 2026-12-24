// Runs in the page with reduced motion enabled so every measurement is a settled frame.
export function checkLayouts(touch) {
    const all = selector => [...document.querySelectorAll(selector)];
    const get = selector => {
        const node = document.querySelector(selector);
        if (!node) throw new Error('Missing ' + selector);
        return node;
    };
    const bounds = selector => get(selector).getBoundingClientRect();
    let context = '';
    let topics = 0;
    let frames = 0;

    function check(ok, message) {
        if (!ok) throw new Error(innerWidth + '×' + innerHeight + ' ' + context + ' — ' + message);
    }

    function checkFrame(index, count, controlsTop) {
        const controls = bounds('.example-controls');
        const dots = bounds('.example-dots');
        const buttons = all('.example-controls > .example-control').map(b => b.getBoundingClientRect());
        check(buttons.length === 4 && buttons.every(b => b.width && b.height), 'missing control');
        check(Math.abs(controls.top - controlsTop) <= 1, 'controls shifted');
        check(get('.example-position').textContent === (index + 1) + ' / ' + count, 'wrong step counter');
        check(all('.example-step[aria-current]').length === 1 &&
            all('.example-step')[index].getAttribute('aria-current') === 'step', 'wrong active step');
        check(get('.example-caption').textContent.trim(), 'empty caption');
        check(!get('.example-view').getAnimations({ subtree: true }).length, 'motion in manual mode');
        for (const el of all('.example-dialog,.example-view,.example-side,.example-controls,.example-choices,.example-counters')) {
            check(el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1,
                'overflow in ' + el.className);
        }
        if (touch) {
            const panel = bounds('.example-dialog');
            check(buttons.every(b => b.bottom <= dots.top + 1), 'step controls above playback buttons');
            check(controls.bottom <= panel.bottom, 'controls outside dialog');
            if (Math.min(innerWidth, innerHeight) < 580) {
                const gaps = [panel.top, panel.left, innerHeight - panel.bottom, innerWidth - panel.right];
                check(Math.max(...gaps) - Math.min(...gaps) <= 1, 'uneven phone margins');
            } else {
                check(panel.width <= (innerWidth > innerHeight ? 900 : 460), 'tablet dialog stretched');
            }
        } else {
            check(dots.left >= buttons.at(-1).right - 1, 'desktop controls wrapped');
            const detail = get('.guide-detail');
            check(detail.scrollHeight <= detail.clientHeight + 1, 'desktop article overflow');
        }
        frames++;
    }

    function checkGroup() {
        for (const button of all('.guide-topic')) {
            context = button.getAttribute('aria-label') || button.textContent;
            if (!button.hasAttribute('aria-controls')) button.click();
            const trigger = get('.example-trigger');
            const tip = bounds('.guide-tip').bottom;
            trigger.click();
            check(all('.example-view').length === 1, 'expected one player');
            const top = bounds('.example-controls').top;
            for (const choice of all('.example-choices button')) {
                if (choice.getAttribute('aria-pressed') !== 'true') choice.click();
                const count = all('.example-step').length;
                check(count > 1, 'missing steps');
                for (let i = 0; i < count; i++) {
                    context = [button.textContent, choice.textContent, i + 1].join(' / ');
                    if (i) get('[aria-label="Next step"]').click();
                    checkFrame(i, count, top);
                    if (!touch) check(Math.abs(bounds('.guide-tip').bottom - tip) <= 1, 'tip shifted');
                }
                check(get('[aria-label="Next step"]').disabled, 'next enabled on last step');
                get('[aria-label="Replay"]');
            }
            if (touch) get('[aria-label="Close example"]').click();
            else trigger.click();
            check(!all('.example-view,.example-dialog').length, 'player not removed');
            topics++;
        }
    }

    const [general, nomad] = all('.guide > .guide-tabs button');
    general.click();
    checkGroup();
    nomad.click();
    for (const tab of all('.guide-categories button')) {
        tab.click();
        checkGroup();
    }
    general.click();
    return { topics, frames };
}
