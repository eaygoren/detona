import { add, move, opacity, randomSource, round, scale, step, transform, type Paint } from './scene';

function valley(scene: SVGSVGElement, random: () => number) {
    const fireflies = scene.querySelector('#mode-nomad-flies')!;
    for (let i = 0; i < 33; i++) {
        const x = random() * 420, y = 128 + random() * 82;
        if (x > 156 && x < 270) continue;
        if (y < 158 && Math.min(Math.abs(x - 75), Math.abs(x - 306)) < 19) continue;
        if (Math.abs(x - 39) < 19 && y < 181) continue;
        random();
        random();
        add(fireflies, 'circle', { cx: x, cy: y, r: 1 + random() * 1.5,
            fill: i % 2 ? '#79eddd' : '#e7ff94', opacity: .38 + random() * .6 });
    }
    const far = scene.querySelector('#mode-nomad-far-forest')!;
    const near = scene.querySelector('#mode-nomad-forest')!;
    for (let i = 0; i < 68; i++) {
        const x = i * 6.45, height = 9 + 24 * random(), y = 110 + 17 * Math.sin((x - 67) / 62);
        if (x < 259 || x > 355) add(far, 'use', {
            href: '#mode-nomad-pine', width: height * .412, height, x: x - height * .2, y: y - height + 15,
        });
    }
    for (let i = 0; i < 35; i++) {
        const x = i < 22 ? i * 6 : 341 + (i - 22) * 6, height = 15 + 44 * random();
        add(near, 'use', { href: '#mode-nomad-pine', width: height * .412, height,
            x: x - height * .2, y: 150 - height + 16 * Math.sin(x / 44) });
    }
}

function explorer(scene: SVGSVGElement): Paint {
    const eyes = scene.querySelector('#mode-nomad-eyes')!;
    const tail = scene.querySelector('#mode-nomad-tail')!;
    const cape = [...scene.querySelector('#mode-nomad-cape')!.children];
    const rest = cape.map(path => path.getAttribute('d')!);
    const blinks = [.57, 3.11, 3.45, 6.25];

    return (t, strength) => {
        if (!strength) {
            cape.forEach((path, i) => path.setAttribute('d', rest[i]));
            tail.removeAttribute('transform');
            eyes.removeAttribute('transform');
            return;
        }
        const cycle = t % 7.84;
        let blink = 0;
        for (const start of blinks) {
            const age = cycle - start;
            blink = Math.max(blink, step(age, 0, .076) * (1 - step(age, .116, .218)));
        }
        blink *= strength;
        transform(eyes, move(0, 29 + .85 * blink) + scale(1, 1 - .91 * blink) + move(0, -29));

        // The collar stays fixed. Displace the Bézier controls more toward the tip.
        function point(x: number, y: number) {
            const distance = (148 - x) / 90;
            const phase = 5.35 * t - 5.45 * distance;
            const dy = distance * (11 * Math.sin(phase) + 3.2 * Math.sin(phase * 1.76 + .3) - 3.2);
            const dx = distance * (2.8 * Math.sin(phase + .72) - 3);
            return round(x + strength * dx) + ' ' + round(y + strength * dy);
        }
        const d = `M148 124Q${point(122,108)} ${point(109,116)}Q${point(96,124)} ${point(58,114)}`
            + `Q${point(67,125)} ${point(79,130)}L${point(62,139)}Q${point(89,151)} ${point(109,137)}`
            + `Q${point(129,123)} 148 143Z`;
        cape[0].setAttribute('d', d);
        cape[1].setAttribute('d', d);
        cape[2].setAttribute('d', `M${point(142,123)}C${point(110,102)} ${point(110,134)} ${point(63,117)}`
            + `Q${point(80,133)} ${point(111,122)}Q${point(126,117)} ${point(142,129)}Z`);
        transform(tail, `rotate(${round(strength * (Math.sin(5.35 * t - 1.1) * 9 + 5))} 21 39)`);
    };
}

function sky(scene: SVGSVGElement, random: () => number): Paint {
    const group = scene.querySelector('#mode-nomad-stars')!;
    const lights = scene.querySelector('#mode-nomad-twinkles')!;
    const positions = randomSource(271828);
    const stars = Array.from({ length: 72 }, (_, i) => {
        for (let j = 0; j < 4; j++) positions();
        const node = add(group, 'circle', { cx: positions() * 420, cy: 4 + positions() * 80,
            r: .35 + positions(), fill: '#b9fff4' });
        return { node, base: .37 + .61 * positions(), speed: 1.3 + random() * 2.1, phase: i * 2.76 };
    });
    const highlights = [
        [84.5,68,3.5], [232,41,5], [351,31,3], [51,33,4],
        [134,29,4.8], [317,17,3], [375,58,4.3], [193,16,3.5],
    ].map(([x, y, r], i) => {
        const node = add(add(lights, 'g', { transform: move(x, y) }), 'g');
        const halo = add(node, 'circle', { fill: 'url(#mode-nomad-light)', r: r * 3 });
        add(node, 'path', { fill: '#ffffe6', d: 'M0 -6Q.6-.7 6 0Q.7.6 0 6Q-.7.6-6 0Q-.7-.7 0-6Z',
            transform: scale(r / 5) });
        return { node, halo, base: i < 3 ? .78 : 0, speed: 2.05 + .33 * (i % 5), phase: i * 2.37 };
    });
    return (t, strength) => {
        for (const star of stars) {
            const pulse = (1 + Math.sin(t * star.speed + star.phase)) * .5;
            opacity(star.node, star.base * (1 - strength) + strength * (.04 + .96 * pulse * pulse));
        }
        for (const light of highlights) {
            const pulse = (.5 + .5 * Math.cos(light.phase + t * light.speed)) ** 3;
            opacity(light.node, light.base * (1 - strength) + strength * (.05 + .95 * pulse));
            opacity(light.halo, strength * pulse * .74);
            transform(light.node, scale((1 - strength) * .93 + strength * (.41 + 1.42 * pulse)));
        }
    };
}

function snow(scene: SVGSVGElement, random: () => number): Paint {
    const near = scene.querySelector('#mode-nomad-snow-near')!;
    const far = scene.querySelector('#mode-nomad-snow-far')!;
    const flakes = Array.from({ length: 66 }, (_, i) => {
        const front = i >= 42, crystal = front && i % 6 === 0;
        const depth = front ? .68 + random() * .32 : .2 + random() * .39;
        const r = (1 + random() * 1.65) * depth;
        const node = add(front ? near : far, 'g', { fill: '#edfefe' });
        if (crystal) {
            add(node, 'path', { stroke: '#deffff', 'stroke-width': 1.2, 'stroke-linecap': 'round',
                d: 'M0-4V4M-3.46-2 3.46 2M-3.46 2 3.46-2' });
        } else {
            if (front && r > 1.65) add(node, 'circle', { r: r * 1.75, fill: '#bffbff', opacity: .21 });
            add(node, 'circle', { r });
        }
        return { node, crystal, depth, x: random() * 490, y: random() * 256,
            fall: 13 + depth * 36 + random() * 9, spin: 34 + random() * 72, phase: random() * 2 * Math.PI };
    });
    return (t, strength) => {
        opacity(near, strength);
        opacity(far, strength);
        if (!strength) return;
        for (const flake of flakes) {
            const { node, depth, phase } = flake;
            const y = (flake.y + t * flake.fall) % 256 - 13;
            const drift = depth * (14 * Math.sin(1.1 * t + phase) + 4 * Math.cos(2 * t + phase));
            const x = ((flake.x - t * (7 + depth * 26) + drift) % 490 + 490) % 490 - 35;
            // Fade foreground snow over the eyes and at the edges of the scene.
            const clear = step(Math.hypot((x - 183) * .84, y - 102), 13, 36);
            opacity(node, (.37 + .58 * depth) * (.08 + .92 * clear) * step(y, -6, 7) * (1 - step(y, 151, 221)));
            transform(node, move(x, y) + (flake.crystal ? `rotate(${round(flake.spin * t + phase * 40)})` : ''));
        }
    };
}

export function nomadScene(scene: SVGSVGElement): Paint {
    valley(scene, randomSource(2612227348));
    const random = randomSource(2314839682);
    const wind = explorer(scene), twinkle = sky(scene, random), fall = snow(scene, random);
    return (time, strength) => {
        wind(time, strength);
        twinkle(time, strength);
        fall(time, strength);
    };
}
