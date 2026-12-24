import { pageFor, start, sizes, first, settle, back } from './common.mjs';

const desktop = [[1280,720],[1366,768],[1920,1080],[1920,1200],[1600,1200],[2560,1440],
    [3840,2160],[2560,1080],[3440,1440],[3840,1080]];
const portrait = [[320,568],[360,780],[375,667],[390,844],[393,852],[412,915],[430,932],[744,1133],[820,1180],[1024,1366]];
const mobile = [...portrait, ...portrait.map(([w,h])=>[h,w]), [640,280]];

function inspect() {
    const root = document.querySelector('.game-screen');
    const problems = [];
    const rect = node => node.getBoundingClientRect();
    const name = node => node.getAttribute('aria-label') || node.className || node.innerText;
    const board = rect(root.querySelector('.viewport'));
    if (board.width < 100 || Math.abs(board.width-board.height)>2) problems.push('board proportions');
    const overlap = (a,b) => Math.min(a.right,b.right)-Math.max(a.left,b.left)>2 &&
        Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;
    const controls = [];
    for (const node of root.querySelectorAll('.viewport, button:not(.cell), .timer, .mines, .minimap, .stamina-track, .game-logo, .nomad-title, .classic-title, .classic-stat, .nomad-stat')) {
        let r = rect(node);
        if (!r.width || !r.height || getComputedStyle(node).visibility === 'hidden') continue;
        // Measure the painted part of the transparent logo, including its fuse.
        if (node.matches('.game-logo') && node.naturalWidth) {
            const canvas = document.createElement('canvas');
            const w = canvas.width = node.naturalWidth, h = canvas.height = node.naturalHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(node,0,0);
            const pixels = ctx.getImageData(0,0,w,h).data;
            let top=h, bottom=0, left=w, right=0;
            for (let i=0; i<w*h; i++) if (pixels[i*4+3]>0) {
                const x=i%w, y=Math.floor(i/w);
                top=Math.min(top,y); bottom=Math.max(bottom,y+1);
                left=Math.min(left,x); right=Math.max(right,x+1);
            }
            r = new DOMRect(r.x+left*r.width/w,r.y+top*r.height/h,(right-left)*r.width/w,(bottom-top)*r.height/h);
        }
        if (r.left < -1 || r.top < -1 || r.bottom > innerHeight+1 || r.right > innerWidth+1)
            problems.push('outside ' + name(node));
        if (!node.matches('.viewport') && overlap(board,r)) problems.push('over board ' + name(node));
        if (!node.matches('button')) continue;
        controls.push(node);
        const hit = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
        if (!node.disabled && !node.contains(hit)) problems.push('covered ' + name(node) + ' by ' + (hit && name(hit)));
    }
    controls.forEach((a,i) => controls.slice(i+1).forEach(b => {
        if (overlap(rect(a), rect(b))) problems.push('overlap ' + name(a) + ' / ' + name(b));
    }));
    if (!root.querySelector('.hud .back') || controls.length < 3) problems.push('missing controls');
    const avatar = root.querySelector('.avatar:not([hidden])');
    if (root.classList.contains('nomad') && (!avatar || !overlap(board, rect(avatar)))) problems.push('avatar outside board');
    if ([...root.querySelectorAll('img')].some(img => img.complete && !img.naturalWidth)) problems.push('image');
    return { layout: root.className, square: Math.round(board.width), controls: controls.length, problems };
}

export async function run(ctx) {
    const rows = ctx.result.rows = [];
    for (const touch of [false,true]) {
        const page = await pageFor(ctx,touch,true);
        for (const mode of ['Classic','Nomad']) for (const level of sizes) {
            const base = touch ? {width:390,height:844} : {width:1280,height:720};
            await page.setViewportSize(base);
            await start(page,mode,level);
            await first(page);
            await page.mouse.move(0,0);
            await page.waitForTimeout(300);
            const shots = new Set();
            for (const [width,height] of touch ? mobile : desktop) {
                await page.setViewportSize({width,height});
                await settle(page);
                const data = await page.evaluate(inspect);
                const layout = touch ? (width>height?'landscape':'portrait') : 'desktop';
                if (!data.layout.includes((mode==='Classic' && touch ? 'mobile' : layout)+'-'+mode.toLowerCase()))
                    data.problems.push('wrong layout');
                const id = [mode,level,width,height].join('-');
                rows.push({ id, ...data });
                if (data.problems.length) ctx.result.errors.push(id+' '+data.problems.join(', '));
                if (data.problems.length && shots.size<3 || level==='massive' && [320,568,744,1133,1280,2560,3840].includes(width)) {
                    await page.screenshot({path:ctx.dir+'/'+id+'.png'});
                    shots.add(id);
                }
            }
            await page.setViewportSize(base);
            await settle(page);
            await back(page);
            console.log(mode,level,touch?'touch':'desktop',rows.length);
        }
        await page.close();
    }
}
