import assert from 'node:assert/strict';
import { pageFor, start, first, cell, corridor, ready, settle } from './common.mjs';

// Separate map activation from the movement lock and check whether Chrome
// generated the click that Minimap.bind listens for.
export async function run(ctx) {
    const p=await pageFor(ctx,true);
    await start(p,'Nomad','medium');await first(p);
    const client=await p.context().newCDPSession(p);
    const touch=(type,point)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{...point,id:0}]:[]});
    const point=async node=>{
        const {x,y,width,height}=await node.boundingBox();
        return {x:x+width/2,y:y+height/2};
    };
    await p.evaluate(()=>{
        const map=document.querySelector('.minimap');
        for(const name of ['pointerdown','pointerup','pointercancel','click']) map.addEventListener(name,()=>{
            window.mapEvents.push({name,busy:qaRound.busy,dragging:qaRound.navigation.dragging,
                delay:Math.round(performance.now()-window.lastRelease)});
        },true);
        document.querySelector('.board').addEventListener('pointerup',()=>{ window.lastRelease=performance.now() },true);
    });
    const trials=ctx.result.trials=[];
    const open=()=>p.evaluate(()=>qaRound.view.minimap.expanded);
    for(let i=0;i<5;i++)for(const [type,steps,delay] of [
        ['tap',0,0],['fast',1,0],['slow',6,0],['cancel-fast',1,0],['after-delay',1,1100]
    ]){
        await p.evaluate(corridor);await settle(p);
        const a=await point(cell(p,8*16+6)), b=await point(cell(p,8*16+8));
        if(type==='cancel-fast'){
            await touch('touchStart',a);await touch('touchMove',b);await touch('touchCancel');
            await settle(p);
        }
        await touch('touchStart',steps?a:b);
        for(let j=1;j<=steps;j++){
            if(steps>1)await p.waitForTimeout(55);
            await touch('touchMove',{x:a.x+(b.x-a.x)*j/steps,y:a.y});
        }
        await touch('touchEnd');
        await ready(p);
        assert(await p.evaluate(()=>qaRound.engine.board.nomad.position.x===8 && qaRound.engine.board.nomad.stamina===22));
        if(delay)await p.waitForTimeout(delay);
        await p.evaluate(()=>{window.mapEvents=[]});
        const target=await point(p.locator('.minimap'));
        const tap=async()=>{
            await touch('touchStart',target);await touch('touchEnd');
            await p.waitForTimeout(200);return open();
        };
        const opened=await tap();
        const events=await p.evaluate(()=>window.mapEvents);
        const retry=opened?undefined:await tap();
        const row={type,opened,retry,events};
        trials.push(row);
        if(!opened)console.log(JSON.stringify(row));
        if(!opened || events.filter(e=>e.name==='click').length!==1)ctx.result.errors.push(JSON.stringify(row));
        if(await open())await p.keyboard.press('Escape');
        await p.waitForTimeout(250);
    }
    for(const type of new Set(trials.map(t=>t.type))){
        const rows=trials.filter(r=>r.type===type);
        console.log(type,rows.filter(t=>t.opened).length,'/',rows.length);
    }
    const misses=trials.filter(t=>!t.opened);
    console.log(misses.length+' missed first taps out of '+trials.length);
    // The fix must not turn a cancelled drag into a walk, bypass the busy check,
    // or send a second activation to the dialog underneath the finger.
    for(const [width,height] of [[390,844],[844,390]]){
        await p.setViewportSize({width,height});await settle(p);
        await p.evaluate(corridor);await settle(p);
        const from=await point(cell(p,8*16+6)), to=await point(cell(p,8*16+8));
        const icon=await point(p.locator('.minimap'));
        await touch('touchStart',from);await touch('touchMove',to);
        const value=width<height?'.route-summary .route-note b':'.stamina-after';
        assert.match(await p.locator(value).innerText(),/22$/);
        await touch('touchCancel');await settle(p);
        assert(await p.evaluate(()=>!qaRound.navigation.dragging && !qaRound.navigation.visible &&
            qaRound.engine.board.nomad.stamina===25 && qaRound.engine.board.nomad.position.x===5));
        await touch('touchStart',from);await touch('touchMove',to);await touch('touchEnd');
        assert(await p.evaluate(()=>qaRound.busy));
        await touch('touchStart',icon);await touch('touchEnd');await ready(p);
        assert.equal(await open(),false);
        await touch('touchStart',icon);await touch('touchEnd');
        await p.locator('.map-dialog[open]').waitFor();
        assert(await p.locator('.map-teleport').isDisabled());
        await p.locator('.map-close').tap();
        assert.equal(await open(),false);
        assert(await p.evaluate(()=>qaRound.engine.board.nomad.position.x===8 &&
            qaRound.engine.board.nomad.stamina===22 && qaRound.engine.board.nomad.charges===5));
        console.log(width,height,'cancel, preview, busy map, close PASS');
    }
    await p.setViewportSize({width:390,height:844});await settle(p);
    await p.evaluate(corridor);await settle(p);
    // Repeat the same touch sequence on an isolated page with no game listeners.
    // This distinguishes browser gesture handling from the expedition lock.
    const a=await point(cell(p,8*16+6)), b=await point(cell(p,8*16+8));
    const target=await point(p.locator('.minimap'));
    await p.goto('about:blank');
    await p.setContent('<div style="touch-action:none;position:fixed;inset:0"></div>'+
        '<button style="touch-action:manipulation;position:fixed;width:40px;height:40px;left:'+
        (target.x-20)+'px;top:'+(target.y-20)+'px">Tap</button>');
    await p.evaluate(()=>{
        window.clicks=0;
        document.querySelector('button').onclick=()=>{window.clicks++};
    });
    const controls=ctx.result.controls=[];
    for(let i=0;i<5;i++){
        await touch('touchStart',a);await touch('touchMove',b);await touch('touchEnd');
        await p.waitForTimeout(420);
        const before=await p.evaluate(()=>window.clicks);
        await touch('touchStart',target);await touch('touchEnd');await p.waitForTimeout(200);
        const clicked=await p.evaluate(()=>window.clicks)>before;
        if(!clicked){
            await touch('touchStart',target);await touch('touchEnd');await p.waitForTimeout(200);
        }
        controls.push({clicked,eventually:await p.evaluate(()=>window.clicks)>before});
        await p.waitForTimeout(250);
    }
    console.log('Plain HTML first taps',controls.filter(c=>c.clicked).length,'/',controls.length);
    await client.detach();await p.close();
}
