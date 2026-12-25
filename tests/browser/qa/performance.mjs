import assert from 'node:assert/strict';
import { pageFor, start, sizes, first, back, corridor, ready, settle } from './common.mjs';
import { metrics, utilization, round, summary } from './metrics.mjs';

// Dispatch within a frame, including the real grid listener and synchronous render.
// nextFrame is a scheduling proxy, not a hardware-to-display latency measurement.
export async function openings(p) {
    await p.mouse.move(2,2);
    await p.waitForTimeout(420);
    const values=await p.evaluate(async ()=>{
        const frame=()=>new Promise(requestAnimationFrame);
        const data=[];
        for(let i=0;i<21;i++){
            await frame();
            const begin=performance.now();
            document.querySelector('.hud .status').click();
            const restart=performance.now()-begin;
            await frame();await frame();
            const b=qaRound.engine.board;
            const a=Math.floor(b.width/2);
            reseed(99+i);
            const tile=qaRound.view.tileAt({x:a,y:a});
            const event=new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse',button:0});
            const start=performance.now();
            tile.dispatchEvent(event);
            const handler=performance.now()-start;
            await frame();
            const nextFrame=performance.now()-start;
            if(b.status!=='playing'||!b.countRevealedCells())throw Error('No reveal');
            if(i)data.push({handler,nextFrame,restart,opened:b.countRevealedCells()});
        }
        return data;
    });
    return Object.fromEntries(Object.keys(values[0]).map(k=>[k,summary(values.map(v=>v[k]))]));
}

export async function preview(p,far) {
    await p.evaluate(corridor,{x:1,y:20,stamina:60});
    await settle(p);
    const data=await p.evaluate(async far=>{
        const {view,engine}=qaRound, m=engine.board.nomad;
        const out=[];
        let last;
        for(let i=0;i<81;i++){
            const t=await new Promise(requestAnimationFrame);
            const target={x:far-i%8,y:20};
            const node=view.tileAt(target);
            const e=new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'});
            const a=performance.now();
            node.dispatchEvent(e);
            const hover=performance.now()-a;
            if(!qaRound.navigation.visible || !view.grid.querySelector('.route-layer line'))throw Error('No preview');
            if(i)out.push({hover,frame:t-last});
            last=t;
        }
        qaRound.navigation.clear();
        for(let i=0;i<out.length;i++){
            const target={x:far-i%8,y:20};
            const a=performance.now();
            const plan=m.planWalk(target);
            const b=performance.now();
            view.minimap.preview(plan);
            const c=performance.now();
            view.updateFog({x:1+i%38,y:20});
            const d=performance.now();
            Object.assign(out[i],{plan:b-a,minimap:c-b,fog:d-c});
        }
        if(m.stamina!==60 || m.position.x!==1)throw Error('Preview committed');
        return out;
    },far);
    const timings=Object.fromEntries(Object.keys(data[0]).map(k=>[k,summary(data.map(v=>v[k]))]));
    timings.fps=round(1000*data.length/data.reduce((sum,row)=>sum+row.frame,0));
    return timings;
}

async function record(p,meter,label,action){
    const from=await meter.read();
    const sample=await p.evaluate(async action=>{
        const frame=()=>new Promise(requestAnimationFrame);
        const long=[];
        const observer=new PerformanceObserver(list=>long.push(...list.getEntries().map(e=>e.duration)));
        observer.observe({type:'longtask'});
        const times=[], start=await frame();
        let previous=start;
        const {engine,view}=qaRound, b=engine.board, m=b.nomad;
        let handler, opened, pickups, motion=0, covers, cleanup;
        const before=b.countRevealedCells();
        if(action!=='idle'){
            const a=performance.now();
            if(action==='natural') {
                const center=b.width/2;
                qaRound.act('open',{x:center,y:center});
            } else if(action==='flood') {
                const center=b.width/2;
                qaRound.act('open',{x:center+1,y:center});
            } else qaRound.act(action==='warp'?'teleport':'open',{x:36,y:20},true);
            handler=performance.now()-a;
            if(!['flood','natural'].includes(action) && !qaRound.busy)throw Error('Animation did not start');
        }
        const length=action==='idle'?3000:['flood','natural'].includes(action)?1200:action==='warp'?1600:2450;
        do{
            const t=await frame();
            times.push(t-previous);
            previous=t;
            if(qaRound.busy)motion=t-start;
            if(previous-start>10000)throw Error('Animation stuck');
        }while(previous-start<length || qaRound.busy);
        if(['flood','natural'].includes(action)){
            opened=b.countRevealedCells()-before;
            covers=view.grid.querySelectorAll('.reveal-cover').length;
            if(!opened || action==='flood' && opened!==b.width*b.width-3)throw Error('Incomplete flood '+opened);
            if(covers){
                while(view.grid.querySelector('.reveal-cover') && previous-start<6000){
                    const t=await frame();
                    times.push(t-previous);
                    previous=t;
                }
                cleanup=Math.round(previous-start);
                if(view.grid.querySelector('.reveal-cover'))throw Error('Stale reveal covers '+covers);
            }
        }
        long.push(...observer.takeRecords().map(e=>e.duration));
        observer.disconnect();
        if(action==='effects' || action==='crystals'){
            pickups=m.supplies.collected;
            if(pickups!==3)throw Error('Missing crystals '+pickups);
        }
        if(['effects','wind'].includes(action) && m.wind.direction==='North')throw Error('No wind change');
        if(['effects','camp'].includes(action) && b.cells[20][31].campReserve!==0)throw Error('No camp');
        return {times,long,handler,opened,pickups,motion,covers,cleanup};
    },action);
    const usage=utilization(from,await meter.read());
    const {times,long,handler,opened,pickups,motion}=sample;
    const info={label, ...usage, fps:round(1000*times.length/times.reduce((a,b)=>a+b)),
        frame:summary(times), over33:times.filter(t=>t>33.4).length,
        tasks50:long.length, maxTask:Math.max(0,...long), handler:handler==null?undefined:round(handler),
        opened,pickups, motionMs:round(motion),coversAt1200:sample.covers,cleanupAt:sample.cleanup};
    console.log(JSON.stringify(info));
    return info;
}

async function flood(p,meter,result,mode) {
    const best=await p.evaluate(()=>{
        const board=qaRound.engine.board, center=board.width/2;
        const best={count:0};
        for(let seed=1;seed<=1000;seed++){
            reseed(seed);
            const b=new board.constructor(board.config);
            b.reveal(center,center);
            const count=b.countRevealedCells();
            if(count>best.count)Object.assign(best,{count,seed});
        }
        return best;
    });
    console.log('Largest opening',mode,best);
    await p.evaluate(()=>document.querySelector('.hud .status').click());
    await p.waitForTimeout(500);
    await p.evaluate(seed=>reseed(seed),best.seed);
    const natural=await record(p,meter,mode+' natural','natural');
    result.frames.push({...natural,seed:best.seed});
    assert.equal(natural.opened,best.count);
    await p.evaluate(()=>{
        const b=qaRound.engine.board;
        b.tunnelPairs.length=0;
        for(const c of b.cells.flat()) Object.assign(c,{state:0,mine:false,shield:false,magnet:false,
            distortion:false,mutated:false,fuzzy:false,tunnel:0,crystal:undefined,campReserve:undefined});
        b.cells[0][0].mine=true;
        b.cells[0][1].state=2; // A flagged safe cell keeps the summary out of the measurement.
        b.cells[b.width/2][b.width/2].state=1;
        b.calculateNumbers();
        b.mineCount=1;
        qaRound.render();
    });
    await settle(p);
    result.frames.push(await record(p,meter,mode+' flood','flood'));
}

async function active(p,meter,result,device) {
    const sequence=device==='desktop'?['walk','effects','wind','camp','crystals','warp',
        'crystals','camp','wind','effects','walk','camp','effects','wind','crystals','walk']:
        ['walk','effects','warp','effects','effects'];
    for(const action of sequence) {
        await p.evaluate(corridor,{x:1,y:20,stamina:60});
        await p.evaluate(action=>{
            const b=qaRound.engine.board;
            b.nomad.supplies.collected=0;
            if(['crystals','effects'].includes(action))for(const x of [6,28,36])b.cells[20][x].crystal=true;
            if(['camp','effects'].includes(action))b.cells[20][31].campReserve=2;
            if(['wind','effects'].includes(action))b.nomad.wind.remaining=1;
            reseed(99);
            qaRound.render();
        },action);
        await p.waitForTimeout(300);
        result.frames.push(await record(p,meter,device+' '+action,action));
        await ready(p);
    }
}

export async function run(ctx) {
    const {result,browser}=ctx;
    result.openings={};
    result.frames=[];
    const check=async (name,fn)=>{
        try {await fn()}
        catch(e){console.log(name,e.message);result.errors.push(name+' '+e.stack)}
    };
    const p=await pageFor(ctx);
    const meter=await metrics(browser,p);
    for(const mode of ['Classic','Nomad'])for(const level of sizes){
        await start(p,mode,level);
        const label=mode+' '+level;
        result.openings[label]=await openings(p);
        console.log(label,JSON.stringify(result.openings[label]));
        if(level==='massive'){
            await p.waitForTimeout(1100);
            result.frames.push(await record(p,meter,mode+' idle','idle'));
            if(mode==='Nomad'){
                await check('preview',async()=>{
                    result.preview={near:await preview(p,10),far:await preview(p,38)};
                });
                await check('desktop',()=>active(p,meter,result,'desktop'));
            }
            await p.locator('.hud .status').click();
            await first(p);await p.mouse.move(1,1);await p.waitForTimeout(800);
            await check(mode+' flood',()=>flood(p,meter,result,mode));
        }
        await back(p);
    }
    await meter.close();await p.close();
    const phone=await pageFor(ctx,true);
    const mobile=await metrics(browser,phone);
    await start(phone,'Nomad','massive');await first(phone);
    await phone.waitForTimeout(900);
    await check('mobile',()=>active(phone,mobile,result,'mobile'));
    await mobile.close();await phone.close();
    assert.equal(result.frames.length,27);
}
