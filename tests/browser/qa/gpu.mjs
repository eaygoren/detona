import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pageFor, start, first, corridor } from './common.mjs';
import { metrics, summary, round } from './metrics.mjs';
import { openings } from './performance.mjs';

// All cases commit the same command. Limit changes to how the QA page draws the effects.
// Keep the final HUD values, fog, camera, WAAPI clocks and cleanup callbacks.
const groups = ['track','bolt','crystal','camp','arrow','local','flight','gust','numbers'];
const cases = {
    full: {}, base: { only: [] },
    'camp-reference': { reference: true },
    'camp-static': { ember: 'static' },
    'camp-scale': { ember: 'scale' },
    'camp-shadow': { ember: 'shadow' },
    // Restore the old filter(s) only inside the test page for paired comparisons.
    'legacy-both': { legacy: ['track','arrow'] },
    'legacy-track': { legacy: ['track'] },
    'legacy-arrow': { legacy: ['arrow'] },
    ...Object.fromEntries(groups.map(name => [name, { only: [name] }])),
    ...Object.fromEntries(groups.map(name => ['skip-'+name, { skip: [name] }])),
    'skip-particles': { skip: ['local','flight','gust'] },
    'no-hud-shadows': { shadows: ['track','bolt'] },
    'no-shadows': { shadows: ['track','bolt','crystal','camp','arrow'] },
    'skip-rims': { skip: ['rims'] },
    'no-meter-arrow': { shadows: ['track','bolt','arrow'] },
    'no-track-arrow': { shadows: ['track','arrow'] },
    'base-no-avatar-shadow': { only: [], shadows: ['avatar'] },
    'base-neutral': { only: [], skip: ['rims','tint'] },
    'base-no-fade': { only: [], skip: ['fade'] },
    'base-no-map': { only: [], skip: ['map'] },
    'no-track-arrow-camp': { shadows: ['track','arrow'], skip: ['camp'] },
    'no-track-arrow-avatar': { shadows: ['track','arrow','avatar'] },
    'late-crystal': { later: true, shadows: ['track','arrow'] },
    'base-late': { later: true, only: [] },
    'no-track-arrow-fire': { shadows: ['track','arrow','camp'] },
    'no-track-arrow-gem': { shadows: ['track','arrow','crystal'] },
    'base-no-toast': { only: [], skip: ['toast'] },
    'base-no-badge': { only: [], skip: ['badge'] },
    'skip-toast': { skip: ['toast'] },
    'skip-badge': { skip: ['badge'] },
    'no-track-arrow-badge': { skip: ['badge'], shadows: ['track','arrow'] },
    'no-shadows-badge': { skip: ['badge'], shadows: ['track','bolt','crystal','camp','arrow'] },
    'no-shadows-toast': { skip: ['toast'], shadows: ['track','bolt','crystal','camp','arrow'] },
    'plain-repeat': { plain: true },
    'base-earned': { only: [], earned: true },
    'earned': { earned: true },
    // Compare the former Nomad notification layer with its two entrance effects in isolation.
    'absolute-toast': { absoluteToast: true },
    'absolute-fade': { absoluteToast: true, skip: ['slide'] },
    'absolute-slide': { absoluteToast: true, skip: ['fade-in'] },
    'no-track-arrow-earned': { shadows: ['track','arrow'], earned: true },
    'no-notification-layer': { skip: ['layer'] },
    'no-badge-paint': { skip: ['image'] },
    'no-track-arrow-camp-earned': { shadows: ['track','arrow'], skip: ['camp'], earned: true },
    'no-track-shadow': { shadows: ['track'] },
};

function mask({only, skip=[], shadows=[], legacy=[], later=false, earned=false, absoluteToast=false, ember}) {
    if (earned) {
        // Only the new Playwright profile. Never load or modify the player's local data.
        const {storage}=qaRound.services;
        storage.setItem('achievements',{...storage.getItem('achievements'),home_sweet_home:1});
    }
    window.firstCrystal = later ? 13 : 6;
    const on = name => (!only || only.includes(name)) && !skip.includes(name);
    const css = document.createElement('style');
    const hide = {
        crystal: '.tile.crystal .icon,.collected-crystal', camp: '.tile.campfire .icon',
        local: '.supply-ring,.supply-spark,.camp-smoke,.camp-orb', flight: '.energy-flight', gust: '.wind-streak',
    };
    for (const [key,selector] of Object.entries(hide)) {
        if (!on(key)) css.textContent += selector+'{display:none!important}';
    }
    if (skip.includes('rims')) css.textContent += '.tile.crystal,.tile.campfire{box-shadow:none!important}';
    if (skip.includes('tint')) css.textContent += '.tile.crystal,.tile.campfire{background:#2a354b!important}';
    if (skip.includes('fade')) css.textContent += '.tile.crystal,.tile.campfire{transition:none!important}';
    if (skip.includes('map')) css.textContent += '.minimap{visibility:hidden!important}';
    // Let the real achievement unlock and complete the normal notification lifecycle.
    if (absoluteToast) css.textContent += '#notifications{position:absolute}';
    if (skip.includes('slide')) css.textContent += '#notifications .toast{transform:none!important}';
    if (skip.includes('fade-in')) css.textContent += '#notifications .toast{opacity:1!important}';
    if (skip.includes('toast')) css.textContent += '#notifications .toast{visibility:hidden!important}';
    if (skip.includes('badge')) css.textContent += '#notifications .toast .icon{visibility:hidden!important}';
    // Separate layout removal from visibility and keep the real unlock in both cases.
    if (skip.includes('layer')) css.textContent += '#notifications{display:none!important}';
    if (skip.includes('image')) css.textContent += '#notifications .toast .icon{display:none!important}';
    if (shadows.includes('avatar')) css.textContent += '.nomad .avatar .icon{filter:none!important}';
    if (!on('numbers')) css.textContent += '.stamina-delta{visibility:hidden!important}';
    if (!on('gust')) qaRound.view.explorer.blow = () => {};
    // Preserve the glint brightness, ember scale and all keyframe timing in the shadow-only tests.
    if (shadows.includes('crystal')) css.textContent += '@keyframes crystal-glint{50%{filter:brightness(1.15)}}';
    // Isolate the idle fire without changing the later refill/depletion burst.
    if (ember==='static') css.textContent += '.tile.campfire .icon{animation:none!important}';
    if (ember==='scale' || shadows.includes('camp')) css.textContent += '@keyframes ember{50%{scale:.98 1.06}}';
    if (ember==='shadow') css.textContent += '@keyframes ember{50%{filter:drop-shadow(0 0 3px #ff9236)}}';
    document.head.append(css);

    const animate = Element.prototype.animate;
    Element.prototype.animate = function(frames,options) {
        let group;
        if (this.matches('.stamina-glow')) group='track';
        else if (this.matches('[data-stat="lightning"] .icon')) group='bolt';
        else if (this.matches('.wind-arrow,.wind-glow')) group='arrow';
        else if (this.matches('.tile.campfire .icon')) group='camp';
        else if (this.matches('.collected-crystal')) group='crystal';
        else if (this.matches('.energy-flight')) group='flight';
        else if (this.matches('.supply-fx')) group='local';
        else if (this.matches('.wind-streak')) group='gust';
        else if (this.matches('.stamina-fill,.stamina-current,.stamina-delta,.energy-cost,.energy-gain')) group='numbers';
        if (group) {
            window.draws?.push([group,performance.now()]);
            if (!on(group) || (shadows.includes(group) && this.matches('.stamina-glow,.wind-glow'))) frames=[];
            else if (legacy.includes(group)) {
                if (group==='track') return animate.call(this.parentElement,
                    [{filter:'none'},{filter:'drop-shadow(0 0 5px #60ffc6)'},{filter:'none'}],options);
                if (this.matches('.wind-glow')) frames=[];
                else if (frames[1].scale) frames[1]={...frames[1],filter:'drop-shadow(0 0 6px #8fe3ff)'};
            }
            else if (shadows.includes(group)) frames=frames.map(frame=>{
                if (!frame.filter?.includes('drop-shadow')) return frame;
                return {...frame,filter:frame.filter.replace(/drop-shadow\([^)]+\)/g,'').trim() || 'none'};
            });
        }
        return animate.call(this,frames,options);
    };
}

async function prepare(p,plain) {
    // The first reveal points West. Reset to North without a preview rotation warming the arrow.
    await p.evaluate(()=>document.querySelector('.wind-arrow').style.rotate='0deg');
    await p.evaluate(corridor,{x:1,y:20,stamina:60});
    await p.evaluate(plain=>{
        const b=qaRound.engine.board;
        b.nomad.supplies.collected=0;
        if (!plain) {
            for (const x of [window.firstCrystal,28,36]) b.cells[20][x].crystal=true;
            b.cells[20][31].campReserve=2;
            b.nomad.wind.remaining=1;
        }
        reseed(99);
        qaRound.render();
        if (document.querySelector('.wind-arrow').getAnimations({subtree:true}).length) throw Error('Arrow warming');
    },plain);
    await p.waitForTimeout(300);
}

async function walk() {
    const frame = () => new Promise(requestAnimationFrame);
    const times=[], long=[], observer=new PerformanceObserver(entries=>long.push(...entries.getEntries().map(e=>e.duration)));
    observer.observe({type:'longtask'});
    window.draws=[];
    // The first toast can still be leaving the screen on the second walk.
    const previous=document.querySelector('#notifications .toast');
    const start=await frame();
    let last=start;
    const offset=performance.mark('route-start').startTime-start;
    qaRound.act('open',{x:36,y:20},true);
    if (!qaRound.busy) throw Error('Walk did not start');
    await Promise.resolve();
    const toast=document.querySelector('#notifications .toast');
    const notice=toast && toast!==previous ? { title:toast.querySelector('h2')?.textContent, at:Math.round(performance.now()-start),
        icon:toast.querySelector('img')?.getAttribute('src') } : null;
    do {
        const now=await frame();
        times.push(now-last);
        last=now;
        if (last-start>10000) throw Error('Walk stuck');
    } while (last-start<2450 || qaRound.busy);
    long.push(...observer.takeRecords().map(e=>e.duration));
    observer.disconnect();
    const b=qaRound.engine.board,m=b.nomad;
    const state=[m.position.x,m.position.y,m.supplies.collected,b.cells[20][31].campReserve,m.wind.direction,m.stamina];
    return {times,offset,long,state,notice,draws:window.draws.map(([name,t])=>[name,Math.round(t-start)])};
}

// Wall time in the GPU process is not a hardware GPU execution timer. Nested and parallel
// tasks can overlap, so report the longest event of each type without adding them together.
async function measure(p,plain=false) {
    await prepare(p,plain);
    const c=await p.context().newCDPSession(p);
    const events=[];
    c.on('Tracing.dataCollected',({value})=>{
        for (const e of value) if (e.name==='thread_name' || e.name==='route-start' || e.dur>1000) events.push(e);
    });
    const end=new Promise(resolve=>c.once('Tracing.tracingComplete',resolve));
    await c.send('Tracing.start',{categories:'gpu,blink.user_timing,toplevel',transferMode:'ReportEvents'});
    const {times,offset,long,state,notice,draws}=await p.evaluate(walk);
    await c.send('Tracing.end');
    await end;
    await c.detach();
    assert.deepEqual(state,plain ? [36,20,0,undefined,'North',25] : [36,20,3,0,'East',42]);
    const counts={}, at={};
    for (const [key,t] of draws) {
        counts[key]=(counts[key]||0)+1;
        at[key]??=t;
    }
    if (!plain) assert.deepEqual(counts,{flight:24,local:71,crystal:3,camp:1,arrow:3,gust:8,numbers:5,track:1,bolt:1});
    const start=events.find(e=>e.name==='route-start').ts-offset*1000;
    const gpu=events.find(e=>e.name==='thread_name' && e.args.name==='CrGpuMain');
    assert(gpu,'Missing GPU trace');
    const slow=[];
    const opening=[];
    const approach=[];
    let elapsed=0;
    for(const ms of times){
        if(elapsed<800) opening.push(ms);
        else if(elapsed<at.camp) approach.push(ms);
        if(ms>33.4) slow.push([round(elapsed),round(ms)]);
        elapsed+=ms;
    }
    const tasks=events.filter(e=>e.pid===gpu.pid && e.ts>=start && e.ts<start+elapsed*1000);
    const main=tasks.filter(e=>e.tid===gpu.tid && e.name.startsWith('ThreadControllerImpl::RunTask'));
    const dawn=tasks.filter(e=>e.name==='DawnPlatformImpl::RunWorkerTask');
    const peak=events=>round(Math.max(0,...events.map(e=>e.dur/1000)));
    const spans=events=>events.filter(e=>e.dur>=25000).map(e=>[round((e.ts-start)/1000),round(e.dur/1000)]);
    return {fps:round(1000*times.length/elapsed),frame:summary(times),over50:times.filter(t=>round(t)>=50).length,
        first800:summary(opening),campApproach:approach.length ? summary(approach) : undefined,
        slow,long,at,notice,gpu:peak(main),dawn:peak(dawn),gpuSpans:spans(main),dawnSpans:spans(dawn)};
}

// Defer GC and resets until all three walks have finished. Neither should prewarm a route.
async function afterWalks(browser,p) {
    const loadMs=await p.evaluate(()=>{
        // Drop the animation recorder before measuring heap and first-cell latency.
        Element.prototype.animate=window.originalAnimate;
        delete window.originalAnimate;
        delete window.draws;
        return performance.getEntriesByType('navigation')[0].loadEventEnd;
    });
    const meter=await metrics(browser,p);
    let memory;
    try {
        memory=await meter.memory('after third walk');
    } finally {
        await meter.close();
    }
    return {loadMs:round(loadMs),memory,openings:await openings(p)};
}

// Keep comparisons on full effects separate from the optional masking experiments.
function regressionSummary(rows,sessions) {
    const results=[];
    for(const {device,label} of sessions) {
        const runs=rows.filter(row=>row.device===device && row.label===label);
        for(const walk of ['cold','warm','third']) {
            const samples=runs.map(row=>row[walk]);
            const fps=samples.map(s=>s.fps);
            const peak=summary(samples.map(s=>s.frame.max));
            results.push({device,label,walk, runs:samples.length, medianFps:summary(fps).median,
                minFps:Math.min(...fps), medianPeakMs:peak.median, worstMs:peak.max,
                framesAtLeast50:samples.reduce((n,s)=>n+s.over50,0)});
        }
    }
    return results;
}

export async function run(ctx) {
    // The single-effect screen starts directly with the combined walk. The comparison
    // below uses a plain walk first. Compare each variant with its own full control.
    const screen=process.env.GPU_ISOLATE==='1';
    const matrix=process.env.GPU_MATRIX==='1';
    if(matrix) assert(!screen && !process.env.GPU_CASES,'GPU_MATRIX requires the standard warmup and full effects');
    const labels=matrix ? ['full','earned'] : process.env.GPU_CASES?.split(',') ?? (screen
        ? ['full','base',...groups] : ['full','no-track-shadow','no-track-arrow','no-shadows']);
    const devices=matrix ? ['desktop','touch'] : ['desktop'];
    const sessions=devices.flatMap(device=>labels.map(label=>({device,label})));
    const repeats=Number(process.env.GPU_REPEATS ?? (screen ? 1 : 3));
    assert(Number.isInteger(repeats) && repeats>0 && labels.every(x=>Object.hasOwn(cases,x)));
    // Serve both SVGs the same way so the cache policy is identical in each comparison.
    const compareCamp=labels.includes('camp-reference');
    if(compareCamp) assert(process.env.GPU_CAMP_REFERENCE,'Set GPU_CAMP_REFERENCE to the previous campfire.svg');
    const reference=compareCamp && await readFile(process.env.GPU_CAMP_REFERENCE);
    const current=compareCamp && await readFile('public/assets/icons/campfire.svg');
    ctx.result.isolation=screen;
    const rows=ctx.result.rows=[];
    for(let i=0;i<repeats;i++) {
        for(const {device,label} of i%2 ? [...sessions].reverse() : sessions) {
            const browser=rows.length ? await ctx.launch() : ctx.browser;
            try {
                const session=await browser.newBrowserCDPSession();
                const {gpu}=await session.send('SystemInfo.getInfo');
                await session.detach();
                const env={device:gpu.devices[0].deviceString,driver:gpu.devices[0].driverVersion,
                    backend:gpu.auxAttributes.skiaBackendType,compositing:gpu.featureStatus.gpu_compositing,
                    raster:gpu.featureStatus.rasterization};
                ctx.result.gpu??=env;
                assert.deepEqual(env,ctx.result.gpu);
                const p=await pageFor({...ctx,browser},device==='touch');
                if(compareCamp) await p.route('**/assets/icons/campfire.svg',route=>route.fulfill({
                    contentType:'image/svg+xml',body:cases[label].reference ? reference : current,
                }));
                await start(p,'Nomad','massive');
                await first(p);
                await p.mouse.move(1,1);
                await p.waitForTimeout(850);
                const zoom=await p.evaluate(()=>qaRound.camera.zoom);
                // Exercise the walk and moving fog before measuring any pickup, as in performance.mjs.
                const plain=screen ? undefined : await measure(p,true);
                if(matrix) await p.evaluate(()=>{window.originalAnimate=Element.prototype.animate});
                await p.evaluate(mask,cases[label]);
                const cold=await measure(p,cases[label].plain);
                const warm=await measure(p,cases[label].plain);
                if (cases[label].earned) assert.equal(cold.notice,null);
                else if (!cases[label].plain) assert.equal(cold.notice?.title,'Home Sweet Home');
                const third=matrix || (!screen && label==='full') ? await measure(p) : undefined;
                if(matrix) {
                    assert.equal(warm.notice,null);
                    assert.equal(third.notice,null);
                    assert.equal(await p.locator('#notifications .toast').count(),0);
                }
                const row={device,viewport:p.viewportSize(),zoom,label,pass:i+1,plain,cold,warm,third};
                rows.push(row);
                if(matrix) Object.assign(row,await afterWalks(browser,p));
                console.log(i+1,device,label,cold.notice?.title,'plain',plain?.frame.max,'first 800ms',cold.first800.max,'cold',cold.fps,cold.frame.max,'gpu',cold.gpu,'Dawn',cold.dawn,
                    'warm',warm.fps,warm.frame.max,JSON.stringify(cold.slow.filter(s=>s[1]>=50)));
            } finally {
                await browser.close();
            }
        }
    }
    if(matrix) {
        ctx.result.summary=regressionSummary(rows,sessions);
        console.table(ctx.result.summary);
    }
}
