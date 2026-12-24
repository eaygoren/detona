import assert from 'node:assert/strict';
import { pageFor, menu, start, first, button, ready, back, corridor, settle } from './common.mjs';
import { metrics, utilization } from './metrics.mjs';

async function lifecycle(p, meter, result, mode) {
    await start(p, mode, 'massive');
    await first(p);
    const sample = async i => {
        await p.waitForTimeout(1200);
        result.memory.push(await meter.memory(mode+' '+i));
    };
    const batch = n => p.evaluate(async n=>{
        for(let i=0;i<n;i++) {
            const old = qaRound.view.signal;
            document.querySelector('.hud .status').click();
            const {board,timer}=qaRound.engine;
            if(!old.aborted || board.status!=='ready' || timer.running || qaRound.busy ||
               document.querySelectorAll('.game-screen').length!==1) throw Error('Incomplete reset');
            reseed(99);
            const a=board.width/2;
            qaRound.act('open',{x:a,y:a});
            if(board.status!=='playing'||!timer.running) throw Error('Round did not start');
            await new Promise(resolve=>setTimeout(resolve,85));
        }
    },n);
    await batch(4);
    await sample(0);
    let previous=0;
    for(const i of [10,25,50]) {
        await batch(i-previous);
        previous=i;
        await sample(i);
    }
    await back(p);
    await sample('menu');
}

async function switches(p, result) {
    result.interrupted = [];
    for(let i=0;i<10;i++) {
        const mode=i%2?'Classic':'Nomad';
        await start(p,mode,'medium');await first(p);
        if(mode==='Nomad')await p.evaluate(corridor);
        const action=await p.evaluate(i=>{
            const {engine,view}=qaRound;
            const b=engine.board;
            const action=!b.nomad?'insight':(i%4?'open':'teleport');
            const idx=b.cells.flat().findIndex(c=>c.state===0);
            const target=b.nomad?{x:13,y:8}:{x:idx%16,y:Math.floor(idx/16)};
            qaRound.act(action,target,true);
            if(!qaRound.busy)throw Error('Missing animation '+action);
            for(let j=0;j<50;j++) {
                view.tileAt(target).dispatchEvent(new PointerEvent('pointerdown',{button:j%3,bubbles:true,pointerType:'mouse'}));
            }
            const reset=[0,1,2,7,8].includes(i);
            document.querySelector(reset?'.hud .status':'.hud .back').click();
            if(!view.signal.aborted) throw Error('Round still active');
            return {action,reset};
        },i);
        if(action.reset){
            await p.waitForTimeout(1050);
            assert(await p.evaluate(()=>qaRound.engine.board.status==='ready' && !qaRound.engine.timer.running &&
                !qaRound.busy && !document.querySelector('dialog[open]')));
            await back(p);
        } else await button(p,'Start Game').waitFor();
        assert(await p.evaluate(()=>!window.qaRound && !document.querySelector('.game-screen,dialog[open]')));
        result.interrupted.push(action);
    }
}

async function resize(p,result){
    await start(p,'Nomad','massive');await first(p);
    await p.evaluate(corridor,{x:1,y:20,stamina:60});
    await p.evaluate(()=>{
        qaRound.act('open',{x:35,y:20},true);
        if(!qaRound.busy)throw Error('Missing walk');
        const {view}=qaRound;
        for(let i=0;i<100;i++)view.tileAt({x:3,y:20}).dispatchEvent(
            new PointerEvent('pointerdown',{bubbles:true,button:i%3,pointerType:'mouse'}));
    });
    const sizes=[[390,844],[844,390],[1024,768],[1280,720],[1920,1080]];
    for(let i=0;i<30;i++){
        const [width,height]=sizes[i%sizes.length];
        await p.setViewportSize({width,height});await settle(p);
        await p.evaluate(i=>{
            for(let k=0;k<8;k++)qaRound.view.grid.dispatchEvent(new WheelEvent('wheel',{deltaY:i%2?100:-100,bubbles:true}));
        },i);
    }
    await ready(p);await p.waitForTimeout(400);
    const final=await p.evaluate(()=>{
        const {engine,view,camera}=qaRound, m=engine.board.nomad;
        const a=view.avatar.getBoundingClientRect(),v=view.viewport.getBoundingClientRect();
        return {position:m.position, stamina:m.stamina, zoom:camera.zoom, visible: a.width>0 && a.x>=v.x-1 &&
            a.y>=v.y-1 && a.right<=v.right+1 && a.bottom<=v.bottom+1, flags:engine.board.flagCount};
    });
    result.resize=final;
    assert.deepEqual(final.position,{x:35,y:20});
    assert(final.stamina===26 && final.visible && final.zoom>=1 && final.zoom<=3.5 && !final.flags);
    await back(p);
}

async function idle(p,meter,result) {
    await start(p,'Nomad','massive');await first(p);
    await p.mouse.move(1,1);
    await p.waitForTimeout(1800);
    result.idle=[];
    const snapshot=()=>p.evaluate(()=>{
        const b=qaRound.engine.board;
        return [b.status,b.moveCount,b.nomad.stamina,b.nomad.position,qaRound.engine.timer.running];
    });
    const initial=await snapshot();
    for(const t of [0,60,120,180]) {
        if(t){
            const from=await meter.read();
            await p.waitForTimeout(60000);
            result.idle.push(utilization(from,await meter.read()));
            assert.deepEqual(await snapshot(),initial);
        }
        result.memory.push(await meter.memory('idle '+t));
    }
    await back(p);
}

export async function run(ctx) {
    const p=await pageFor(ctx);
    const meter=await metrics(ctx.browser,p), result=ctx.result;
    result.memory=[];
    const checks = { Classic:p=>lifecycle(p,meter,result,'Classic'), Nomad:p=>lifecycle(p,meter,result,'Nomad'),
        switches, resize, idle:p=>idle(p,meter,result) };
    for(const [name, check] of Object.entries(checks)){
        console.log(name);
        try {await check(p,result);}
        catch(e) {
            result.errors.push(name+' '+e.stack);
            console.log(name,e.message);
            await menu(p,ctx.url,result.errors);
        }
    }
    await meter.close();await p.close();
}
