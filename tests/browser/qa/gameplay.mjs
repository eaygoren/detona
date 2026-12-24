import assert from 'node:assert/strict';
import { pageFor, start, first, cell, button, ready, back, corridor, settle } from './common.mjs';

const boardCell = (p,x,y=8) => cell(p,y*16+x);
const restart = async p => {
    await p.locator('.hud .status').click();
    await p.waitForFunction(() => qaRound.engine.board.status === 'ready');
    assert.equal(await p.locator('.board').count(),1);
};
const state = p => p.evaluate(() => {
    const { board:b, timer } = qaRound.engine, m=b.nomad;
    return { status:b.status, clock:timer.running, turns:b.moveCount, stamina:m?.stamina, position:m?.position,
        charges:m?.charges, flags:b.flagCount, insight:b.insightCharges };
});
async function ending(p, mode, outcome) {
    const win = outcome === 'win';
    await p.evaluate(win => {
        const b=qaRound.engine.board;
        if (win) for (const row of b.cells) for (const c of row) if (!c.mine) c.state=1;
        Object.assign(b.cells[8][9], {state:0, mine:!win, distortion:false, shield:false, magnet:false, tunnel:0, adjacentMines:1});
        b.collectedShields=0;
        qaRound.render();
    }, win);
    await boardCell(p,9).click();
    const s=await state(p);
    assert.equal(s.status,win?'won':'lost');
    assert.equal(s.clock,false);
    if (mode==='Nomad') {
        await p.locator('.expedition-summary[open] .report-card[data-result="'+outcome+'"]').waitFor();
        const text=await p.locator('.report-metrics').innerText();
        await button(p,'View Board').click();
        assert.equal(await p.locator('.board').count(),1);
        await p.locator('.show-summary').click();
        assert.equal(await p.locator('.report-metrics').innerText(),text);
        await p.locator('.expedition-summary[open] .report-play').click();
        assert.equal((await state(p)).status,'ready');
    } else await restart(p);
}

async function classic(p) {
    await start(p,'Classic','medium');
    await first(p);
    const hidden=p.locator('.cell:has(.tile.hidden)').first();
    await hidden.click({button:'right'});
    assert.equal((await state(p)).flags,1);
    await p.locator('.cell:has(.tile.flag)').click({button:'right'});
    assert.equal((await state(p)).flags,0);
    await hidden.click({button:'middle'});
    await ready(p);
    assert.equal((await state(p)).insight,1);
    await restart(p);
    await first(p);
    await p.evaluate(()=>{
        const b=qaRound.engine.board;
        for(let y=7;y<=9;y++)for(let x=7;x<=9;x++)
            Object.assign(b.cells[y][x],{state:1,adjacentMines:1,mine:false,shield:false,magnet:false,tunnel:0});
        Object.assign(b.cells[7][7],{state:2,mine:true});
        b.cells[7][8].state=0;
        qaRound.render();
    });
    await boardCell(p,8).click();
    assert.equal((await state(p)).turns,1);
    await boardCell(p,8).click();
    assert.equal((await state(p)).turns,1);
    for (const outcome of ['mine','win']) {
        await restart(p);await first(p);await ending(p,'Classic',outcome);
        if(outcome==='mine')await first(p);
    }
    await back(p);
}

async function classicZoom(p) {
    await start(p,'Classic','massive');
    await first(p);
    await p.locator('.viewport').hover();
    await p.mouse.wheel(0,-400);
    await p.waitForFunction(()=>document.querySelector('.camera').style.transform.includes('scale'));
    const before=await state(p);
    await p.keyboard.down('Space');
    await p.mouse.down();await p.mouse.move(760,400,{steps:6});await p.mouse.up();await p.keyboard.up('Space');
    await p.keyboard.press('0');
    assert.deepEqual(await state(p),before);
    assert.equal(await p.locator('.camera').evaluate(n=>n.style.transform),'');
    await back(p);
}

async function nomad(p) {
    await start(p,'Nomad','medium');await first(p);
    await p.evaluate(corridor);
    await p.mouse.move(1,1);
    await boardCell(p,8).hover();
    await p.locator('.route-layer line').first().waitFor({state:'attached'});
    assert.equal((await state(p)).stamina,25);
    await p.evaluate(()=>{
        const b=qaRound.engine.board;
        b.nomad.wind.remaining=1;
        b.cells[8][6].crystal=true;
        b.cells[8][8].adjacentMines=2;
        qaRound.render();
    });
    await boardCell(p,8).click();
    await ready(p);
    assert.equal((await state(p)).stamina,27);
    assert.equal(await p.evaluate(()=>qaRound.engine.board.nomad.supplies.collected),1);
    assert.notEqual(await p.evaluate(()=>qaRound.engine.board.nomad.wind.direction),'North');
    await p.waitForTimeout(250);
    assert.equal(await p.locator('.avatar .icon').evaluate(el=>getComputedStyle(el).width),'24px');
    await p.locator('.expedition-kit').click();await p.locator('.kit-build').click();
    assert.equal((await state(p)).stamina,24);
    await boardCell(p,5).click();await ready(p);
    assert.equal((await state(p)).stamina,24);
    await p.keyboard.press('t');await boardCell(p,8).click();await ready(p);
    assert.equal((await state(p)).charges,4);
    assert.equal((await state(p)).stamina,26);
    await p.keyboard.press('m');await p.locator('.map-dialog[open]').waitFor();await p.keyboard.press('Escape');
    await p.evaluate(()=>{
        const b=qaRound.engine.board;
        b.cells[8][10].tunnel=b.cells[8][2].tunnel=1;
        b.tunnelPairs.push([{x:10,y:8},{x:2,y:8}]);qaRound.render();
    });
    await boardCell(p,10).click();await ready(p);
    assert.deepEqual((await state(p)).position,{x:2,y:8});
    await boardCell(p,2).click();await ready(p);
    assert.deepEqual((await state(p)).position,{x:10,y:8});
    await p.evaluate(corridor,{x:8});
    await p.evaluate(()=>{
        const b=qaRound.engine.board;
        b.cells[8][8].adjacentMines=1;
        for(let y=7;y<=9;y++)for(let x=7;x<=9;x++)
            if(y!==8)Object.assign(b.cells[y][x],{mine:false,adjacentMines:1});
        b.cells[7][7].mine=true;qaRound.render();
    });
    await boardCell(p,7,7).click({button:'right'});
    await button(p,'Chord').click();
    assert.equal((await state(p)).stamina,30);
    await p.evaluate(corridor,{stamina:1});
    await boardCell(p,6).click();await button(p,'Cancel').click();
    assert.equal((await state(p)).stamina,1);
    await boardCell(p,6).click();await button(p,'Walk anyway').click();
    await p.locator('.expedition-summary[open] .report-card[data-result=exhausted]').waitFor();
    await p.locator('.expedition-summary[open] .report-play').click();
    for(const outcome of ['mine','win']){
        await first(p);await p.evaluate(corridor,{x:8});await ending(p,'Nomad',outcome);
    }
    await back(p);
}

async function staminaPreview(p) {
    await start(p,'Nomad','massive');
    await first(p);
    await p.mouse.move(1,1);
    await p.evaluate(corridor,{x:5,y:20,stamina:60});
    const result=await p.evaluate(async()=>{
        const {nomadControls:{meter},engine,view,navigation}=qaRound;
        const mode=engine.board.nomad;
        const build=x=>{
            mode.position={x,y:20};
            if(!qaRound.act('camp',mode.position) || !meter.fillAnimation)throw Error('Missing camp animation');
            return meter.fillAnimation;
        };
        // A previous animation's cancellation settles after its replacement starts.
        const first=build(5), second=build(6);
        await Promise.resolve();
        if(first.playState!=='idle' || meter.fillAnimation!==second)throw Error('Lost replacement fill');
        const other=meter.fill.animate([{opacity:1},{opacity:1}],1000);
        meter.preview(null);
        if(second.playState==='idle')throw Error('Empty preview interrupted the fill');
        view.tileAt({x:8,y:20}).dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));
        if(!navigation.visible || second.playState!=='idle' || meter.fillAnimation || other.playState==='idle')
            throw Error('Hover should cancel only the active fill');
        other.cancel();
        const snapshot={stamina:mode.stamina,x:mode.position.x,
            projected:parseFloat(meter.track.style.getPropertyValue('--end'))*mode.capacity/100};
        navigation.clear();
        await build(7).finished;
        if(meter.fillAnimation)throw Error('Finished fill retained');
        return snapshot;
    });
    assert.deepEqual(result,{stamina:54,x:6,projected:52});
}

async function gestures(p) {
    await start(p,'Classic','medium');await first(p);
    const client=await p.context().newCDPSession(p);
    const touch = (type, points) => client.send('Input.dispatchTouchEvent',{
        type, touchPoints: points.map(([x,y],id)=>({ x,y,id }))
    });
    const h = await p.locator('.cell:has(.tile.hidden)').first().boundingBox();
    await touch('touchStart',[[h.x+h.width/2,h.y+h.height/2]]);
    await p.waitForTimeout(540);
    await touch('touchEnd',[]);
    await p.waitForFunction(()=>qaRound.engine.board.flagCount===1);
    const before=await state(p);
    const {x,y,width}=await p.locator('.viewport').boundingBox();
    const points=d=>[[x+width/2-d,y+width/2],[x+width/2+d,y+width/2]];
    await touch('touchStart',points(30));
    await touch('touchMove',points(70));
    await touch('touchEnd',[]);
    await settle(p);
    assert(parseFloat(await button(p,'Fit board').innerText())>1);
    assert.deepEqual(await state(p),before);
    await button(p,'Fit board').tap();
    await back(p);
    await start(p,'Nomad','medium');await first(p);await p.evaluate(corridor);
    const finger=async i=>{
        const a=await boardCell(p,i).boundingBox();return [[a.x+a.width/2,a.y+a.height/2]];
    };
    await touch('touchStart',await finger(6));
    await touch('touchMove',await finger(8));
    assert.equal((await state(p)).stamina,25);
    await touch('touchCancel',[]);
    await settle(p);
    assert.equal((await state(p)).stamina,25);
    await touch('touchStart',await finger(6));
    await touch('touchMove',await finger(8));
    await touch('touchEnd',[]);
    await p.waitForFunction(()=>qaRound.engine.board.nomad.position.x===8);
    await ready(p);
    assert.equal((await state(p)).stamina,22);
    // Verify the map itself independently from the rapid swipe-to-tap stress test.
    await p.waitForTimeout(1100);
    await p.locator('.minimap').tap();
    await p.locator('.map-dialog[open]').waitFor();
    await p.locator('.map-close').tap();
    await client.detach();
}

export async function run(ctx) {
    ctx.result.passed=[];
    for (const fn of [classic,classicZoom,nomad,staminaPreview,gestures]) {
        const p=await pageFor(ctx,fn===gestures);
        try {
            await fn(p);
            ctx.result.passed.push(fn.name);
            console.log(fn.name,'ok');
        } catch(e) {
            ctx.result.errors.push(fn.name+' '+e.stack);
            await p.screenshot({path:ctx.dir+'/failed-'+fn.name+'.png'});
            console.log(fn.name,e.message.slice(0,290));
        } finally {await p.close()}
    }
}
